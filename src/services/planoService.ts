import { Plano } from '../models/Plano'
import { API_URL } from './api'

const URL = `${API_URL}/planos`

export const getPlanos = async (): Promise<Plano[]> => {
  const res = await fetch(URL)
  return res.json()
}

export const getPlanoById = async (id: string): Promise<Plano> => {
  const res = await fetch(`${URL}/${id}`)
  return res.json()
}

export const createPlano = async (data: Omit<Plano, 'id'> & { id?: string }): Promise<Plano> => {
  const res = await fetch(URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export const updatePlano = async (id: string, data: Partial<Plano>): Promise<Plano> => {
  const res = await fetch(`${URL}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export const deletePlano = async (id: string): Promise<void> => {
  await fetch(`${URL}/${id}`, { method: 'DELETE' })
}
