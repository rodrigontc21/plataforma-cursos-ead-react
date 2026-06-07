import { Avaliacao } from '../models/Avaliacao'
import { API_URL } from './api'

const URL = `${API_URL}/avaliacoes`

export const getAvaliacoes = async (): Promise<Avaliacao[]> => {
  const res = await fetch(URL)
  return res.json()
}

export const getAvaliacaoById = async (id: string): Promise<Avaliacao> => {
  const res = await fetch(`${URL}/${id}`)
  return res.json()
}

export const createAvaliacao = async (data: Omit<Avaliacao, 'id'> & { id?: string }): Promise<Avaliacao> => {
  const res = await fetch(URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export const updateAvaliacao = async (id: string, data: Partial<Avaliacao>): Promise<Avaliacao> => {
  const res = await fetch(`${URL}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export const deleteAvaliacao = async (id: string): Promise<void> => {
  await fetch(`${URL}/${id}`, { method: 'DELETE' })
}
