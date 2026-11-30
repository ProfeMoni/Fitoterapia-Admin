'use client'

import { useMemo, useState } from 'react'
import { BookOpen, ChevronDown, CircleHelp, FileCheck2, FileText, LayoutDashboard, Leaf, LogOut, Menu, PanelLeftClose, Upload, X, ScanText, ShieldCheck } from 'lucide-react'
import { initialDocuments, type FitotecaDocument } from '@/lib/fitoteca-demo'
import type { FitotecaDocumentRecord } from '@/lib/fitoteca-document-types'
import { LibraryView, OverviewView, PageFooter, ProcessingView, PublishingView, ReviewView, UploadView } from '@/components/admin-views'
import type { Section } from '@/components/admin-views'
import { signOutAction } from '@/app/admin/actions'

const navigation: { id: Section; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Panel general', icon: LayoutDashboard },
  { id: 'library', label: 'Biblioteca documental', icon: BookOpen },
  { id: 'upload', label: 'Cargar fascículo', icon: Upload },
  { id: 'processing', label: 'Procesamiento', icon: ScanText },
  { id: 'review', label: 'Revisión editorial', icon: FileCheck2 },
  { id: 'publishing', label: 'Publicación', icon: ShieldCheck },
]
const titles: Record<Section, string> = { overview: 'Panel general', library: 'Biblioteca documental', upload: 'Cargar fascículo', processing: 'Procesamiento', review: 'Revisión editorial', publishing: 'Publicación' }

export default function FitotecaAdmin({ email, fitotecaDocuments, totalDocuments, documentsLoadFailed }: { email: string; fitotecaDocuments: FitotecaDocumentRecord[]; totalDocuments: number; documentsLoadFailed: boolean }) {
  const initials = email.split('@')[0].slice(0, 2).toUpperCase() || 'AD'
  const [section, setSection] = useState<Section>('overview')
  const [documents, setDocuments] = useState(initialDocuments)
  const [selectedId, setSelectedId] = useState(3)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [reviewedPages, setPages] = useState<Record<number, number[]>>({ 1: Array.from({ length: 32 }, (_, i) => i + 1), 2: Array.from({ length: 28 }, (_, i) => i + 1), 3: [1, 2, 3], 5: Array.from({ length: 14 }, (_, i) => i + 1) })
  const selected = useMemo(() => documents.find((doc) => doc.id === selectedId) ?? documents[0], [documents, selectedId])

  function updateDocument(id: number, patch: Partial<FitotecaDocument>) { setDocuments((current) => current.map((doc) => doc.id === id ? { ...doc, ...patch } : doc)) }
  function setReviewedPage(id: number, page: number) { setPages((current) => current[id]?.includes(page) ? current : { ...current, [id]: [...(current[id] ?? []), page] }); setDocuments((current) => current.map((doc) => doc.id === id ? { ...doc, reviewed: Math.max(doc.reviewed, (reviewedPages[id]?.length ?? doc.reviewed) + (reviewedPages[id]?.includes(page) ? 0 : 1)) } : doc)) }
  function navigate(id: Section) {
    if (id === 'processing' && !documents.some((doc) => doc.id === selectedId && doc.status === 'Pendiente' && doc.fileName)) {
      const pendingDocument = documents.find((doc) => doc.status === 'Pendiente' && doc.fileName)
      if (pendingDocument) setSelectedId(pendingDocument.id)
    }
    setSection(id)
    setSidebarOpen(false)
  }
  const props = { documents, selectedId, onSelect: setSelectedId, onNavigate: navigate, onUpdate: updateDocument, reviewedPages, setReviewedPages: setReviewedPage }
  const readOnlyProps = { documents: fitotecaDocuments, totalCount: totalDocuments, loadError: documentsLoadFailed, onNavigate: navigate }
  const activeNav = navigation.find((item) => item.id === section)

  return <div className="admin-shell">
    <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}><div className="brand-row"><div className="brand-mark"><Leaf size={19} strokeWidth={1.8} /></div><div className="brand-name"><strong>fitoteca</strong><span>ADMINISTRACIÓN</span></div><button className="icon-button mobile-close" aria-label="Cerrar menú" onClick={() => setSidebarOpen(false)}><X size={17} /></button></div>
      <div className="collection-chip"><span className="collection-leaf"><Leaf size={14} /></span><div><span>PROYECTO ACTIVO</span><strong>Fitoteca China</strong></div><ChevronDown size={15} /></div>
      <div className="nav-caption">ESPACIO DE TRABAJO</div><nav className="side-nav" aria-label="Navegación principal">{navigation.map(({ id, label, icon: Icon }) => <button key={id} className={`nav-item ${section === id ? 'nav-active' : ''}`} aria-current={section === id ? 'page' : undefined} onClick={() => navigate(id)}><Icon size={17} strokeWidth={section === id ? 2.1 : 1.8} /><span>{label}</span>{id === 'processing' && <i className="nav-count">1</i>}</button>)}</nav>
      <div className="sidebar-spacer" /><div className="sidebar-support"><div className="support-icon"><CircleHelp size={17} /></div><div><strong>¿Necesitas ayuda?</strong><span>Guía de administración</span></div></div><div className="profile-row"><span className="profile-avatar">{initials}</span><span className="profile-info"><strong>{email}</strong><small>Administradora</small></span></div>
    </aside>
    {sidebarOpen && <button className="sidebar-scrim" aria-label="Cerrar menú" onClick={() => setSidebarOpen(false)} />}
    <div className="main-column"><header className="topbar"><div className="topbar-left"><button className="icon-button mobile-menu" aria-label="Abrir menú" onClick={() => setSidebarOpen(true)}><Menu size={19} /></button><span className="breadcrumb-root">Fitoteca China</span><span className="breadcrumb-slash">/</span><span className="breadcrumb-current">{titles[section]}</span></div><div className="topbar-right"><span className="topbar-status"><i /> {section === 'upload' ? 'Carga real · Fascículo 02' : section === 'overview' || section === 'library' ? 'Supabase · Lectura administrativa' : 'Flujo de demostración'}</span><span className="topbar-divider" /><button className="help-button"><CircleHelp size={16} /><span>Ayuda</span></button><form action={signOutAction} className="signout-form"><button className="signout-button" type="submit"><LogOut size={15} aria-hidden="true" /><span>Cerrar sesión</span></button></form></div></header>
      <main className="main-content"><div className="main-content-inner">
        {section === 'overview' && <OverviewView {...readOnlyProps} />}
        {section === 'library' && <LibraryView {...readOnlyProps} />}
        {section === 'upload' && <UploadView {...props} />}
        {section === 'processing' && <ProcessingView {...props} />}
        {section === 'review' && <ReviewView {...props} />}
        {section === 'publishing' && <PublishingView {...props} />}
        <PageFooter />
      </div></main>
    </div>
  </div>
}
