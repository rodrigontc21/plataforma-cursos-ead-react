import { TrilhaCurso } from '../models/TrilhaCurso'
import { API_URL } from './api'

const URL = `${API_URL}/trilhaCurso`

export const getTrilhaCursos = async (): Promise<TrilhaCurso[]> => {
  const res = await fetch(URL)
  return res.json()
}

export const getTrilhaCursoById = async (id: string): Promise<TrilhaCurso> => {
  const res = await fetch(`${URL}/${id}`)
  return res.json()
}

export const createTrilhaCurso = async (data: Omit<TrilhaCurso, 'id'> & { id?: string }): Promise<TrilhaCurso> => {
  const res = await fetch(URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export const updateTrilhaCurso = async (id: string, data: Partial<TrilhaCurso>): Promise<TrilhaCurso> => {
  const res = await fetch(`${URL}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export const deleteTrilhaCurso = async (id: string): Promise<void> => {
  await fetch(`${URL}/${id}`, { method: 'DELETE' })
}
