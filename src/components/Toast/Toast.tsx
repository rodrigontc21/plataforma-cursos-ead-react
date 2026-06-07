import { createContext, useContext, useState, ReactNode } from 'react'

type ToastTipo = 'sucesso' | 'erro' | 'aviso' | 'info'

interface ToastItem {
  id: number
  mensagem: string
  tipo: ToastTipo
}

interface ToastContextType {
  mostrarToast: (mensagem: string, tipo?: ToastTipo) => void
}

const ToastContext = createContext<ToastContextType | null>(null)

const cores: Record<ToastTipo, string> = {
  sucesso: 'var(--green)',
  erro:    'var(--red)',
  aviso:   'var(--yellow)',
  info:    'var(--blue)',
}

const icones: Record<ToastTipo, string> = {
  sucesso: 'bi-check-circle-fill',
  erro:    'bi-x-circle-fill',
  aviso:   'bi-exclamation-triangle-fill',
  info:    'bi-info-circle-fill',
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const mostrarToast = (mensagem: string, tipo: ToastTipo = 'sucesso') => {
    const id = Date.now()
    setToasts(prev => [...prev, { id, mensagem, tipo }])
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id))
    }, 4500)
  }

  return (
    <ToastContext.Provider value={{ mostrarToast }}>
      {children}

      <div style={{
        position: 'fixed',
        bottom: '1.5rem',
        right: '1.5rem',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
      }}>
        {toasts.map(toast => (
          <div
            key={toast.id}
            className="toast-item"
            style={{
              background: 'var(--surface)',
              border: `1px solid ${cores[toast.tipo]}`,
              borderRadius: 'var(--radius-md)',
              padding: '0.75rem 1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.625rem',
              color: cores[toast.tipo],
              fontSize: '0.8125rem',
              fontWeight: 500,
              minWidth: '260px',
              boxShadow: '0 4px 24px rgba(0,0,0,0.4)',
            }}
          >
            <i className={`bi ${icones[toast.tipo]}`} />
            {toast.mensagem}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast deve ser usado dentro de ToastProvider')
  return ctx
}

export default ToastProvider
