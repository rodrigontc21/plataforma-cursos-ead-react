import { useEffect, useState } from 'react'
import { z } from 'zod'
import { v4 as uuidv4 } from 'uuid'
import { Categoria } from '../../models/Categoria'
import { Curso } from '../../models/Curso'
import { Usuario } from '../../models/Usuario'
import { Avaliacao } from '../../models/Avaliacao'
import { Matricula } from '../../models/Matricula'
import { getCategorias, createCategoria, updateCategoria, deleteCategoria } from '../../services/categoriaService'
import { getCursos, createCurso, updateCurso, deleteCurso } from '../../services/cursoService'
import { getUsuarios } from '../../services/usuarioService'
import { getAvaliacoes, createAvaliacao, updateAvaliacao, deleteAvaliacao } from '../../services/avaliacaoService'
import { getMatriculas, deleteMatricula } from '../../services/matriculaService'
import { getModulos, deleteModulo } from '../../services/moduloService'
import { getAulas, deleteAula } from '../../services/aulaService'
import { getProgressos, deleteProgresso } from '../../services/progressoAulaService'
import { getCertificados, deleteCertificado } from '../../services/certificadoService'
import { getTrilhaCursos, deleteTrilhaCurso } from '../../services/trilhaCursoService'
import { useToast } from '../../components/Toast/Toast'
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog'

// SCHEMAS ZOD
const categoriaSchema = z.object({
  nome:      z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
  descricao: z.string().min(5, 'Descrição deve ter pelo menos 5 caracteres'),
})

const cursoSchema = z.object({
  titulo:       z.string().min(3, 'Título deve ter pelo menos 3 caracteres'),
  descricao:    z.string().min(5, 'Descrição deve ter pelo menos 5 caracteres'),
  idCategoria:  z.string().min(1, 'Selecione uma categoria'),
  idInstrutor:  z.string().min(1, 'Selecione um instrutor'),
  cargaHoraria: z.coerce.number().min(1, 'Carga horária deve ser maior que 0'),
  nivel:        z.enum(['Iniciante', 'Intermediário', 'Avançado']),
  totalAulas:   z.coerce.number().min(0, 'Não pode ser negativo'),
})

const avaliacaoSchema = z.object({
  idUsuario:  z.string().min(1, 'Selecione um usuário'),
  idCurso:    z.string().min(1, 'Selecione um curso'),
  nota:       z.coerce.number().int().min(1).max(5) as z.ZodType<1 | 2 | 3 | 4 | 5>,
  comentario: z.string().nullable(),
})

type CategoriaForm = z.infer<typeof categoriaSchema>
type CursoForm     = z.infer<typeof cursoSchema>
type AvaliacaoForm = z.infer<typeof avaliacaoSchema>
type FormErrors<T> = Partial<Record<keyof T, string>>

const catInicial:  CategoriaForm = { nome: '', descricao: '' }
const cursoInicial: CursoForm    = {
  titulo: '', descricao: '', idCategoria: '',
  idInstrutor: '', cargaHoraria: 0, nivel: 'Iniciante', totalAulas: 0,
}
const avalInicial: AvaliacaoForm = { idUsuario: '', idCurso: '', nota: 5, comentario: null }

