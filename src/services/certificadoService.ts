import { Certificado } from '../models/Certificado'
import { API_URL } from './api'

const URL = `${API_URL}/certificados`

export const getCertificados = async (): Promise<Certificado[]> => {
  const res = await fetch(URL)
  return res.json()
}

export const getCertificadoById = async (id: string): Promise<Certificado> => {
  const res = await fetch(`${URL}/${id}`)
  return res.json()
}

export const createCertificado = async (data: Omit<Certificado, 'id'> & { id?: string }): Promise<Certificado> => {
  const res = await fetch(URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export const updateCertificado = async (id: string, data: Partial<Certificado>): Promise<Certificado> => {
  const res = await fetch(`${URL}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export const deleteCertificado = async (id: string): Promise<void> => {
  await fetch(`${URL}/${id}`, { method: 'DELETE' })
}
