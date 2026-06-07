import { Categoria } from '../models/Categoria'
import { API_URL } from './api'

const URL = `${API_URL}/categorias`

export const getCategorias = async (): Promise<Categoria[]> => {
  const res = await fetch(URL)
  return res.json()
}

export const getCategoriaById = async (id: string): Promise<Categoria> => {
  const res = await fetch(`${URL}/${id}`)
  return res.json()
}

export const createCategoria = async (data: Omit<Categoria, 'id'> & { id?: string }): Promise<Categoria> => {
  const res = await fetch(URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export const updateCategoria = async (id: string, data: Partial<Categoria>): Promise<Categoria> => {
  const res = await fetch(`${URL}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export const deleteCategoria = async (id: string): Promise<void> => {
  await fetch(`${URL}/${id}`, { method: 'DELETE' })
}
