import { InputHTMLAttributes } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

function Input({ label, error, id, className = '', ...props }: InputProps) {
  return (
    <div className="form-group">
      {label && (
        <label className="form-label" htmlFor={id}>
          {label}
        </label>
      )}
      <input
        id={id}
        className={`form-control ${error ? 'is-invalid' : ''} ${className}`.trim()}
        {...props}
      />
      {error && <div className="form-text text-danger">{error}</div>}
    </div>
  )
}

export default Input
