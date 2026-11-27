'use client'

import { useMemo, useState } from 'react'
import {
  ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpRight, Check, CheckCircle2,
  ChevronDown, CircleHelp, Clock3, FileCheck2, FileText, Filter, FolderOpen,
  MoreHorizontal, Search, ShieldCheck, Sparkles, Upload, X,
} from 'lucide-react'
import type { FitotecaDocumentRecord } from '@/lib/fitoteca-document-types'
import type { FitotecaDocument } from '@/lib/fitoteca-demo'
import { demoPageText } from '@/lib/fitoteca-demo'

export type Section = 'overview' | 'library' | 'upload' | 'processing' | 'review' | 'publishing'

type CommonProps = {
  documents: FitotecaDocument[]
  selectedId: number
  onSelect: (id: number) => void
  onNavigate: (section: Section) => void
  onUpdate: (id: number, patch: Partial<FitotecaDocument>) => void
  reviewedPages: Record<number, number[]>
  setReviewedPages: (id: number, page: number) => void
}

const statusStyle: Record<string, string> = {
  Pendiente: 'status-pending', Procesado: 'status-processed', 'En revisión': 'status-review', Publicado: 'status-published',
}

function StatusBadge({ status }: { status: FitotecaDocument['status'] }) {
  return <span className={`status-badge ${statusStyle[status]}`}><span className="status-dot" />{status}</span>
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="page-description">{description}</p></div>{action && <div className="heading-action">{action}</div>}</div>
}

function SectionCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <section className={`surface-card ${className}`}>{children}</section>
}

type ReadOnlyViewProps = {
  documents: FitotecaDocumentRecord[]
  totalCount: number
  loadError: boolean
  onNavigate: (section: Section) => void
}

export function OverviewView({ documents, totalCount, loadError, onNavigate }: ReadOnlyViewProps) {
  const totalPages = documents.reduce((total, document) => total + (document.total_paginas ?? 0), 0)
  const numberedDocuments = documents.filter((document) => document.numero !== null)
  const firstNumber = numberedDocuments[0]?.numero ?? null
  const lastNumber = numberedDocuments[numberedDocuments.length - 1]?.numero ?? null
  const recent = (numberedDocuments.length > 0 ? [...numberedDocuments].reverse() : [...documents].reverse()).slice(0, 4)
  const formatNumber = (value: number) => new Intl.NumberFormat('es-CL').format(value)

  return <>
    <PageHeading eyebrow="BIBLIOTECA DOCUMENTAL" title="Buenos días" description="Consulta los documentos registrados en Fitoteca China." action={<button className="button button-primary" onClick={() => onNavigate('upload')}><Upload size={16} /> Cargar fascículo</button>} />
    <div className={`demo-banner${loadError ? ' demo-banner-error' : ''}`} role={loadError ? 'alert' : 'status'}><span className="demo-banner-icon"><FileText size={16} /></span><div><strong>{loadError ? 'No se pudo consultar Supabase' : 'Datos reales · Solo lectura'}</strong><span>{loadError ? 'No se muestran datos de demostración como reemplazo.' : 'La biblioteca se lee desde public.fitoteca_documentos. Los flujos editoriales siguen en demostración.'}</span></div></div>
    <div className="metrics-grid">
      <Metric label="Documentos registrados" value={formatNumber(totalCount)} note="Conteo exacto en Supabase" icon={<FolderOpen size={18} />} tone="sage" />
      <Metric label="Páginas registradas" value={formatNumber(totalPages)} note="Suma de las páginas disponibles" icon={<FileText size={18} />} tone="slate" />
      <Metric label="Primer fascículo" value={firstNumber === null ? '—' : formatNumber(firstNumber)} note="Número más bajo registrado" icon={<ArrowLeft size={18} />} tone="amber" />
      <Metric label="Último fascículo" value={lastNumber === null ? '—' : formatNumber(lastNumber)} note="Número más alto registrado" icon={<ArrowRight size={18} />} tone="green" />
    </div>
    <div className="overview-grid">
      <SectionCard className="recent-card">
        <div className="card-heading"><div><h2>Biblioteca documental</h2><p>Ordenada por número de fascículo</p></div><button className="text-link" onClick={() => onNavigate('library')}>Ver biblioteca <ArrowRight size={15} /></button></div>
        <div className="recent-list">{recent.map((document) => <div className="recent-row recent-row-static" key={document.id}><span className="doc-number">{document.numero === null ? '—' : String(document.numero).padStart(2, '0')}</span><span className="recent-title"><strong>{document.titulo?.trim() || 'Sin título'}</strong><small>{document.total_paginas === null ? 'Páginas sin indicar' : `${formatNumber(document.total_paginas)} páginas`}</small></span></div>)}{recent.length === 0 && <div className="empty-search">{loadError ? 'La biblioteca no está disponible.' : 'Todavía no hay documentos registrados.'}</div>}</div>
      </SectionCard>
      <SectionCard className="workflow-card">
        <div className="card-heading"><div><h2>Fuente de datos</h2><p>Lectura protegida para administración</p></div><span className="workflow-count">Solo lectura</span></div>
        <div className="summary-list"><div className="summary-row"><span>Tabla</span><strong>public.fitoteca_documentos</strong></div><div className="summary-row"><span>Orden</span><strong>Número de fascículo</strong></div><div className="summary-row"><span>Datos mostrados</span><strong>Título · número · páginas</strong></div></div>
        <button className="workflow-cta" onClick={() => onNavigate('library')}>Ver biblioteca documental <ArrowRight size={15} /></button>
      </SectionCard>
    </div>
    <div className="overview-footnote"><CircleHelp size={15} /><span>El panel no modifica los documentos; los demás flujos continúan en modo demostración.</span></div>
  </>
}

