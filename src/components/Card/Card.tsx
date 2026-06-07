import { ReactNode } from 'react'

interface CardProps {
  children: ReactNode
  className?: string
}

function Card({ children, className = '' }: CardProps) {
  return (
    <div className={`bento-card ${className}`.trim()}>
      {children}
    </div>
  )
}

export default Card
