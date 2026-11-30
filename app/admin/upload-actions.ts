'use server'

import 'server-only'

import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { requireAdmin } from '@/lib/admin-auth'
import { createAdminClient } from '@/lib/supabase/admin'

const BUCKET = 'fitoteca-pdfs'
const ISSUE_NUMBER = 2
const MAX_FILE_SIZE = 50 * 1024 * 1024
const STORAGE_PATH_PATTERN = /^fasciculos\/02\/[0-9a-f-]{36}\.pdf$/i
const UPLOAD_CAPABILITY_TTL_MS = 60 * 60 * 1000

type ValidatedMetadata = {
  titulo: string
  autora: string
  totalPaginas: number
  fechaPublicacion?: string
  nombreArchivo: string
  fileSize: number
}

type ActionFailure = { ok: false; message: string }

export type PrepareFascicleUploadResult =
  | { ok: true; signedUrl: string; storagePath: string; uploadCapability: string }
  | ActionFailure

export type CompleteFascicleUploadResult =
  | { ok: true; message: string }
  | ActionFailure

function readText(formData: FormData, key: string) {
  const value = formData.get(key)
  return typeof value === 'string' ? value.trim() : ''
}

function validateDate(value: string) {
  if (!value) return true
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false

  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

function getValidatedMetadata(formData: FormData): ValidatedMetadata | ActionFailure {
  const titulo = readText(formData, 'titulo')
  const autora = readText(formData, 'autora')
  const pagesValue = readText(formData, 'totalPaginas')
  const dateValue = readText(formData, 'fechaPublicacion')
  const rawFileName = readText(formData, 'nombreArchivo')
  const nombreArchivo = rawFileName.split(/[\\/]/).pop()?.replace(/[\u0000-\u001f\u007f]/g, '').trim() ?? ''
  const fileSizeValue = readText(formData, 'fileSize')
  const totalPaginas = Number(pagesValue)
  const fileSize = Number(fileSizeValue)

  if (!titulo || titulo.length > 500 || !autora || autora.length > 500) {
    return { ok: false, message: 'Completa el título y la autoría con un máximo de 500 caracteres.' }
  }

  if (!/^[1-9]\d*$/.test(pagesValue) || !Number.isSafeInteger(totalPaginas) || totalPaginas > 2_147_483_647) {
    return { ok: false, message: 'Indica una cantidad de páginas válida.' }
  }

  if (dateValue && !validateDate(dateValue)) {
    return { ok: false, message: 'La fecha de publicación no es válida.' }
  }

  if (!nombreArchivo || nombreArchivo.length > 255 || !nombreArchivo.toLowerCase().endsWith('.pdf')) {
    return { ok: false, message: 'Selecciona un archivo PDF con un nombre válido.' }
  }

  if (!/^\d+$/.test(fileSizeValue) || !Number.isSafeInteger(fileSize) || fileSize < 5 || fileSize > MAX_FILE_SIZE) {
    return { ok: false, message: 'El PDF debe pesar al menos 5 bytes y no superar 50 MB.' }
  }

  return {
    titulo,
    autora,
    totalPaginas,
    ...(dateValue ? { fechaPublicacion: dateValue } : {}),
    nombreArchivo,
    fileSize,
  }
}

function isActionFailure(value: ValidatedMetadata | ActionFailure): value is ActionFailure {
  return 'ok' in value && value.ok === false
}

function isIssueTwoStoragePath(path: string) {
  return STORAGE_PATH_PATTERN.test(path)
}

const verifiedUploadBrand: unique symbol = Symbol('verified-upload')
type VerifiedUpload = { storagePath: string; [verifiedUploadBrand]: true }

type UploadCapabilityPayload = {
  storagePath: string
  expiresAt: number
}

function getCapabilitySigningKey() {
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim()
  if (!secretKey) throw new Error('Supabase server configuration is missing.')
  return secretKey
}

function signCapabilityPayload(payload: string) {
  return createHmac('sha256', getCapabilitySigningKey()).update(payload).digest()
}

function createUploadCapability(storagePath: string) {
  const payload = Buffer.from(JSON.stringify({
    storagePath,
    expiresAt: Date.now() + UPLOAD_CAPABILITY_TTL_MS,
  } satisfies UploadCapabilityPayload)).toString('base64url')
  const signature = signCapabilityPayload(payload).toString('base64url')
  return `${payload}.${signature}`
}

function verifyUploadCapability(storagePath: string, token: string): VerifiedUpload | null {
  if (!isIssueTwoStoragePath(storagePath)) return null

  const [payload, encodedSignature, extra] = token.split('.')
  if (!payload || !encodedSignature || extra !== undefined || !/^[A-Za-z0-9_-]+$/.test(payload) || !/^[A-Za-z0-9_-]{43}$/.test(encodedSignature)) {
    return null
  }

  try {
    const signature = Buffer.from(encodedSignature, 'base64url')
    const expectedSignature = signCapabilityPayload(payload)
    if (signature.length !== expectedSignature.length || !timingSafeEqual(signature, expectedSignature)) return null

    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as UploadCapabilityPayload
    const now = Date.now()
    if (
      decoded.storagePath !== storagePath
      || !Number.isSafeInteger(decoded.expiresAt)
      || decoded.expiresAt <= now
      || decoded.expiresAt > now + UPLOAD_CAPABILITY_TTL_MS
    ) {
      return null
    }

    return { storagePath, [verifiedUploadBrand]: true }
  } catch {
    return null
  }
}

async function removeUploadedPdf(upload: VerifiedUpload) {
  try {
    const supabase = createAdminClient()
    const { data: references, error: referenceError } = await supabase
      .from('fitoteca_documentos')
      .select('id')
      .eq('storage_path', upload.storagePath)
      .limit(1)

    if (referenceError || references?.length) {
      console.error('[Fitoteca Admin] Could not safely remove the temporary fascicle PDF.')
      return false
    }

    const { error } = await supabase.storage.from(BUCKET).remove([upload.storagePath])
    if (error) {
      console.error('[Fitoteca Admin] Could not remove the temporary fascicle PDF.')
      return false
    }
    return true
  } catch {
    console.error('[Fitoteca Admin] Could not remove the temporary fascicle PDF.')
    return false
  }
}

async function validateStoredPdf(path: string, expectedSize: number) {
  try {
    const { data, error } = await createAdminClient().storage.from(BUCKET).createSignedUrl(path, 60)
    if (error || !data?.signedUrl) return false

    const response = await fetch(data.signedUrl, {
      headers: { Range: 'bytes=0-4' },
      cache: 'no-store',
    })

    if (response.status !== 206) {
      await response.body?.cancel()
      return false
    }

    const contentType = response.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase()
    const totalSize = Number(response.headers.get('content-range')?.match(/\/(\d+)$/)?.[1])
    const signature = new Uint8Array(await response.arrayBuffer())

    return contentType === 'application/pdf'
      && totalSize === expectedSize
      && totalSize <= MAX_FILE_SIZE
      && signature.length === 5
      && String.fromCharCode(...signature) === '%PDF-'
  } catch {
    return false
  }
}

export async function prepareFascicleTwoUpload(formData: FormData): Promise<PrepareFascicleUploadResult> {
  await requireAdmin()

  const metadata = getValidatedMetadata(formData)
  if (isActionFailure(metadata)) return metadata

  try {
    const supabase = createAdminClient()
    const { data: existing, error: lookupError } = await supabase
      .from('fitoteca_documentos')
      .select('id')
      .eq('numero', ISSUE_NUMBER)
      .limit(1)

    if (lookupError) {
      console.error('[Fitoteca Admin] Could not check whether fascicle 02 already exists.')
      return { ok: false, message: 'No se pudo comprobar si el fascículo 02 ya está registrado.' }
    }

    if (existing?.length) {
      return { ok: false, message: 'Ya existe un documento registrado con el número 2.' }
    }

    const storagePath = `fasciculos/02/${randomUUID()}.pdf`
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(storagePath, { upsert: false })

    if (error || !data?.signedUrl) {
      console.error('[Fitoteca Admin] Could not create a signed upload URL for fascicle 02.')
      return { ok: false, message: 'No se pudo preparar la carga del PDF en el almacenamiento privado.' }
    }

    return {
      ok: true,
      signedUrl: data.signedUrl,
      storagePath,
      uploadCapability: createUploadCapability(storagePath),
    }
  } catch {
    return { ok: false, message: 'No se pudo preparar la carga del fascículo 02.' }
  }
}

export async function discardFascicleTwoUpload(storagePath: string, uploadCapability: string) {
  await requireAdmin()
  const authorizedUpload = verifyUploadCapability(storagePath, uploadCapability)
  if (!authorizedUpload) return
  await removeUploadedPdf(authorizedUpload)
}

export async function completeFascicleTwoUpload(formData: FormData): Promise<CompleteFascicleUploadResult> {
  await requireAdmin()

  const storagePath = readText(formData, 'storagePath')
  const uploadCapability = readText(formData, 'uploadCapability')
  const authorizedUpload = verifyUploadCapability(storagePath, uploadCapability)
  if (!authorizedUpload) {
    return { ok: false, message: 'La autorización de la carga temporal no es válida o expiró.' }
  }

  const metadata = getValidatedMetadata(formData)
  if (isActionFailure(metadata)) {
    const removed = await removeUploadedPdf(authorizedUpload)
    return {
      ok: false,
      message: removed ? `${metadata.message} Se eliminó el archivo temporal.` : `${metadata.message} No se pudo confirmar la eliminación del archivo temporal.`,
    }
  }

  let cleanupNeeded = true

  try {
    const supabase = createAdminClient()
    const { data: existing, error: lookupError } = await supabase
      .from('fitoteca_documentos')
      .select('id')
      .eq('numero', ISSUE_NUMBER)
      .limit(1)

    if (lookupError) {
      const removed = await removeUploadedPdf(authorizedUpload)
      cleanupNeeded = false
      return {
        ok: false,
        message: removed
          ? 'No se pudo comprobar el registro; se eliminó el PDF temporal.'
          : 'No se pudo comprobar el registro ni confirmar la eliminación del PDF temporal.',
      }
    }

    if (existing?.length) {
      const removed = await removeUploadedPdf(authorizedUpload)
      cleanupNeeded = false
      return {
        ok: false,
        message: removed
          ? 'Ya existe un documento con el número 2. Se eliminó el PDF temporal.'
          : 'Ya existe un documento con el número 2; no se pudo confirmar la eliminación del PDF temporal.',
      }
    }

    if (!(await validateStoredPdf(storagePath, metadata.fileSize))) {
      const removed = await removeUploadedPdf(authorizedUpload)
      cleanupNeeded = false
      return {
        ok: false,
        message: removed
          ? 'El archivo no pasó la validación PDF o supera 50 MB; se eliminó el archivo temporal.'
          : 'El archivo no pasó la validación y no se pudo confirmar la eliminación del temporal.',
      }
    }

    const { data: latest, error: latestLookupError } = await supabase
      .from('fitoteca_documentos')
      .select('id')
      .eq('numero', ISSUE_NUMBER)
      .limit(1)

    if (latestLookupError || latest?.length) {
      const removed = await removeUploadedPdf(authorizedUpload)
      cleanupNeeded = false
      return {
        ok: false,
        message: removed
          ? latestLookupError ? 'No se pudo confirmar que el fascículo 02 siga disponible; se eliminó el PDF temporal.' : 'Ya existe un documento con el número 2. Se eliminó el PDF temporal.'
          : 'No se pudo confirmar el registro ni la eliminación del PDF temporal.',
      }
    }

    const { error: insertError } = await supabase.from('fitoteca_documentos').insert({
      titulo: metadata.titulo,
      autora: metadata.autora,
      numero: ISSUE_NUMBER,
      total_paginas: metadata.totalPaginas,
      nombre_archivo: metadata.nombreArchivo,
      storage_path: storagePath,
      ...(metadata.fechaPublicacion ? { fecha_publicacion: metadata.fechaPublicacion } : {}),
    })

    if (insertError) {
      const removed = await removeUploadedPdf(authorizedUpload)
      cleanupNeeded = false
      return {
        ok: false,
        message: removed
          ? 'No se pudo guardar el registro; se eliminó el PDF recién subido.'
          : 'No se pudo guardar el registro y no se pudo confirmar la eliminación del PDF temporal.',
      }
    }

    cleanupNeeded = false
    return { ok: true, message: 'El fascículo 02 y su PDF quedaron guardados correctamente.' }
  } catch {
    if (cleanupNeeded) {
      const removed = await removeUploadedPdf(authorizedUpload)
      return {
        ok: false,
        message: removed
          ? 'No se pudo completar el registro; se eliminó el PDF temporal.'
          : 'No se pudo completar el registro ni confirmar la eliminación del PDF temporal.',
      }
    }
    return { ok: false, message: 'No se pudo completar la carga del fascículo 02.' }
  }
}