function Metric({ label, value, note, icon, tone }: { label: string; value: string; note: string; icon: React.ReactNode; tone: string }) {
  return <SectionCard className="metric-card"><div className={`metric-icon metric-${tone}`}>{icon}</div><p className="metric-label">{label}</p><div className="metric-value">{value}</div><p className="metric-note">{note}</p></SectionCard>
}

export function LibraryView({ documents, totalCount, loadError, onNavigate }: ReadOnlyViewProps) {
  const [query, setQuery] = useState('')
  const filtered = useMemo(() => documents.filter((document) => {
    const searchText = `${document.titulo ?? ''} ${document.numero ?? ''}`.toLocaleLowerCase('es')
    return searchText.includes(query.trim().toLocaleLowerCase('es'))
  }), [documents, query])
  const formatNumber = (value: number) => new Intl.NumberFormat('es-CL').format(value)

  return <>
    <PageHeading eyebrow="GESTIÓN DOCUMENTAL" title="Biblioteca documental" description="Consulta los documentos registrados y sus metadatos disponibles." action={<button className="button button-primary" onClick={() => onNavigate('upload')}><Upload size={16} /> Cargar fascículo</button>} />
    <SectionCard className="library-card"><div className="library-toolbar"><label className="search-field"><Search size={16} /><input aria-label="Buscar fascículos" placeholder="Buscar por título o número..." value={query} onChange={(event) => setQuery(event.target.value)} /></label><span className="result-count">{formatNumber(filtered.length)} de {formatNumber(totalCount)} documentos</span></div>
      <div className="table-wrap"><table className="document-table"><thead><tr><th>NÚMERO</th><th>TÍTULO</th><th>PÁGINAS</th></tr></thead><tbody>{filtered.map((document) => <tr key={document.id}><td><span className="table-number">{document.numero === null ? '—' : String(document.numero).padStart(2, '0')}</span></td><td><div className="table-title"><span><strong>{document.titulo?.trim() || 'Sin título'}</strong></span></div></td><td>{document.total_paginas === null ? '—' : `${formatNumber(document.total_paginas)} págs.`}</td></tr>)}</tbody></table>{filtered.length === 0 && <div className="empty-search">{loadError ? 'No pudimos cargar los documentos.' : query ? 'No hay documentos que coincidan con la búsqueda.' : 'Todavía no hay documentos registrados.'}</div>}</div>
      <div className="table-footer"><span>Mostrando {formatNumber(filtered.length)} de {formatNumber(totalCount)} documentos</span><span>Supabase <span className="footer-dot">·</span> Solo lectura</span></div>
    </SectionCard>
    <div className={`library-note${loadError ? ' library-error' : ''}`} role={loadError ? 'alert' : undefined}><ShieldCheck size={16} /><span>{loadError ? 'Falló la consulta administrativa. No se reemplazaron los datos con información de demostración.' : 'Lectura administrativa protegida en servidor. Los archivos PDF y su contenido no se descargan en esta etapa.'}</span></div>
  </>
}

