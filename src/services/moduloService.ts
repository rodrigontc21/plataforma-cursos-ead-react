import { Modulo } from '../models/Modulo'
import { API_URL } from './api'

const URL = `${API_URL}/modulos`

export const getModulos = async (): Promise<Modulo[]> => {
  const res = await fetch(URL)
  return res.json()
}

export const getModuloById = async (id: string): Promise<Modulo> => {
  const res = await fetch(`${URL}/${id}`)
  return res.json()
}

export const createModulo = async (data: Omit<Modulo, 'id'> & { id?: string }): Promise<Modulo> => {
  const res = await fetch(URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export const updateModulo = async (id: string, data: Partial<Modulo>): Promise<Modulo> => {
  const res = await fetch(`${URL}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export const deleteModulo = async (id: string): Promise<void> => {
  await fetch(`${URL}/${id}`, { method: 'DELETE' })
}
