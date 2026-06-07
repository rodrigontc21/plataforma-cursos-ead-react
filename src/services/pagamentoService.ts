import { Pagamento } from '../models/Pagamento'
import { API_URL } from './api'

const URL = `${API_URL}/pagamentos`

export const getPagamentos = async (): Promise<Pagamento[]> => {
  const res = await fetch(URL)
  return res.json()
}

export const getPagamentoById = async (id: string): Promise<Pagamento> => {
  const res = await fetch(`${URL}/${id}`)
  return res.json()
}

export const createPagamento = async (data: Omit<Pagamento, 'id'> & { id?: string }): Promise<Pagamento> => {
  const res = await fetch(URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export const updatePagamento = async (id: string, data: Partial<Pagamento>): Promise<Pagamento> => {
  const res = await fetch(`${URL}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export const deletePagamento = async (id: string): Promise<void> => {
  await fetch(`${URL}/${id}`, { method: 'DELETE' })
}