export function UploadView({ documents, onUpdate, onNavigate, onSelect }: CommonProps) {
  const nextDoc = documents.find((doc) => !doc.fileName) ?? documents[documents.length - 1]
  const [number, setNumber] = useState(String(nextDoc?.number ?? 7))
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [pages, setPages] = useState('')
  const [date, setDate] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!file) { setError('Selecciona un archivo PDF para continuar.'); return }
    const target = documents.find((doc) => doc.number === Number(number))
    if (!target) { setError('El número de fascículo no es válido.'); return }
    if (!title.trim() || !author.trim() || !pages || Number(pages) < 1) { setError('Completa los campos obligatorios antes de continuar.'); return }
    onUpdate(target.id, { title: title.trim(), author: author.trim(), pages: Number(pages), status: 'Pendiente', reviewed: 0, publishedAt: date || '—', fileName: file.name })
    onSelect(target.id)
    setMessage(`“${title.trim()}” se agregó a la biblioteca de demostración.`)
    setTitle(''); setAuthor(''); setPages(''); setDate(''); setFile(null)
  }

  return <>
    <PageHeading eyebrow="BIBLIOTECA DOCUMENTAL" title="Cargar fascículo" description="Completa los datos editoriales y selecciona el documento original en PDF." />
    {message && <div className="success-alert"><CheckCircle2 size={17} /><span>{message}</span><button className="text-link" onClick={() => onNavigate('library')}>Ver biblioteca <ArrowRight size={14} /></button><button className="icon-button" aria-label="Cerrar mensaje" onClick={() => setMessage('')}><X size={15} /></button></div>}
    <form className="upload-layout" onSubmit={submit}>
      <SectionCard className="upload-form-card"><div className="card-heading"><div><h2>Información del fascículo</h2><p>Los campos con asterisco son obligatorios.</p></div><span className="required-note">* Obligatorio</span></div>
        <div className="form-grid"><label className="form-field"><span>Número de fascículo <b>*</b></span><select value={number} onChange={(event) => setNumber(event.target.value)}>{documents.map((doc) => <option key={doc.id} value={doc.number}>Fascículo {String(doc.number).padStart(2, '0')}{doc.fileName ? ' · Reemplazar PDF' : ' · Sin cargar'}</option>)}</select></label>
        <label className="form-field full-field"><span>Título <b>*</b></span><input required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Ej. Plantas para el bienestar integral" /></label>
        <label className="form-field"><span>Autor o autora <b>*</b></span><input required value={author} onChange={(event) => setAuthor(event.target.value)} placeholder="Nombre del autor" /></label>
        <label className="form-field"><span>Cantidad de páginas <b>*</b></span><input required type="number" min="1" value={pages} onChange={(event) => setPages(event.target.value)} placeholder="Ej. 32" /></label>
        <label className="form-field full-field"><span>Fecha de publicación</span><input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label></div>
        <div className="form-divider" /><div className="card-heading file-heading"><div><h2>Documento original</h2><p>Solo se aceptan archivos PDF de hasta 50 MB.</p></div></div>
        <label className={`dropzone ${file ? 'dropzone-selected' : ''}`}><input type="file" accept="application/pdf,.pdf" onChange={(event) => { const chosen = event.target.files?.[0] ?? null; setFile(chosen); setError('') }} /><span className="upload-cloud"><Upload size={20} /></span><span><strong>{file ? file.name : 'Selecciona un PDF para cargar'}</strong><small>{file ? `${(file.size / (1024 * 1024)).toFixed(1)} MB · Listo para la demostración` : 'o arrastra y suelta el archivo aquí'}</small></span><span className="button button-outline browse-button">Examinar</span></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-footer"><span><ShieldCheck size={15} /> Archivo privado · Simulación local</span><button className="button button-primary" type="submit"><Upload size={16} /> Simular carga</button></div>
      </SectionCard>
      <aside className="upload-aside"><div className="aside-icon"><FileText size={19} /></div><h3>Después de cargar</h3><p>El fascículo aparecerá en tu biblioteca como pendiente. Desde allí podrás procesarlo y revisar el texto extraído página por página.</p><div className="aside-steps"><span><i>1</i> Cargar PDF</span><span><i>2</i> Procesar contenido</span><span><i>3</i> Revisar y publicar</span></div><div className="aside-caution"><ShieldCheck size={15} /><span>Los archivos de esta demostración no se envían ni se guardan en un servidor.</span></div></aside>
    </form>
  </>
}

