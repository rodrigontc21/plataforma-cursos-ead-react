import { useEffect, useState } from 'react'
import { z } from 'zod'
import { v4 as uuidv4 } from 'uuid'
import { Trilha } from '../../models/Trilha'
import { TrilhaCurso } from '../../models/TrilhaCurso'
import { Curso } from '../../models/Curso'
import { Categoria } from '../../models/Categoria'
import { getTrilhas, createTrilha, updateTrilha, deleteTrilha } from '../../services/trilhaService'
import { getTrilhaCursos, createTrilhaCurso, deleteTrilhaCurso } from '../../services/trilhaCursoService'
import { getCursos } from '../../services/cursoService'
import { getCategorias } from '../../services/categoriaService'
import { useToast } from '../../components/Toast/Toast'
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog'

// SCHEMAS ZOD
const trilhaSchema = z.object({
  nome:        z.string().min(3, 'Nome deve ter pelo menos 3 caracteres'),
  descricao:   z.string().min(1, 'Informe uma descrição'),
  idCategoria: z.string().min(1, 'Selecione uma categoria'),
})

const trilhaCursoSchema = z.object({
  idCurso: z.string().min(1, 'Selecione um curso'),
  ordem:   z.coerce.number().min(1, 'Ordem deve ser maior que 0'),
})

type TrilhaForm      = z.infer<typeof trilhaSchema>
type TrilhaCursoForm = z.infer<typeof trilhaCursoSchema>
type FormErrors<T>   = Partial<Record<keyof T, string>>

const trilhaInicial: TrilhaForm = { nome: '', descricao: '', idCategoria: '' }
const tcInicial: TrilhaCursoForm = { idCurso: '', ordem: 1 }

const nivelBadge: Record<string, string> = {
  'Iniciante':     'bg-success',
  'Intermediário': 'bg-warning',
  'Avançado':      'bg-danger',
}

