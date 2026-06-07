import { ReactNode } from 'react'
import Nav from '../Nav/Nav'

interface LayoutProps {
  children: ReactNode
}

function Layout({ children }: LayoutProps) {
  return (
    <div className="app-shell">
      <Nav />
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}

export default Layout