export function ProcessingView({ documents, selectedId, onSelect, onUpdate, onNavigate }: CommonProps) {
  const doc = documents.find((item) => item.id === selectedId && item.status === 'Pendiente' && item.fileName) ?? documents.find((item) => item.status === 'Pendiente' && item.fileName) ?? documents.find((item) => item.id === selectedId) ?? documents[0]
  const [processed, setProcessed] = useState(false)
  const [error, setError] = useState('')
  return <>
    <PageHeading eyebrow="FLUJO EDITORIAL · ETAPA 02" title="Procesamiento" description="Prepara los documentos para la revisión editorial." />
    <div className="notice-banner"><Sparkles size={16} /><span><strong>Procesamiento de demostración.</strong> No se ejecuta OCR ni extracción de texto real en esta etapa.</span></div>
    <div className="processing-layout"><SectionCard className="processing-main"><div className="card-heading"><div><h2>Documento por procesar</h2><p>Selecciona un fascículo cargado que esté pendiente.</p></div><span className="step-chip">ETAPA 02 / 04</span></div>
      <label className="form-field"><span>Fascículo</span><select value={doc?.id ?? ''} onChange={(event) => { onSelect(Number(event.target.value)); setProcessed(false); setError('') }}>{documents.filter((item) => item.fileName).map((item) => <option key={item.id} value={item.id}>Fascículo {String(item.number).padStart(2, '0')} · {item.title} {item.status !== 'Pendiente' ? `(${item.status})` : ''}</option>)}</select></label>
      {doc?.fileName ? <div className="process-file"><span className="pdf-file-icon">PDF</span><span><strong>{doc.fileName}</strong><small>{doc.pages} páginas · Documento de demostración</small></span><StatusBadge status={doc.status} /></div> : <div className="empty-process">Carga primero un documento PDF para iniciar el procesamiento.</div>}
      <div className="process-summary"><div><span>Páginas detectadas</span><strong>{doc?.pages || '—'}</strong></div><div><span>Páginas procesadas</span><strong>{processed || doc?.status !== 'Pendiente' ? doc?.pages : 0} <small>/ {doc?.pages || 0}</small></strong></div><div><span>Estado</span><strong className="summary-state">{processed ? 'Completado' : doc?.status}</strong></div></div>
      {processed && <div className="success-alert process-success"><CheckCircle2 size={17} /><span>Procesamiento simulado completado. Puedes continuar a revisión.</span></div>}
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="processing-actions"><button className="button button-outline" onClick={() => onNavigate('library')}><ArrowLeft size={15} /> Biblioteca</button><div className="flex-gap"><button className="button button-primary" disabled={!doc?.fileName || doc.status !== 'Pendiente'} onClick={() => { onUpdate(doc.id, { status: 'Procesado' }); setProcessed(true); setError('') }}><Sparkles size={15} /> {processed ? 'Procesamiento listo' : 'Simular procesamiento'}</button>{(processed || doc?.status === 'Procesado') && <button className="button button-primary" onClick={() => onNavigate('review')}>Ir a revisión <ArrowRight size={15} /></button>}</div></div>
    </SectionCard><aside className="processing-aside"><div className="aside-icon"><Clock3 size={19} /></div><h3>¿Qué ocurre en esta etapa?</h3><p>En una versión conectada, el sistema leerá el contenido del PDF y preparará el texto de cada página para su revisión.</p><div className="process-steps"><span className="step-done"><Check size={13} /> Documento cargado</span><span className="step-current"><i /> Procesamiento</span><span><i /> Revisión editorial</span><span><i /> Publicación</span></div></aside></div>
  </>
}

