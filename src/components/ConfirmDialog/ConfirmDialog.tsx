interface ConfirmDialogProps {
  aberto: boolean
  mensagem: string
  onConfirmar: () => void
  onCancelar: () => void
}

function ConfirmDialog({ aberto, mensagem, onConfirmar, onCancelar }: ConfirmDialogProps) {
  if (!aberto) return null

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.6)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9998,
    }}>
      <div style={{
        background: 'var(--surface)',
        border: '1px solid var(--border-strong)',
        borderRadius: 'var(--radius-lg)',
        padding: '1.75rem',
        maxWidth: '400px',
        width: '90%',
        boxShadow: '0 8px 40px rgba(0,0,0,0.5)',
      }}>
        <p style={{
          color: 'var(--text-1)',
          marginBottom: '1.5rem',
          lineHeight: 1.6,
          fontSize: '0.9375rem',
        }}>
          {mensagem}
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
          <button className="btn btn-ghost" onClick={onCancelar}>
            Cancelar
          </button>
          <button className="btn btn-danger" onClick={onConfirmar}>
            Confirmar
          </button>
        </div>
      </div>
    </div>
  )
}

export default ConfirmDialog
