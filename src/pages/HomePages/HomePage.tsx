import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Users, BookOpen, PlaySquare, Map,
  Award, DollarSign, ArrowUpRight, Tag, ClipboardList
} from 'lucide-react'
import { getUsuarios } from '../../services/usuarioService'
import { getCategorias } from '../../services/categoriaService'
import { getCursos } from '../../services/cursoService'
import { getMatriculas } from '../../services/matriculaService'
import { getCertificados } from '../../services/certificadoService'

interface KpiData {
  usuarios: number
  categorias: number
  cursos: number
  matriculas: number
  certificados: number
}

const menuCards = [
  {
    to: '/usuarios',
    title: 'Usuários',
    desc: 'Gerencie alunos e instrutores da plataforma',
    icon: Users,
  },
  {
    to: '/academico',
    title: 'Acadêmico',
    desc: 'Categorias e cursos disponíveis',
    icon: BookOpen,
  },
  {
    to: '/conteudo',
    title: 'Conteúdo',
    desc: 'Módulos e aulas de cada curso',
    icon: PlaySquare,
  },
  {
    to: '/trilhas',
    title: 'Trilhas',
    desc: 'Trilhas de aprendizado personalizadas',
    icon: Map,
  },
  {
    to: '/certificados',
    title: 'Certificados',
    desc: 'Certificados emitidos e verificação',
    icon: Award,
  },
  {
    to: '/financeiro',
    title: 'Financeiro',
    desc: 'Planos, assinaturas e pagamentos',
    icon: DollarSign,
  },
]

function HomePage() {
  const navigate = useNavigate()
  const [kpi, setKpi] = useState<KpiData>({
    usuarios: 0,
    categorias: 0,
    cursos: 0,
    matriculas: 0,
    certificados: 0,
  })

  useEffect(() => {
    Promise.all([
      getUsuarios(),
      getCategorias(),
      getCursos(),
      getMatriculas(),
      getCertificados(),
    ]).then(([usuarios, categorias, cursos, matriculas, certificados]) => {
      setKpi({
        usuarios: usuarios.length,
        categorias: categorias.length,
        cursos: cursos.length,
        matriculas: matriculas.length,
        certificados: certificados.length,
      })
    })
  }, [])

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Visão geral da plataforma</p>
      </div>

      {/* KPIs */}
      <p className="section-label">Resumo geral</p>
      <div className="bento-grid kpi-grid">
        <KpiCard label="Usuários"     value={kpi.usuarios}     icon={Users}         accent="#6366f1" />
        <KpiCard label="Categorias"   value={kpi.categorias}   icon={Tag}           accent="#0891b2" />
        <KpiCard label="Cursos"       value={kpi.cursos}       icon={BookOpen}      accent="#16a34a" />
        <KpiCard label="Matrículas"   value={kpi.matriculas}   icon={ClipboardList} accent="#d97706" />
        <KpiCard label="Certificados" value={kpi.certificados} icon={Award}         accent="#9333ea" />
      </div>

      {/* Módulos */}
      <p className="section-label">Módulos</p>
      <div className="bento-grid menu-grid">
        {menuCards.map(({ to, title, desc, icon: Icon }) => (
          <div
            key={to}
            className="bento-card menu-card"
            onClick={() => navigate(to)}
          >
            <div className="menu-icon-wrap">
              <Icon />
            </div>
            <p className="menu-title">{title}</p>
            <p className="menu-desc">{desc}</p>
            <span className="menu-arrow">
              <ArrowUpRight />
            </span>
          </div>
        ))}
      </div>
    </>
  )
}

/* ── KPI Card ── */
interface KpiCardProps {
  label: string
  value: number
  icon: React.ComponentType<{ size?: number; color?: string }>
  accent: string
}

function KpiCard({ label, value, icon: Icon, accent }: KpiCardProps) {
  return (
    <div className="bento-card kpi-card" style={{ borderTop: `3px solid ${accent}` }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span className="kpi-label" style={{ color: 'var(--text-3)', marginBottom: 0 }}>{label}</span>
        <div style={{
          width: 32, height: 32, borderRadius: 8, flexShrink: 0,
          background: `${accent}18`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Icon size={15} color={accent} />
        </div>
      </div>
      <div className="kpi-value" style={{ marginTop: '0.625rem' }}>{value}</div>
    </div>
  )
}

export default HomePage