export function ReviewView({ documents, selectedId, onSelect, onUpdate, onNavigate, reviewedPages, setReviewedPages }: CommonProps) {
  const doc = documents.find((item) => item.id === selectedId) ?? documents.find((item) => item.status === 'En revisión') ?? documents[0]
  const [page, setPage] = useState(1)
  const [text, setText] = useState(demoPageText[page - 1] ?? demoPageText[0])
  const [saved, setSaved] = useState(false)
  const pageCount = Math.max(doc?.pages ?? 1, 1)
  const checkedPages = reviewedPages[doc?.id ?? 0] ?? []
  const currentReviewed = checkedPages.includes(page)
  const canReview = doc?.status !== 'Pendiente' && doc?.fileName
  function goToPage(next: number) { const safe = Math.max(1, Math.min(pageCount, next)); setPage(safe); setText(demoPageText[(safe - 1) % demoPageText.length] ?? demoPageText[0]); setSaved(false) }
  return <>
    <PageHeading eyebrow="FLUJO EDITORIAL · ETAPA 03" title="Revisión editorial" description="Contrasta el texto extraído con el documento original y guarda tus correcciones." action={<button className="button button-outline" onClick={() => onNavigate('publishing')}><ShieldCheck size={16} /> Ir a publicación</button>} />
    <div className="review-toolbar"><label className="review-select"><span>Revisando</span><select value={doc?.id ?? ''} onChange={(event) => { onSelect(Number(event.target.value)); setPage(1); setText(demoPageText[0]); setSaved(false) }}>{documents.filter((item) => item.fileName && item.status !== 'Pendiente').map((item) => <option key={item.id} value={item.id}>Fascículo {String(item.number).padStart(2, '0')} · {item.title}</option>)}</select><ChevronDown size={15} /></label><div className="review-progress"><span>{checkedPages.length} de {pageCount} páginas revisadas</span><div className="progress-track"><span className="progress-fill progress-green" style={{ width: `${Math.min(100, (checkedPages.length / pageCount) * 100)}%` }} /></div></div></div>
    {!canReview ? <SectionCard className="review-empty"><div className="empty-icon"><FileText size={22} /></div><h2>El documento aún no está procesado</h2><p>Procesa el fascículo antes de comenzar la revisión editorial.</p><button className="button button-primary" onClick={() => onNavigate('processing')}>Ir a procesamiento <ArrowRight size={15} /></button></SectionCard> : <div className="review-layout">
      <SectionCard className="pdf-preview"><div className="preview-toolbar"><span><FileText size={15} /> Original · página {page}</span><button className="icon-button" aria-label="Descargar PDF de demostración" title="Descargar PDF"><ArrowDownToLine size={16} /></button></div><div className="pdf-page"><div className="pdf-brand"><span>FITOTECA CHINA</span><span>FASCÍCULO {String(doc.number).padStart(2, '0')}</span></div><div className="pdf-line pdf-line-wide" /><div className="pdf-line pdf-line-medium" /><div className="pdf-chapter">{doc.title}</div><div className="pdf-line" /><div className="pdf-paragraph"><span /><span /><span /><span /><span /><span /></div><div className="pdf-subheading">{page === 1 ? 'Una mirada integral' : 'Plantas y tradición'}</div><div className="pdf-paragraph short"><span /><span /><span /><span /></div><div className="pdf-page-number">{page}</div></div><div className="pdf-nav"><button className="icon-button" aria-label="Página anterior" disabled={page <= 1} onClick={() => goToPage(page - 1)}><ArrowLeft size={16} /></button><span>Página <strong>{page}</strong> de {pageCount}</span><button className="icon-button" aria-label="Página siguiente" disabled={page >= pageCount} onClick={() => goToPage(page + 1)}><ArrowRight size={16} /></button></div></SectionCard>
      <SectionCard className="editor-card"><div className="editor-heading"><div><span className="editor-label">TEXTO EXTRAÍDO · PÁGINA {String(page).padStart(2, '0')}</span><h2>Revisión de contenido</h2></div>{currentReviewed ? <span className="reviewed-label"><CheckCircle2 size={14} /> Revisada</span> : <span className="pending-label"><Clock3 size={14} /> Pendiente</span>}</div><div className="editor-meta"><span>Fascículo {String(doc.number).padStart(2, '0')}</span><span className="meta-separator">·</span><span>Español</span><span className="meta-separator">·</span><span>Texto de ejemplo</span></div><label className="sr-only" htmlFor="review-text">Texto de la página {page}</label><textarea id="review-text" className="editor-textarea" value={text} onChange={(event) => { setText(event.target.value); setSaved(false) }} /><div className="editor-hint"><CircleHelp size={14} /><span>El texto de esta vista es ilustrativo, no proviene del PDF.</span></div>{saved && <div className="save-confirm"><CheckCircle2 size={15} /> Cambios guardados en esta demostración.</div>}<div className="editor-footer"><button className="button button-outline" onClick={() => { setSaved(true); if (!currentReviewed) setReviewedPages(doc.id, page); if (doc.status === 'Procesado') onUpdate(doc.id, { status: 'En revisión' }) }}><Check size={15} /> {currentReviewed ? 'Guardar cambios' : 'Guardar y marcar revisada'}</button><button className="button button-quiet" onClick={() => goToPage(page + 1)} disabled={page >= pageCount}>Siguiente página <ArrowRight size={15} /></button></div></SectionCard>
    </div>}
    {canReview && <div className="review-bottom"><span><ShieldCheck size={15} /> Para publicar, todas las páginas deben estar revisadas.</span><button className="text-link" onClick={() => onNavigate('publishing')}>Revisar estado de publicación <ArrowRight size={15} /></button></div>}
  </>
}