// PÁGINA
function AcademicoPage() {
  const { mostrarToast } = useToast()

  /* dados */
  const [categorias,  setCategorias]  = useState<Categoria[]>([])
  const [cursos,      setCursos]      = useState<Curso[]>([])
  const [instrutores, setInstrutores] = useState<Usuario[]>([])
  const [usuarios,    setUsuarios]    = useState<Usuario[]>([])
  const [avaliacoes,  setAvaliacoes]  = useState<Avaliacao[]>([])
  const [matriculas,  setMatriculas]  = useState<Matricula[]>([])

  /* filtro cursos */
  const [filtroCat, setFiltroCat] = useState('')

  /* modais */
  const [modalCatAberto,  setModalCatAberto]  = useState(false)
  const [modalCursoAberto, setModalCursoAberto] = useState(false)
  const [modalAvalAberto,  setModalAvalAberto]  = useState(false)

  /* form categoria */
  const [catForm,   setCatForm]   = useState<CategoriaForm>(catInicial)
  const [catErros,  setCatErros]  = useState<FormErrors<CategoriaForm>>({})
  const [catEditId, setCatEditId] = useState<string | null>(null)

  /* form curso */
  const [cursoForm,   setCursoForm]   = useState<CursoForm>(cursoInicial)
  const [cursoErros,  setCursoErros]  = useState<FormErrors<CursoForm>>({})
  const [cursoEditId, setCursoEditId] = useState<string | null>(null)

  /* form avaliação */
  const [avalForm,   setAvalForm]   = useState<AvaliacaoForm>(avalInicial)
  const [avalErros,  setAvalErros]  = useState<FormErrors<AvaliacaoForm>>({})
  const [avalEditId, setAvalEditId] = useState<string | null>(null)

  /* confirm */
  const [confirmAberto, setConfirmAberto] = useState(false)
  const [confirmMsg,    setConfirmMsg]    = useState('')
  const [onConfirmar,   setOnConfirmar]   = useState<() => void>(() => {})

  const carregar = async () => {
    const [cats, curs, usrs, avals, mats] = await Promise.all([
      getCategorias(), getCursos(), getUsuarios(), getAvaliacoes(), getMatriculas(),
    ])
    setCategorias(cats)
    setCursos(curs)
    setInstrutores(usrs.filter(u => u.perfil === 'instrutor'))
    setUsuarios(usrs)
    setAvaliacoes(avals)
    setMatriculas(mats)
  }

  useEffect(() => { carregar() }, [])

  const abrirConfirm = (msg: string, fn: () => void) => {
    setConfirmMsg(msg)
    setOnConfirmar(() => fn)
    setConfirmAberto(true)
  }

  // CATEGORIAS
  const abrirModalCat = (cat?: Categoria) => {
    if (cat) {
      setCatEditId(cat.id)
      setCatForm({ nome: cat.nome, descricao: cat.descricao })
    } else {
      setCatEditId(null)
      setCatForm(catInicial)
    }
    setCatErros({})
    setModalCatAberto(true)
  }

  const handleCatChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setCatForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
    setCatErros(prev => ({ ...prev, [e.target.name]: undefined }))
  }

  const handleCatSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const result = categoriaSchema.safeParse(catForm)
    if (!result.success) {
      const errs: FormErrors<CategoriaForm> = {}
      result.error.issues.forEach(err => {
        const f = err.path[0] as keyof CategoriaForm
        if (!errs[f]) errs[f] = err.message
      })
      setCatErros(errs)
      return
    }
    if (catEditId) {
      await updateCategoria(catEditId, catForm)
      mostrarToast('Categoria atualizada!', 'sucesso')
    } else {
      await createCategoria({ id: uuidv4(), ...catForm })
      mostrarToast('Categoria cadastrada!', 'sucesso')
    }
    setModalCatAberto(false)
    carregar()
  }

  const handleCatDeletar = (id: string) =>
    abrirConfirm('Excluir esta categoria? Cursos vinculados ficarão sem categoria.', async () => {
      await deleteCategoria(id)
      mostrarToast('Categoria removida.', 'aviso')
      setConfirmAberto(false)
      carregar()
    })

  // CURSOS
  const abrirModalCurso = (curso?: Curso) => {
    if (curso) {
      setCursoEditId(curso.id)
      setCursoForm({
        titulo:       curso.titulo,
        descricao:    curso.descricao,
        idCategoria:  curso.idCategoria,
        idInstrutor:  curso.idInstrutor,
        cargaHoraria: curso.cargaHoraria,
        nivel:        curso.nivel,
        totalAulas:   curso.totalAulas,
      })
    } else {
      setCursoEditId(null)
      setCursoForm(cursoInicial)
    }
    setCursoErros({})
    setModalCursoAberto(true)
  }

  const handleCursoChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setCursoForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
    setCursoErros(prev => ({ ...prev, [e.target.name]: undefined }))
  }

  const handleCursoSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const result = cursoSchema.safeParse(cursoForm)
    if (!result.success) {
      const errs: FormErrors<CursoForm> = {}
      result.error.issues.forEach(err => {
        const f = err.path[0] as keyof CursoForm
        if (!errs[f]) errs[f] = err.message
      })
      setCursoErros(errs)
      return
    }
    if (cursoEditId) {
      await updateCurso(cursoEditId, cursoForm)
      mostrarToast('Curso atualizado!', 'sucesso')
    } else {
      await createCurso({ id: uuidv4(), ...cursoForm, dataCriacao: new Date().toISOString() })
      mostrarToast('Curso cadastrado!', 'sucesso')
    }
    setModalCursoAberto(false)
    carregar()
  }

  const handleCursoDeletar = (id: string) =>
    abrirConfirm('Excluir este curso? Módulos, aulas, matrículas, certificados e avaliações vinculados serão removidos.', async () => {
      const [mods, todasAulas, progs, mats, certs, avals, tcs] = await Promise.all([
        getModulos(), getAulas(), getProgressos(), getMatriculas(),
        getCertificados(), getAvaliacoes(), getTrilhaCursos(),
      ])
      const modsDoCurso  = mods.filter(m => m.idCurso === id)
      const aulasDoCurso = todasAulas.filter(a => modsDoCurso.some(m => m.id === a.idModulo))
      await Promise.all(aulasDoCurso.flatMap(a =>
        progs.filter(p => p.idAula === a.id).map(p => deleteProgresso(p.id))
      ))
      await Promise.all(aulasDoCurso.map(a => deleteAula(a.id)))
      await Promise.all([
        ...modsDoCurso.map(m => deleteModulo(m.id)),
        ...mats.filter(m => m.idCurso === id).map(m => deleteMatricula(m.id)),
        ...certs.filter(c => c.idCurso === id).map(c => deleteCertificado(c.id)),
        ...avals.filter(a => a.idCurso === id).map(a => deleteAvaliacao(a.id)),
        ...tcs.filter(tc => tc.idCurso === id).map(tc => deleteTrilhaCurso(tc.id)),
      ])
      await deleteCurso(id)
      mostrarToast('Curso removido.', 'aviso')
      setConfirmAberto(false)
      carregar()
    })

  // AVALIAÇÕES
  const abrirModalAval = (av?: Avaliacao) => {
    if (av) {
      setAvalEditId(av.id)
      setAvalForm({ idUsuario: av.idUsuario, idCurso: av.idCurso, nota: av.nota, comentario: av.comentario })
    } else {
      setAvalEditId(null)
      setAvalForm(avalInicial)
    }
    setAvalErros({})
    setModalAvalAberto(true)
  }

  const handleAvalChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    if (name === 'idUsuario') {
      setAvalForm(prev => ({ ...prev, idUsuario: value, idCurso: '' }))
      setAvalErros(prev => ({ ...prev, idUsuario: undefined, idCurso: undefined }))
      return
    }
    setAvalForm(prev => ({ ...prev, [name]: value === '' ? null : value }))
    setAvalErros(prev => ({ ...prev, [name]: undefined }))
  }

  const handleAvalSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const result = avaliacaoSchema.safeParse(avalForm)
    if (!result.success) {
      const errs: FormErrors<AvaliacaoForm> = {}
      result.error.issues.forEach(err => {
        const f = err.path[0] as keyof AvaliacaoForm
        if (!errs[f]) errs[f] = err.message
      })
      setAvalErros(errs)
      return
    }
    if (avalEditId) {
      await updateAvaliacao(avalEditId, avalForm)
      mostrarToast('Avaliação atualizada!', 'sucesso')
    } else {
      const jaAvaliou = avaliacoes.some(
        a => a.idUsuario === avalForm.idUsuario && a.idCurso === avalForm.idCurso
      )
      if (jaAvaliou) {
        setAvalErros({ idCurso: 'Este usuário já avaliou este curso' })
        return
      }
      await createAvaliacao({ id: uuidv4(), ...avalForm, dataAvaliacao: new Date().toISOString() })
      mostrarToast('Avaliação registrada!', 'sucesso')
    }
    setModalAvalAberto(false)
    carregar()
  }

  const handleAvalDeletar = (id: string) =>
    abrirConfirm('Remover esta avaliação?', async () => {
      await deleteAvaliacao(id)
      mostrarToast('Avaliação removida.', 'aviso')
      setConfirmAberto(false)
      carregar()
    })

  /* helpers */
  const nomeCategoria = (id: string) => categorias.find(c => c.id === id)?.nome  ?? '—'
  const nomeInstrutor = (id: string) => instrutores.find(i => i.id === id)?.nome ?? '—'
  const nomeUsuario   = (id: string) => usuarios.find(u => u.id === id)?.nome    ?? '—'
  const nomeCurso     = (id: string) => cursos.find(c => c.id === id)?.titulo    ?? '—'

  const nivelBadgeClass = (nivel: string) => {
    if (nivel === 'Iniciante')     return 'bg-success'
    if (nivel === 'Intermediário') return 'bg-warning'
    return 'bg-danger'
  }

  const renderEstrelas = (nota: number) =>
    Array.from({ length: 5 }, (_, i) => (
      <i
        key={i}
        className={i < nota ? 'bi bi-star-fill' : 'bi bi-star'}
        style={{ color: i < nota ? 'var(--indigo)' : 'var(--text-3)', fontSize: '0.75rem' }}
      />
    ))

  const cursosFiltrados = cursos.filter(c => !filtroCat || c.idCategoria === filtroCat)

  // RENDER
  return (
    <>
      {/* ── Header ── */}
      <header className="page-header">
        <h1 className="page-title">Módulo Acadêmico</h1>
        <p className="page-subtitle">Gerencie categorias de ensino e cursos disponíveis.</p>
      </header>

      {/* ── Tabela Categorias ── */}
      <div className="table-card mb-4">
        <div className="p-3 border-bottom d-flex align-items-center justify-content-between">
          <div className="d-flex align-items-center gap-2">
            <i className="bi bi-tag text-muted" />
            <span className="fw-semibold text-sm">Categorias</span>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => abrirModalCat()}>
            <i className="bi bi-plus-lg me-1" />Nova Categoria
          </button>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th className="ps-4">ID</th>
                <th>Nome</th>
                <th>Descrição</th>
                <th className="text-center pe-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {categorias.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center py-4 text-muted">Nenhuma categoria cadastrada.</td>
                </tr>
              ) : categorias.map((cat, i) => (
                <tr key={cat.id}>
                  <td className="ps-4 text-muted small">#{i + 1}</td>
                  <td className="fw-bold">{cat.nome}</td>
                  <td className="text-muted small">{cat.descricao || '—'}</td>
                  <td className="text-center pe-4">
                    <button
                      className="btn btn-sm btn-outline-warning border-0 me-1"
                      title="Editar"
                      onClick={() => abrirModalCat(cat)}
                    >
                      <i className="bi bi-pencil" />
                    </button>
                    <button
                      className="btn btn-sm btn-outline-danger border-0"
                      title="Excluir"
                      onClick={() => handleCatDeletar(cat.id)}
                    >
                      <i className="bi bi-trash3" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Tabela Cursos ── */}
      <div className="table-card mb-4">
        <div className="p-3 border-bottom d-flex align-items-center justify-content-between">
          <div className="d-flex align-items-center gap-2">
            <i className="bi bi-book text-muted" />
            <span className="fw-semibold text-sm">Cursos</span>
            <select
              className="form-select form-select-sm ms-2"
              style={{ width: 'auto', minWidth: 160 }}
              value={filtroCat}
              onChange={e => setFiltroCat(e.target.value)}
            >
              <option value="">Todas as categorias</option>
              {categorias.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => abrirModalCurso()}>
            <i className="bi bi-plus-circle-fill me-1" />Novo Curso
          </button>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th className="ps-4">ID</th>
                <th>Título</th>
                <th>Categoria</th>
                <th>Instrutor</th>
                <th>Nível</th>
                <th className="text-center">Aulas</th>
                <th className="text-center">Horas</th>
                <th>Publicação</th>
                <th className="text-center pe-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {cursosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-4 text-muted">Nenhum curso cadastrado.</td>
                </tr>
              ) : cursosFiltrados.map((curso, i) => (
                <tr key={curso.id}>
                  <td className="ps-4 text-muted small">#{i + 1}</td>
                  <td className="fw-bold">{curso.titulo}</td>
                  <td>
                    <span className="badge bg-light text-primary border">
                      {nomeCategoria(curso.idCategoria)}
                    </span>
                  </td>
                  <td className="small">{nomeInstrutor(curso.idInstrutor)}</td>
                  <td>
                    <span className={`badge ${nivelBadgeClass(curso.nivel)}`}>{curso.nivel}</span>
                  </td>
                  <td className="text-center text-muted small">{curso.totalAulas}</td>
                  <td className="text-center text-muted small">{curso.cargaHoraria}h</td>
                  <td className="text-muted small">
                    {new Date(curso.dataCriacao).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="text-center pe-4">
                    <button
                      className="btn btn-sm btn-outline-warning border-0 me-1"
                      title="Editar"
                      onClick={() => abrirModalCurso(curso)}
                    >
                      <i className="bi bi-pencil" />
                    </button>
                    <button
                      className="btn btn-sm btn-outline-danger border-0"
                      title="Excluir"
                      onClick={() => handleCursoDeletar(curso.id)}
                    >
                      <i className="bi bi-trash3" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Tabela Avaliações ── */}
      <div className="table-card">
        <div className="p-3 border-bottom d-flex align-items-center justify-content-between">
          <div className="d-flex align-items-center gap-2">
            <i className="bi bi-star text-muted" />
            <span className="fw-semibold text-sm">Avaliações</span>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => abrirModalAval()}>
            <i className="bi bi-plus-lg me-1" />Nova Avaliação
          </button>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th className="ps-4">ID</th>
                <th>Usuário</th>
                <th>Curso</th>
                <th>Nota</th>
                <th>Comentário</th>
                <th>Data</th>
                <th className="text-center pe-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {avaliacoes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-4 text-muted">Nenhuma avaliação registrada.</td>
                </tr>
              ) : avaliacoes.map((av, i) => (
                <tr key={av.id}>
                  <td className="ps-4 text-muted small">#{i + 1}</td>
                  <td className="fw-bold">{nomeUsuario(av.idUsuario)}</td>
                  <td className="text-muted small">{nomeCurso(av.idCurso)}</td>
                  <td>
                    <div className="d-flex gap-1">{renderEstrelas(av.nota)}</div>
                  </td>
                  <td className="text-muted small" style={{ maxWidth: 200 }}>
                    {av.comentario ?? '—'}
                  </td>
                  <td className="text-muted small">
                    {new Date(av.dataAvaliacao).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="text-center pe-4">
                    <button
                      className="btn btn-sm btn-outline-warning border-0 me-1"
                      title="Editar"
                      onClick={() => abrirModalAval(av)}
                    >
                      <i className="bi bi-pencil" />
                    </button>
                    <button
                      className="btn btn-sm btn-outline-danger border-0"
                      title="Excluir"
                      onClick={() => handleAvalDeletar(av.id)}
                    >
                      <i className="bi bi-trash3" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {modalCatAberto && (
        <div
          className="modal show"
          style={{ display: 'block', background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
          onClick={() => setModalCatAberto(false)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={e => e.stopPropagation()}>
            <div className="modal-content border-0 shadow-lg">
              <div className="modal-header bg-dark text-white border-0">
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-tag-fill me-2 text-info" />
                  {catEditId ? 'Editar Categoria' : 'Nova Categoria'}
                </h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setModalCatAberto(false)} />
              </div>
              <form onSubmit={handleCatSubmit}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">NOME DA CATEGORIA</label>
                    <input
                      type="text"
                      name="nome"
                      className="form-control"
                      placeholder="Ex: Programação"
                      value={catForm.nome}
                      onChange={handleCatChange}
                    />
                    {catErros.nome && <div className="form-text text-danger">{catErros.nome}</div>}
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">DESCRIÇÃO</label>
                    <textarea
                      name="descricao"
                      className="form-control"
                      rows={2}
                      placeholder="Breve descrição..."
                      value={catForm.descricao}
                      onChange={handleCatChange}
                    />
                    {catErros.descricao && <div className="form-text text-danger">{catErros.descricao}</div>}
                  </div>
                </div>
                <div className="modal-footer border-0 p-4 pt-0">
                  <button type="submit" className="btn btn-primary w-100 fw-bold py-3">
                    {catEditId ? 'SALVAR ALTERAÇÕES' : 'CADASTRAR CATEGORIA'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      {modalCursoAberto && (
        <div
          className="modal show"
          style={{ display: 'block', background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
          onClick={() => setModalCursoAberto(false)}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered" onClick={e => e.stopPropagation()}>
            <div className="modal-content border-0 shadow-lg">
              <div className="modal-header bg-dark text-white border-0">
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-mortarboard me-2 text-success" />
                  {cursoEditId ? 'Editar Curso' : 'Novo Curso'}
                </h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setModalCursoAberto(false)} />
              </div>
              <form onSubmit={handleCursoSubmit}>
                <div className="modal-body p-4">
                  <div className="row">
                    <div className="col-md-8 mb-3">
                      <label className="form-label small fw-bold text-muted">TÍTULO DO CURSO</label>
                      <input
                        type="text"
                        name="titulo"
                        className="form-control"
                        placeholder="Ex: JavaScript Avançado"
                        value={cursoForm.titulo}
                        onChange={handleCursoChange}
                      />
                      {cursoErros.titulo && <div className="form-text text-danger">{cursoErros.titulo}</div>}
                    </div>
                    <div className="col-md-4 mb-3">
                      <label className="form-label small fw-bold text-muted">NÍVEL</label>
                      <select name="nivel" className="form-select" value={cursoForm.nivel} onChange={handleCursoChange}>
                        <option value="Iniciante">Iniciante</option>
                        <option value="Intermediário">Intermediário</option>
                        <option value="Avançado">Avançado</option>
                      </select>
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">DESCRIÇÃO</label>
                    <textarea
                      name="descricao"
                      className="form-control"
                      rows={2}
                      placeholder="Do que se trata o curso..."
                      value={cursoForm.descricao}
                      onChange={handleCursoChange}
                    />
                    {cursoErros.descricao && <div className="form-text text-danger">{cursoErros.descricao}</div>}
                  </div>
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label small fw-bold text-muted">INSTRUTOR</label>
                      <select name="idInstrutor" className="form-select" value={cursoForm.idInstrutor} onChange={handleCursoChange}>
                        <option value="">
                          {instrutores.length === 0 ? 'Nenhum instrutor cadastrado' : 'Selecione um instrutor'}
                        </option>
                        {instrutores.map(u => <option key={u.id} value={u.id}>{u.nome}</option>)}
                      </select>
                      {cursoErros.idInstrutor && <div className="form-text text-danger">{cursoErros.idInstrutor}</div>}
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label small fw-bold text-muted">CATEGORIA</label>
                      <select name="idCategoria" className="form-select" value={cursoForm.idCategoria} onChange={handleCursoChange}>
                        <option value="">
                          {categorias.length === 0 ? 'Nenhuma categoria cadastrada' : 'Selecione uma categoria'}
                        </option>
                        {categorias.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
                      </select>
                      {cursoErros.idCategoria && <div className="form-text text-danger">{cursoErros.idCategoria}</div>}
                    </div>
                  </div>
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label small fw-bold text-muted">TOTAL DE AULAS</label>
                      <input
                        type="number"
                        name="totalAulas"
                        className="form-control"
                        min={0}
                        value={cursoForm.totalAulas}
                        onChange={handleCursoChange}
                      />
                      {cursoErros.totalAulas && <div className="form-text text-danger">{cursoErros.totalAulas}</div>}
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label small fw-bold text-muted">TOTAL DE HORAS</label>
                      <input
                        type="number"
                        name="cargaHoraria"
                        className="form-control"
                        min={0}
                        step={0.5}
                        value={cursoForm.cargaHoraria}
                        onChange={handleCursoChange}
                      />
                      {cursoErros.cargaHoraria && <div className="form-text text-danger">{cursoErros.cargaHoraria}</div>}
                    </div>
                  </div>
                </div>
                <div className="modal-footer border-0 p-4 pt-0">
                  <button type="submit" className="btn btn-primary w-100 fw-bold py-3">
                    {cursoEditId ? 'SALVAR ALTERAÇÕES' : 'CADASTRAR CURSO'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      {modalAvalAberto && (
        <div
          className="modal show"
          style={{ display: 'block', background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
          onClick={() => setModalAvalAberto(false)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={e => e.stopPropagation()}>
            <div className="modal-content border-0 shadow-lg">
              <div className="modal-header bg-dark text-white border-0">
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-star-fill me-2 text-warning" />
                  {avalEditId ? 'Editar Avaliação' : 'Nova Avaliação'}
                </h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setModalAvalAberto(false)} />
              </div>
              <form onSubmit={handleAvalSubmit}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">USUÁRIO</label>
                    <select name="idUsuario" className="form-select" value={avalForm.idUsuario} onChange={handleAvalChange}>
                      <option value="">Selecione um aluno</option>
                      {usuarios.filter(u => u.perfil === 'aluno').map(u => <option key={u.id} value={u.id}>{u.nome}</option>)}
                    </select>
                    {avalErros.idUsuario && <div className="form-text text-danger">{avalErros.idUsuario}</div>}
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">CURSO</label>
                    <select name="idCurso" className="form-select" value={avalForm.idCurso} onChange={handleAvalChange} disabled={!avalForm.idUsuario}>
                      <option value="">{avalForm.idUsuario ? 'Selecione um curso' : 'Selecione primeiro um aluno'}</option>
                      {cursos
                        .filter(c => matriculas.some(m => m.idUsuario === avalForm.idUsuario && m.idCurso === c.id))
                        .map(c => <option key={c.id} value={c.id}>{c.titulo}</option>)
                      }
                    </select>
                    {avalErros.idCurso && <div className="form-text text-danger">{avalErros.idCurso}</div>}
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">NOTA</label>
                    <select name="nota" className="form-select" value={avalForm.nota} onChange={handleAvalChange}>
                      <option value={1}>1 — Ruim</option>
                      <option value={2}>2 — Regular</option>
                      <option value={3}>3 — Bom</option>
                      <option value={4}>4 — Ótimo</option>
                      <option value={5}>5 — Excelente</option>
                    </select>
                  </div>
                  <div className="mb-1">
                    <label className="form-label small fw-bold text-muted">COMENTÁRIO (OPCIONAL)</label>
                    <textarea
                      name="comentario"
                      className="form-control"
                      rows={2}
                      placeholder="Compartilhe sua opinião sobre o curso..."
                      value={avalForm.comentario ?? ''}
                      onChange={handleAvalChange}
                    />
                  </div>
                </div>
                <div className="modal-footer border-0 p-4 pt-0">
                  <button type="submit" className="btn btn-primary w-100 fw-bold py-3">
                    {avalEditId ? 'SALVAR ALTERAÇÕES' : 'REGISTRAR AVALIAÇÃO'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        aberto={confirmAberto}
        mensagem={confirmMsg}
        onConfirmar={onConfirmar}
        onCancelar={() => setConfirmAberto(false)}
      />
    </>
  )
}

export default AcademicoPage
