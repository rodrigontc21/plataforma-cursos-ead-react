import { Assinatura } from '../models/Assinatura'
import { API_URL } from './api'

const URL = `${API_URL}/assinaturas`

export const getAssinaturas = async (): Promise<Assinatura[]> => {
  const res = await fetch(URL)
  return res.json()
}

export const getAssinaturaById = async (id: string): Promise<Assinatura> => {
  const res = await fetch(`${URL}/${id}`)
  return res.json()
}

export const createAssinatura = async (data: Omit<Assinatura, 'id'> & { id?: string }): Promise<Assinatura> => {
  const res = await fetch(URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export const updateAssinatura = async (id: string, data: Partial<Assinatura>): Promise<Assinatura> => {
  const res = await fetch(`${URL}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export const deleteAssinatura = async (id: string): Promise<void> => {
  await fetch(`${URL}/${id}`, { method: 'DELETE' })
}
