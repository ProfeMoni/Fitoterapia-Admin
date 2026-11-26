export type DocumentStatus = 'Pendiente' | 'Procesado' | 'En revisión' | 'Publicado'

export type FitotecaDocument = {
  id: number
  number: number
  title: string
  author: string
  pages: number
  status: DocumentStatus
  reviewed: number
  publishedAt: string
  fileName: string | null
}

export const initialDocuments: FitotecaDocument[] = [
  { id: 1, number: 1, title: 'Principios de la fitoterapia china', author: 'Mei Lin', pages: 32, status: 'Publicado', reviewed: 32, publishedAt: '12 feb 2025', fileName: 'fasciculo-01-principios.pdf' },
  { id: 2, number: 2, title: 'El sistema de los cinco elementos', author: 'Mei Lin', pages: 28, status: 'Publicado', reviewed: 28, publishedAt: '04 mar 2025', fileName: 'fasciculo-02-cinco-elementos.pdf' },
  { id: 3, number: 3, title: 'Plantas para el equilibrio digestivo', author: 'Lucía Herrera', pages: 4, status: 'En revisión', reviewed: 3, publishedAt: '—', fileName: 'fasciculo-03-equilibrio-digestivo.pdf' },
  { id: 4, number: 4, title: 'Energía vital y plantas adaptógenas', author: 'Dr. Ren Wu', pages: 36, status: 'Procesado', reviewed: 0, publishedAt: '—', fileName: 'fasciculo-04-energia-vital.pdf' },
  { id: 5, number: 5, title: 'El cuidado de la piel desde la tradición', author: 'Lucía Herrera', pages: 22, status: 'En revisión', reviewed: 14, publishedAt: '—', fileName: 'fasciculo-05-cuidado-piel.pdf' },
  { id: 6, number: 6, title: 'Infusiones, raíces y fórmulas clásicas', author: 'Mei Lin', pages: 18, status: 'Pendiente', reviewed: 0, publishedAt: '—', fileName: 'fasciculo-06-formulas.pdf' },
  { id: 7, number: 7, title: 'La fitoterapia en cada estación', author: 'Por asignar', pages: 0, status: 'Pendiente', reviewed: 0, publishedAt: '—', fileName: null },
]

export const demoPageText = [
  'La tradición de la fitoterapia china observa el cuerpo como un sistema dinámico en relación con su entorno. En el cuidado digestivo, esta mirada considera tanto los hábitos cotidianos como la naturaleza de los alimentos y las plantas.',
  'El jengibre (Zingiber officinale) se utiliza tradicionalmente para acompañar la digestión. Su carácter cálido lo convierte en una presencia frecuente en infusiones y preparaciones de uso cotidiano.',
  'La menta (Mentha haplocalyx) aporta una nota fresca y aromática. En las fórmulas tradicionales se combina con otras plantas, atendiendo siempre al contexto y a las necesidades particulares de cada persona.',
  'Las fórmulas herbales forman parte de una práctica individualizada. La selección de plantas, la preparación y la duración del uso deben considerar la historia y el bienestar de cada persona.',
]