export function PublishingView({ documents, selectedId, onSelect, onUpdate, onNavigate, reviewedPages }: CommonProps) {
  const doc = documents.find((item) => item.id === selectedId) ?? documents.find((item) => item.status === 'En revisión') ?? documents[0]
  const checkedCount = reviewedPages[doc?.id ?? 0]?.length ?? doc?.reviewed ?? 0
  const allReviewed = !!doc && checkedCount >= doc.pages && doc.pages > 0
  const [confirmed, setConfirmed] = useState(false)
  const [published, setPublished] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  return <>
    <PageHeading eyebrow="FLUJO EDITORIAL · ETAPA 04" title="Publicación" description="Comprueba el estado editorial antes de publicar en Fitoteca China." />
    <div className="notice-banner"><ShieldCheck size={16} /><span>{allReviewed ? 'Todas las páginas están revisadas. El fascículo está listo para confirmar.' : 'La publicación se habilitará cuando todas las páginas hayan sido revisadas.'}</span></div>
    <div className="publishing-layout"><SectionCard className="publish-main"><div className="card-heading"><div><h2>Resumen editorial</h2><p>Selección del fascículo listo para publicación</p></div><span className="step-chip">ETAPA 04 / 04</span></div><label className="form-field"><span>Fascículo</span><select value={doc?.id ?? ''} onChange={(event) => { onSelect(Number(event.target.value)); setPublished(false); setShowConfirm(false) }}>{documents.filter((item) => item.fileName).map((item) => <option key={item.id} value={item.id}>Fascículo {String(item.number).padStart(2, '0')} · {item.title}</option>)}</select></label>
      <div className="publish-document"><div className="publish-cover"><span>FITOTECA<br />CHINA</span><small>FASCÍCULO {String(doc?.number ?? 0).padStart(2, '0')}</small></div><div className="publish-doc-info"><span className="eyebrow">FASCÍCULO {String(doc?.number ?? 0).padStart(2, '0')}</span><h3>{doc?.title}</h3><p>{doc?.author} <span>·</span> {doc?.pages || 0} páginas</p><StatusBadge status={published ? 'Publicado' : doc?.status ?? 'Pendiente'} /></div></div>
      <div className="publish-checklist"><div className="checklist-row"><span className={doc?.fileName ? 'checklist-icon is-done' : 'checklist-icon'}>{doc?.fileName ? <Check size={14} /> : <X size={14} />}</span><span>Documento PDF cargado</span><strong>{doc?.fileName ? 'Completo' : 'Pendiente'}</strong></div><div className="checklist-row"><span className={doc?.status !== 'Pendiente' ? 'checklist-icon is-done' : 'checklist-icon'}>{doc?.status !== 'Pendiente' ? <Check size={14} /> : <Clock3 size={14} />}</span><span>Procesamiento completado</span><strong>{doc?.status !== 'Pendiente' ? 'Completo' : 'Pendiente'}</strong></div><div className="checklist-row"><span className={allReviewed ? 'checklist-icon is-done' : 'checklist-icon is-waiting'}>{allReviewed ? <Check size={14} /> : <Clock3 size={14} />}</span><span>Páginas revisadas</span><strong>{checkedCount} / {doc?.pages ?? 0}</strong></div></div>
      {published && <div className="success-alert"><CheckCircle2 size={17} /><span>Publicación simulada completada. El estado se actualizó en la biblioteca.</span></div>}
      <div className="publish-footer"><span>{allReviewed ? 'El fascículo cumple los requisitos de revisión.' : 'Completa la revisión de todas las páginas para continuar.'}</span><button className="button button-primary" disabled={!allReviewed || !!published} onClick={() => setShowConfirm(true)}><ShieldCheck size={16} /> Publicar fascículo</button></div>
      {!allReviewed && <button className="text-link go-review-link" onClick={() => { onSelect(doc.id); onNavigate(doc?.status === 'Pendiente' ? 'processing' : 'review') }}>Continuar revisión editorial <ArrowRight size={15} /></button>}
    </SectionCard><aside className="publish-aside"><div className="aside-icon"><ShieldCheck size={19} /></div><h3>Antes de publicar</h3><p>La revisión de todas las páginas es obligatoria para garantizar la calidad del contenido disponible en la aplicación pública.</p><div className="privacy-note"><ShieldCheck size={15} /><span>La publicación aquí es simulada. No se conecta con Fitoteca China.</span></div></aside></div>
    {showConfirm && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowConfirm(false) }}><section className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title"><button className="icon-button modal-close" aria-label="Cerrar" onClick={() => setShowConfirm(false)}><X size={17} /></button><div className="modal-icon"><ShieldCheck size={20} /></div><p className="eyebrow">CONFIRMACIÓN DE PUBLICACIÓN</p><h2 id="confirm-title">¿Publicar este fascículo?</h2><p>Vas a publicar “{doc?.title}” en Fitoteca China. En la versión final, esta acción hará visible el contenido a los lectores.</p><div className="modal-summary"><span><CheckCircle2 size={15} /> {doc?.pages} de {doc?.pages} páginas revisadas</span><span><FileText size={15} /> Fascículo {String(doc?.number ?? 0).padStart(2, '0')}</span></div><div className="modal-actions"><button className="button button-outline" onClick={() => setShowConfirm(false)}>Cancelar</button><button className="button button-primary" onClick={() => { setConfirmed(true); setPublished(true); onUpdate(doc.id, { status: 'Publicado', publishedAt: '26 nov 2026' }); setShowConfirm(false) }}><ShieldCheck size={15} /> Confirmar publicación</button></div>{confirmed && <span className="sr-only">Publicación confirmada</span>}</section></div>}
  </>
}

export function PageFooter() { return <footer className="app-footer"><span>FITOTECA ADMIN <i>·</i> PANEL DE GESTIÓN DOCUMENTAL</span><span>Modo demostración <span className="footer-dot">·</span> v0.1</span></footer> }
