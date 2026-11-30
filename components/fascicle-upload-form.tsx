'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, CheckCircle2, FileText, ShieldCheck, Upload } from 'lucide-react'
import {
  completeFascicleTwoUpload,
  discardFascicleTwoUpload,
  prepareFascicleTwoUpload,
} from '@/app/admin/upload-actions'
import type { Section } from '@/components/admin-views'

const MAX_FILE_SIZE = 50 * 1024 * 1024

type FascicleUploadFormProps = {
  onNavigate: (section: Section) => void
}

function createMetadataFormData({
  title,
  author,
  pages,
  publicationDate,
  fileName,
  fileSize,
  storagePath,
  uploadCapability,
}: {
  title: string
  author: string
  pages: string
  publicationDate: string
  fileName: string
  fileSize: number
  storagePath?: string
  uploadCapability?: string
}) {
  const formData = new FormData()
  formData.set('titulo', title)
  formData.set('autora', author)
  formData.set('totalPaginas', pages)
  formData.set('fechaPublicacion', publicationDate)
  formData.set('nombreArchivo', fileName)
  formData.set('fileSize', String(fileSize))
  if (storagePath) formData.set('storagePath', storagePath)
  if (uploadCapability) formData.set('uploadCapability', uploadCapability)
  return formData
}

export function FascicleUploadForm({ onNavigate }: FascicleUploadFormProps) {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [pages, setPages] = useState('')
  const [publicationDate, setPublicationDate] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [pending, setPending] = useState(false)
  const [status, setStatus] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')

    if (!file) {
      setError('Selecciona un archivo PDF para continuar.')
      return
    }

    if (!file.name.toLowerCase().endsWith('.pdf') || (file.type && file.type !== 'application/pdf')) {
      setError('El archivo seleccionado debe ser un PDF.')
      return
    }

    if (file.size < 5 || file.size > MAX_FILE_SIZE) {
      setError('El PDF debe pesar al menos 5 bytes y no superar 50 MB.')
      return
    }

    const signature = new Uint8Array(await file.slice(0, 5).arrayBuffer())
    if (String.fromCharCode(...signature) !== '%PDF-') {
      setError('El archivo no tiene una cabecera PDF válida.')
      return
    }

    const metadata = {
      title,
      author,
      pages,
      publicationDate,
      fileName: file.name,
      fileSize: file.size,
    }

    setPending(true)
    setStatus('Comprobando el fascículo y preparando una carga privada…')
    let pendingUpload: { storagePath: string; uploadCapability: string } | null = null

    try {
      const prepared = await prepareFascicleTwoUpload(createMetadataFormData(metadata))
      if (!prepared.ok) {
        setError(prepared.message)
        return
      }

      pendingUpload = {
        storagePath: prepared.storagePath,
        uploadCapability: prepared.uploadCapability,
      }
      setStatus('Subiendo el PDF al almacenamiento privado…')
      const uploadResponse = await fetch(prepared.signedUrl, {
        method: 'PUT',
        headers: {
          'content-type': 'application/pdf',
          'x-upsert': 'false',
        },
        body: file,
      })

      if (!uploadResponse.ok) {
        await discardFascicleTwoUpload(prepared.storagePath, prepared.uploadCapability)
        pendingUpload = null
        setError('No se pudo subir el PDF. No se modificaron los datos del fascículo.')
        return
      }

      setStatus('Verificando el PDF y guardando los metadatos…')
      const result = await completeFascicleTwoUpload(createMetadataFormData({
        ...metadata,
        storagePath: prepared.storagePath,
        uploadCapability: prepared.uploadCapability,
      }))
      pendingUpload = null

      if (!result.ok) {
        setError(result.message)
        return
      }

      setMessage(result.message)
      setTitle('')
      setAuthor('')
      setPages('')
      setPublicationDate('')
      setFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      router.refresh()
    } catch {
      if (pendingUpload) {
        try {
          await discardFascicleTwoUpload(pendingUpload.storagePath, pendingUpload.uploadCapability)
        } catch {
          // The server action may redirect if the administrator session expired.
        }
      }
      setError('No se pudo completar la carga. Revisa la conexión y vuelve a intentarlo.')
    } finally {
      setPending(false)
      setStatus('')
    }
  }

  return <>
    {message && <div className="success-alert" role="status" aria-live="polite"><CheckCircle2 size={17} /><span>{message}</span><button className="text-link" type="button" onClick={() => onNavigate('library')}>Ver biblioteca <ArrowRight size={14} /></button></div>}
    <form className="upload-layout" onSubmit={handleSubmit} aria-busy={pending}>
      <section className="surface-card upload-form-card">
        <div className="card-heading"><div><h2>Información del fascículo</h2><p>Los campos con asterisco son obligatorios.</p></div><span className="required-note">* Obligatorio</span></div>
        <div className="form-grid">
          <label className="form-field"><span>Número de fascículo <b>*</b></span><input type="text" value="Fascículo 02" readOnly aria-readonly="true" /></label>
          <label className="form-field full-field"><span>Título <b>*</b></span><input required maxLength={500} disabled={pending} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Ej. Plantas para el bienestar integral" /></label>
          <label className="form-field"><span>Autora <b>*</b></span><input required maxLength={500} disabled={pending} value={author} onChange={(event) => setAuthor(event.target.value)} placeholder="Nombre de la autora" /></label>
          <label className="form-field"><span>Cantidad de páginas <b>*</b></span><input required type="number" min="1" max="2147483647" step="1" disabled={pending} value={pages} onChange={(event) => setPages(event.target.value)} placeholder="Ej. 32" /></label>
          <label className="form-field full-field"><span>Fecha de publicación</span><input type="date" disabled={pending} value={publicationDate} onChange={(event) => setPublicationDate(event.target.value)} /></label>
        </div>
        <div className="form-divider" />
        <div className="card-heading file-heading"><div><h2>Documento original</h2><p>Solo se aceptan archivos PDF de hasta 50 MB.</p></div></div>
        <label className={`dropzone ${file ? 'dropzone-selected' : ''}`}>
          <input ref={fileInputRef} type="file" disabled={pending} accept="application/pdf,.pdf" aria-label="Archivo PDF del fascículo 2" onChange={(event) => { setFile(event.target.files?.[0] ?? null); setError('') }} />
          <span className="upload-cloud"><Upload size={20} /></span>
          <span><strong>{file ? file.name : 'Selecciona un PDF para cargar'}</strong><small>{file ? `${(file.size / (1024 * 1024)).toFixed(1)} MB · Listo para subir` : 'El PDF se enviará al bucket privado fitoteca-pdfs'}</small></span>
          <span className="button button-outline browse-button">Examinar</span>
        </label>
        {status && <p className="upload-progress" role="status" aria-live="polite">{status}</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-footer"><span><ShieldCheck size={15} /> Carga privada · Acceso administrativo</span><button className="button button-primary" type="submit" disabled={pending}><Upload size={16} /> {pending ? 'Cargando…' : 'Cargar fascículo 02'}</button></div>
      </section>
      <aside className="upload-aside"><div className="aside-icon"><FileText size={19} /></div><h3>Almacenamiento seguro</h3><p>El PDF se guarda de forma privada y sus metadatos se registran en la biblioteca. El fascículo 1 no se modifica.</p><div className="aside-steps"><span><i>1</i> Validar PDF y metadatos</span><span><i>2</i> Guardar archivo privado</span><span><i>3</i> Registrar fascículo 02</span></div><div className="aside-caution"><ShieldCheck size={15} /><span>OCR, extracción de texto, revisión y publicación siguen deshabilitados.</span></div></aside>
    </form>
  </>
}
