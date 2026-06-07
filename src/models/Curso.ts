export interface Curso {
  id: string
  titulo: string
  descricao: string
  idCategoria: string
  idInstrutor: string
  cargaHoraria: number
  nivel: 'Iniciante' | 'Intermediário' | 'Avançado'
  totalAulas: number
  dataCriacao: string
}
