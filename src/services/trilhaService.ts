import { Trilha } from '../models/Trilha'
import { API_URL } from './api'

const URL = `${API_URL}/trilhas`

export const getTrilhas = async (): Promise<Trilha[]> => {
  const res = await fetch(URL)
  return res.json()
}

export const getTrilhaById = async (id: string): Promise<Trilha> => {
  const res = await fetch(`${URL}/${id}`)
  return res.json()
}

export const createTrilha = async (data: Omit<Trilha, 'id'> & { id?: string }): Promise<Trilha> => {
  const res = await fetch(URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export const updateTrilha = async (id: string, data: Partial<Trilha>): Promise<Trilha> => {
  const res = await fetch(`${URL}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export const deleteTrilha = async (id: string): Promise<void> => {
  await fetch(`${URL}/${id}`, { method: 'DELETE' })
}
