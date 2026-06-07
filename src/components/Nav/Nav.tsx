import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Users, BookOpen,
  PlaySquare, Map, Award, DollarSign, GraduationCap
} from 'lucide-react'

const links = [
  { to: '/',             label: 'Dashboard',    icon: LayoutDashboard },
  { to: '/usuarios',     label: 'Usuários',     icon: Users           },
  { to: '/academico',    label: 'Acadêmico',    icon: BookOpen        },
  { to: '/conteudo',     label: 'Conteúdo',     icon: PlaySquare      },
  { to: '/trilhas',      label: 'Trilhas',      icon: Map             },
  { to: '/certificados', label: 'Certificados', icon: Award           },
  { to: '/financeiro',   label: 'Financeiro',   icon: DollarSign      },
]

function Nav() {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <GraduationCap />
        <span className="sidebar-brand-text">Plataforma EAD</span>
      </div>

      <nav className="sidebar-nav">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <Icon />
            <span className="sidebar-link-label">{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <p className="sidebar-footer-text">Rodrigo Vieira</p>
        <p className="sidebar-footer-text">v2.0.0 — React</p>
      </div>
    </aside>
  )
}

export default Nav
