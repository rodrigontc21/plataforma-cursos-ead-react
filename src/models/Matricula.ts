export interface Matricula {
  id: string
  idUsuario: string
  idCurso: string
  dataMatricula: string
  dataConclusao: string | null
  status: 'ativa' | 'concluida' | 'cancelada'
}
