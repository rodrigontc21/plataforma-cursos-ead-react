export interface Assinatura {
  id: string
  idUsuario: string
  idPlano: string
  dataInicio: string
  dataFim: string
  status: 'ativa' | 'expirada' | 'cancelada'
}