// PÁGINA
function TrilhaPage() {
  const { mostrarToast } = useToast()

  /* dados */
  const [trilhas,      setTrilhas]      = useState<Trilha[]>([])
  const [trilhaCursos, setTrilhaCursos] = useState<TrilhaCurso[]>([])
  const [cursos,       setCursos]       = useState<Curso[]>([])
  const [categorias,   setCategorias]   = useState<Categoria[]>([])

  /* painel de gerenciamento */
  const [painelTrilhaId, setPainelTrilhaId] = useState<string | null>(null)

  /* modal nova/editar trilha */
  const [modalTrilhaAberto, setModalTrilhaAberto] = useState(false)
  const [editTrilhaId,      setEditTrilhaId]      = useState<string | null>(null)
  const [trilhaForm,        setTrilhaForm]        = useState<TrilhaForm>(trilhaInicial)
  const [trilhaErros,       setTrilhaErros]       = useState<FormErrors<TrilhaForm>>({})

  /* modal adicionar curso */
  const [modalTcAberto, setModalTcAberto] = useState(false)
  const [tcForm,        setTcForm]        = useState<TrilhaCursoForm>(tcInicial)
  const [tcErros,       setTcErros]       = useState<FormErrors<TrilhaCursoForm>>({})

  /* confirm */
  const [confirmAberto, setConfirmAberto] = useState(false)
  const [confirmMsg,    setConfirmMsg]    = useState('')
  const [onConfirmar,   setOnConfirmar]   = useState<() => void>(() => {})

  const carregar = async () => {
    const [tril, tc, curs, cats] = await Promise.all([
      getTrilhas(), getTrilhaCursos(), getCursos(), getCategorias(),
    ])
    setTrilhas(tril)
    setTrilhaCursos(tc)
    setCursos(curs)
    setCategorias(cats)
  }

  useEffect(() => { carregar() }, [])

  const abrirConfirm = (msg: string, fn: () => void) => {
    setConfirmMsg(msg)
    setOnConfirmar(() => fn)
    setConfirmAberto(true)
  }

  /* helpers */
  const nomeCategoria = (id: string) => categorias.find(c => c.id === id)?.nome ?? null
  const nomeCurso     = (id: string) => cursos.find(c => c.id === id)?.titulo ?? null
  const cursosDaTrilha = (idTrilha: string) =>
    trilhaCursos.filter(tc => tc.idTrilha === idTrilha).sort((a, b) => a.ordem - b.ordem)

  // TRILHAS
  const abrirModalTrilha = (trilha?: Trilha) => {
    if (trilha) {
      setEditTrilhaId(trilha.id)
      setTrilhaForm({ nome: trilha.nome, descricao: trilha.descricao, idCategoria: trilha.idCategoria })
    } else {
      setEditTrilhaId(null)
      setTrilhaForm(trilhaInicial)
    }
    setTrilhaErros({})
    setModalTrilhaAberto(true)
  }

  const handleTrilhaChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setTrilhaForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
    setTrilhaErros(prev => ({ ...prev, [e.target.name]: undefined }))
  }

  const handleTrilhaSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const result = trilhaSchema.safeParse(trilhaForm)
    if (!result.success) {
      const errs: FormErrors<TrilhaForm> = {}
      result.error.issues.forEach(err => {
        const f = err.path[0] as keyof TrilhaForm
        if (!errs[f]) errs[f] = err.message
      })
      setTrilhaErros(errs)
      return
    }
    if (editTrilhaId) {
      await updateTrilha(editTrilhaId, trilhaForm)
      mostrarToast('Trilha atualizada!', 'sucesso')
    } else {
      await createTrilha({ id: uuidv4(), ...trilhaForm, dataCriacao: new Date().toISOString() })
      mostrarToast('Trilha cadastrada!', 'sucesso')
    }
    setModalTrilhaAberto(false)
    carregar()
  }

  const handleTrilhaDeletar = (id: string) =>
    abrirConfirm('Excluir esta trilha? Os vínculos com cursos também serão removidos.', async () => {
      const vinculados = trilhaCursos.filter(tc => tc.idTrilha === id)
      await Promise.all(vinculados.map(tc => deleteTrilhaCurso(tc.id)))
      await deleteTrilha(id)
      if (painelTrilhaId === id) setPainelTrilhaId(null)
      mostrarToast('Trilha removida.', 'aviso')
      setConfirmAberto(false)
      carregar()
    })

  // VÍNCULOS TRILHA-CURSO
  const abrirModalTc = () => {
    const proxOrdem = cursosDaTrilha(painelTrilhaId!).length + 1
    setTcForm({ idCurso: '', ordem: proxOrdem })
    setTcErros({})
    setModalTcAberto(true)
  }

  const handleTcChange = (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
    setTcForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
    setTcErros(prev => ({ ...prev, [e.target.name]: undefined }))
  }

  const handleTcSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const result = trilhaCursoSchema.safeParse(tcForm)
    if (!result.success) {
      const errs: FormErrors<TrilhaCursoForm> = {}
      result.error.issues.forEach(err => {
        const f = err.path[0] as keyof TrilhaCursoForm
        if (!errs[f]) errs[f] = err.message
      })
      setTcErros(errs)
      return
    }
    const jaVinculado = trilhaCursos.some(
      tc => tc.idTrilha === painelTrilhaId && tc.idCurso === tcForm.idCurso
    )
    if (jaVinculado) {
      setTcErros({ idCurso: 'Este curso já está nesta trilha' })
      return
    }
    await createTrilhaCurso({ id: uuidv4(), idTrilha: painelTrilhaId!, ...tcForm })
    mostrarToast('Curso adicionado à trilha!', 'sucesso')
    setModalTcAberto(false)
    carregar()
  }

  const handleTcDeletar = (id: string) =>
    abrirConfirm('Remover este curso da trilha?', async () => {
      await deleteTrilhaCurso(id)
      mostrarToast('Curso removido da trilha.', 'aviso')
      setConfirmAberto(false)
      carregar()
    })

  /* cursosDisponiveis = cursos ainda não vinculados à trilha selecionada */
  const cursosDisponiveis = cursos.filter(
    c => !trilhaCursos.some(tc => tc.idTrilha === painelTrilhaId && tc.idCurso === c.id)
  )

  const trilhaDoPanel = trilhas.find(t => t.id === painelTrilhaId) ?? null

  // RENDER
  return (
    <>
      {/* ── Header ── */}
      <header className="page-header">
        <div className="d-flex align-items-start justify-content-between gap-3 flex-wrap">
          <div>
            <h1 className="page-title">Trilhas de Aprendizado</h1>
            <p className="page-subtitle">Agrupe cursos em jornadas de conhecimento sequenciais.</p>
          </div>
          <button className="btn btn-primary" onClick={() => abrirModalTrilha()}>
            + Nova Trilha
          </button>
        </div>
      </header>

      {/* ── Painel de Gerenciamento ── */}
      {painelTrilhaId && trilhaDoPanel && (
        <div className="mgmt-panel">
          <div className="mgmt-panel-header">
            <h3 className="mgmt-panel-title">
              Cursos da trilha — <em>{trilhaDoPanel.nome}</em>
            </h3>
            <div className="d-flex align-items-center gap-2">
              <button className="btn btn-primary btn-sm" onClick={abrirModalTc}>
                + Adicionar Curso
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => setPainelTrilhaId(null)}>
                Fechar
              </button>
            </div>
          </div>
          <div className="mgmt-panel-body">
            {cursosDaTrilha(painelTrilhaId).length === 0 ? (
              <div style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-3)', fontSize: '0.8125rem' }}>
                Nenhum curso adicionado a esta trilha ainda.
              </div>
            ) : (
              <table className="seq-table">
                <thead>
                  <tr>
                    <th style={{ width: 72 }}>Ordem</th>
                    <th>Curso</th>
                    <th>Nível</th>
                    <th>Categoria</th>
                    <th style={{ width: 60, textAlign: 'center' }}>Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {cursosDaTrilha(painelTrilhaId).map(tc => {
                    const curso = cursos.find(c => c.id === tc.idCurso)
                    const cat   = curso ? nomeCategoria(curso.idCategoria) : null
                    return (
                      <tr key={tc.id}>
                        <td><span className="seq-num">{tc.ordem}</span></td>
                        <td>
                          <div className="fw-semibold" style={{ fontSize: '0.875rem' }}>
                            {curso ? curso.titulo : <span style={{ color: 'var(--red)' }}>Curso removido</span>}
                          </div>
                        </td>
                        <td>
                          {curso
                            ? <span className={`badge ${nivelBadge[curso.nivel] ?? 'badge-ghost'}`}>{curso.nivel}</span>
                            : '—'}
                        </td>
                        <td style={{ fontSize: '0.75rem', color: 'var(--text-2)' }}>
                          {cat ?? '—'}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            className="btn btn-icon"
                            title="Remover da trilha"
                            style={{ color: 'var(--text-3)' }}
                            onClick={() => handleTcDeletar(tc.id)}
                          >
                            <i className="bi bi-x-circle" style={{ fontSize: 15 }} />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ── Bento Grid de Trilhas ── */}
      <p className="section-label">Trilhas Cadastradas — {trilhas.length}</p>
      <div className="trilhas-grid">
        {trilhas.length === 0 ? (
          <div className="trilhas-empty">
            Nenhuma trilha cadastrada ainda.<br />
            Crie a primeira jornada de aprendizado.
          </div>
        ) : trilhas.map(t => {
          const cat        = nomeCategoria(t.idCategoria)
          const totalCursos = trilhaCursos.filter(tc => tc.idTrilha === t.id).length
          return (
            <div key={t.id} className="bento-card trilha-card">
              <div className="trilha-card-top">
                <div style={{ minWidth: 0 }}>
                  <h3 className="trilha-name">{t.nome}</h3>
                  {cat
                    ? <span className="badge badge-ghost" style={{ fontSize: '0.65rem' }}>{cat}</span>
                    : <span className="badge badge-ghost" style={{ fontSize: '0.65rem', opacity: 0.4 }}>Sem categoria</span>
                  }
                </div>
                <span className="trilha-count">
                  <i className="bi bi-layers" style={{ fontSize: 10 }} />
                  {totalCursos} {totalCursos === 1 ? 'curso' : 'cursos'}
                </span>
              </div>
              <p className="trilha-desc">{t.descricao || 'Sem descrição definida.'}</p>
              <div className="trilha-card-footer">
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setPainelTrilhaId(prev => prev === t.id ? null : t.id)}
                >
                  Gerenciar Cursos
                </button>
                <div className="d-flex align-items-center gap-1">
                  <button
                    className="btn btn-icon"
                    title="Editar trilha"
                    style={{ color: 'var(--text-3)' }}
                    onClick={() => abrirModalTrilha(t)}
                  >
                    <i className="bi bi-pencil" style={{ fontSize: 13 }} />
                  </button>
                  <button
                    className="btn btn-icon"
                    title="Excluir trilha"
                    style={{ color: 'var(--text-3)' }}
                    onClick={() => handleTrilhaDeletar(t.id)}
                  >
                    <i className="bi bi-trash3" style={{ fontSize: 13 }} />
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
      {modalTrilhaAberto && (
        <div
          className="modal show"
          style={{ display: 'block', background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
          onClick={() => setModalTrilhaAberto(false)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={e => e.stopPropagation()}>
            <div className="modal-content border-0 shadow-lg">
              <div className="modal-header bg-dark text-white border-0">
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-diagram-3 me-2 text-info" />
                  {editTrilhaId ? 'Editar Trilha' : 'Nova Trilha'}
                </h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setModalTrilhaAberto(false)} />
              </div>
              <form onSubmit={handleTrilhaSubmit}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">TÍTULO DA TRILHA</label>
                    <input
                      type="text"
                      name="nome"
                      className="form-control"
                      placeholder="Ex: Trilha Front-End"
                      value={trilhaForm.nome}
                      onChange={handleTrilhaChange}
                    />
                    {trilhaErros.nome && <div className="form-text text-danger">{trilhaErros.nome}</div>}
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">CATEGORIA</label>
                    <select
                      name="idCategoria"
                      className="form-select"
                      value={trilhaForm.idCategoria}
                      onChange={handleTrilhaChange}
                    >
                      <option value="">Selecione uma categoria</option>
                      {categorias.map(c => (
                        <option key={c.id} value={c.id}>{c.nome}</option>
                      ))}
                    </select>
                    {trilhaErros.idCategoria && <div className="form-text text-danger">{trilhaErros.idCategoria}</div>}
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">DESCRIÇÃO</label>
                    <textarea
                      name="descricao"
                      className="form-control"
                      rows={3}
                      placeholder="Descreva o objetivo desta trilha..."
                      value={trilhaForm.descricao}
                      onChange={handleTrilhaChange}
                    />
                    {trilhaErros.descricao && <div className="form-text text-danger">{trilhaErros.descricao}</div>}
                  </div>
                </div>
                <div className="modal-footer border-0 p-4 pt-0">
                  <button type="submit" className="btn btn-primary w-100 fw-bold py-3">
                    {editTrilhaId ? 'SALVAR ALTERAÇÕES' : 'CADASTRAR TRILHA'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      {modalTcAberto && (
        <div
          className="modal show"
          style={{ display: 'block', background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
          onClick={() => setModalTcAberto(false)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={e => e.stopPropagation()}>
            <div className="modal-content border-0 shadow-lg">
              <div className="modal-header bg-dark text-white border-0">
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-plus-circle me-2 text-success" />Adicionar Curso à Trilha
                </h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setModalTcAberto(false)} />
              </div>
              <form onSubmit={handleTcSubmit}>
                <div className="modal-body p-4">
                  <p className="text-muted small mb-3">
                    Trilha: <strong className="text-indigo">{trilhaDoPanel?.nome}</strong>
                  </p>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">CURSO</label>
                    {cursosDisponiveis.length === 0 ? (
                      <>
                        <select name="idCurso" className="form-select" disabled>
                          <option>Nenhum curso disponível</option>
                        </select>
                        <div className="text-warning small mt-2">
                          <i className="bi bi-exclamation-triangle me-1" />
                          Todos os cursos já estão nesta trilha.
                        </div>
                      </>
                    ) : (
                      <>
                        <select name="idCurso" className="form-select" value={tcForm.idCurso} onChange={handleTcChange}>
                          <option value="">Selecione um curso</option>
                          {cursosDisponiveis.map(c => (
                            <option key={c.id} value={c.id}>{c.titulo}</option>
                          ))}
                        </select>
                        {tcErros.idCurso && <div className="form-text text-danger">{tcErros.idCurso}</div>}
                      </>
                    )}
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">ORDEM NA TRILHA</label>
                    <input
                      type="number"
                      name="ordem"
                      className="form-control"
                      min={1}
                      value={tcForm.ordem}
                      onChange={handleTcChange}
                    />
                    {tcErros.ordem && <div className="form-text text-danger">{tcErros.ordem}</div>}
                  </div>
                </div>
                <div className="modal-footer border-0 p-4 pt-0">
                  <button
                    type="submit"
                    className="btn btn-success w-100 fw-bold py-3"
                    disabled={cursosDisponiveis.length === 0}
                  >
                    ADICIONAR À TRILHA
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

export default TrilhaPage
