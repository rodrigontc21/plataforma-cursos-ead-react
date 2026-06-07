import { ProgressoAula } from '../models/ProgressoAula'
import { API_URL } from './api'

const URL = `${API_URL}/progressoAula`

export const getProgressos = async (): Promise<ProgressoAula[]> => {
  const res = await fetch(URL)
  return res.json()
}

export const getProgressoById = async (id: string): Promise<ProgressoAula> => {
  const res = await fetch(`${URL}/${id}`)
  return res.json()
}

export const createProgresso = async (data: Omit<ProgressoAula, 'id'> & { id?: string }): Promise<ProgressoAula> => {
  const res = await fetch(URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export const updateProgresso = async (id: string, data: Partial<ProgressoAula>): Promise<ProgressoAula> => {
  const res = await fetch(`${URL}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export const deleteProgresso = async (id: string): Promise<void> => {
  await fetch(`${URL}/${id}`, { method: 'DELETE' })
}
