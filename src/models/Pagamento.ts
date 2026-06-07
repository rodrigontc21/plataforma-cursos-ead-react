export interface Pagamento {
  id: string
  idAssinatura: string
  valor: number
  dataPagamento: string
  metodoPagamento: 'PIX' | 'Boleto' | 'Cartão'
  idTransacao: string
}
