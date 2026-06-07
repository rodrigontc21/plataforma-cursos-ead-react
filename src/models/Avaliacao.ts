export interface Avaliacao {
  id: string
  idUsuario: string
  idCurso: string
  nota: 1 | 2 | 3 | 4 | 5
  comentario: string | null
  dataAvaliacao: string
}
