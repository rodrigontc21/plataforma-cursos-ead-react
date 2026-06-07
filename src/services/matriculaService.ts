import { Matricula } from '../models/Matricula'
import { API_URL } from './api'

const URL = `${API_URL}/matriculas`

export const getMatriculas = async (): Promise<Matricula[]> => {
  const res = await fetch(URL)
  return res.json()
}

export const getMatriculaById = async (id: string): Promise<Matricula> => {
  const res = await fetch(`${URL}/${id}`)
  return res.json()
}

export const createMatricula = async (data: Omit<Matricula, 'id'> & { id?: string }): Promise<Matricula> => {
  const res = await fetch(URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export const updateMatricula = async (id: string, data: Partial<Matricula>): Promise<Matricula> => {
  const res = await fetch(`${URL}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export const deleteMatricula = async (id: string): Promise<void> => {
  await fetch(`${URL}/${id}`, { method: 'DELETE' })
}
