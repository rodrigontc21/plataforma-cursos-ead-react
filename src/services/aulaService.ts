import { Aula } from '../models/Aula'
import { API_URL } from './api'

const URL = `${API_URL}/aulas`

export const getAulas = async (): Promise<Aula[]> => {
  const res = await fetch(URL)
  return res.json()
}

export const getAulaById = async (id: string): Promise<Aula> => {
  const res = await fetch(`${URL}/${id}`)
  return res.json()
}

export const createAula = async (data: Omit<Aula, 'id'> & { id?: string }): Promise<Aula> => {
  const res = await fetch(URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export const updateAula = async (id: string, data: Partial<Aula>): Promise<Aula> => {
  const res = await fetch(`${URL}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export const deleteAula = async (id: string): Promise<void> => {
  await fetch(`${URL}/${id}`, { method: 'DELETE' })
}
