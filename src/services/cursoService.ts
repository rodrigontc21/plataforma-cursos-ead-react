import { Curso } from '../models/Curso'
import { API_URL } from './api'

const URL = `${API_URL}/cursos`

export const getCursos = async (): Promise<Curso[]> => {
  const res = await fetch(URL)
  return res.json()
}

export const getCursoById = async (id: string): Promise<Curso> => {
  const res = await fetch(`${URL}/${id}`)
  return res.json()
}

export const createCurso = async (data: Omit<Curso, 'id'> & { id?: string }): Promise<Curso> => {
  const res = await fetch(URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export const updateCurso = async (id: string, data: Partial<Curso>): Promise<Curso> => {
  const res = await fetch(`${URL}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export const deleteCurso = async (id: string): Promise<void> => {
  await fetch(`${URL}/${id}`, { method: 'DELETE' })
}
