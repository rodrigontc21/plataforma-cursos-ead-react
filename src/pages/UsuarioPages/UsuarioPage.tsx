import { useEffect, useState } from 'react'
import { z } from 'zod'
import { v4 as uuidv4 } from 'uuid'
import { Usuario } from '../../models/Usuario'
import { Matricula } from '../../models/Matricula'
import { Curso } from '../../models/Curso'
import { getUsuarios, createUsuario, updateUsuario, deleteUsuario } from '../../services/usuarioService'
import { getMatriculas, createMatricula, deleteMatricula } from '../../services/matriculaService'
import { getCursos } from '../../services/cursoService'
import { getAssinaturas, deleteAssinatura } from '../../services/assinaturaService'
import { getPagamentos, deletePagamento } from '../../services/pagamentoService'
import { getProgressos, deleteProgresso } from '../../services/progressoAulaService'
import { getCertificados, deleteCertificado } from '../../services/certificadoService'
import { getAvaliacoes, deleteAvaliacao } from '../../services/avaliacaoService'
import { Assinatura } from '../../models/Assinatura'
import { useToast } from '../../components/Toast/Toast'
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog'

// SCHEMAS ZOD
const novoUsuarioSchema = z.object({
  nome:   z.string().min(3, 'Nome deve ter pelo menos 3 caracteres'),
  email:  z.string().email('E-mail inválido'),
  senha:  z.string().min(4, 'Senha deve ter pelo menos 4 caracteres'),
  perfil: z.enum(['aluno', 'instrutor'], { error: 'Selecione um perfil válido' }),
})

const editarUsuarioSchema = z.object({
  nome:   z.string().min(3, 'Nome deve ter pelo menos 3 caracteres'),
  email:  z.string().email('E-mail inválido'),
  perfil: z.enum(['aluno', 'instrutor'], { error: 'Selecione um perfil válido' }),
})

type NovoUsuarioForm   = z.infer<typeof novoUsuarioSchema>
type EditarUsuarioForm = z.infer<typeof editarUsuarioSchema>
type FormErrors<T>     = Partial<Record<keyof T, string>>

const novoInicial:  NovoUsuarioForm   = { nome: '', email: '', senha: '', perfil: 'aluno' }
const editInicial:  EditarUsuarioForm = { nome: '', email: '', perfil: 'aluno' }

// PÁGINA
function UsuarioPage() {
  const { mostrarToast } = useToast()

  /* dados */
  const [usuarios,    setUsuarios]    = useState<Usuario[]>([])
  const [matriculas,  setMatriculas]  = useState<Matricula[]>([])
  const [cursos,      setCursos]      = useState<Curso[]>([])
  const [assinaturas, setAssinaturas] = useState<Assinatura[]>([])

  /* modais */
  const [modalNovoAberto,      setModalNovoAberto]      = useState(false)
  const [modalEditarAberto,    setModalEditarAberto]    = useState(false)
  const [modalMatriculaAberto, setModalMatriculaAberto] = useState(false)

  /* form novo usuário */
  const [novoForm,  setNovoForm]  = useState<NovoUsuarioForm>(novoInicial)
  const [novoErros, setNovoErros] = useState<FormErrors<NovoUsuarioForm>>({})

  /* form editar usuário */
  const [editId,    setEditId]    = useState<string | null>(null)
  const [editForm,  setEditForm]  = useState<EditarUsuarioForm>(editInicial)
  const [editErros, setEditErros] = useState<FormErrors<EditarUsuarioForm>>({})

  /* form nova matrícula */
  const [matUsuarioId, setMatUsuarioId] = useState<string | null>(null)
  const [matCursoId,   setMatCursoId]   = useState('')
  const [matErro,      setMatErro]      = useState('')

  /* painel de matrículas */
  const [painelUsuarioId, setPainelUsuarioId] = useState<string | null>(null)

  /* confirm */
  const [confirmAberto, setConfirmAberto] = useState(false)
  const [confirmMsg,    setConfirmMsg]    = useState('')
  const [onConfirmar,   setOnConfirmar]   = useState<() => void>(() => {})

  const carregar = async () => {
    const [usrs, mats, curs, asss] = await Promise.all([
      getUsuarios(), getMatriculas(), getCursos(), getAssinaturas(),
    ])
    setUsuarios(usrs)
    setMatriculas(mats)
    setCursos(curs)
    setAssinaturas(asss)
  }

  useEffect(() => { carregar() }, [])

  const abrirConfirm = (msg: string, fn: () => void) => {
    setConfirmMsg(msg)
    setOnConfirmar(() => fn)
    setConfirmAberto(true)
  }

  // NOVO USUÁRIO
  const handleNovoChange = (field: keyof NovoUsuarioForm, value: string) => {
    setNovoForm(prev => ({ ...prev, [field]: value }))
    setNovoErros(prev => ({ ...prev, [field]: undefined }))
  }

  const handleNovoSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const result = novoUsuarioSchema.safeParse(novoForm)
    if (!result.success) {
      const errs: FormErrors<NovoUsuarioForm> = {}
      result.error.issues.forEach(err => {
        const f = err.path[0] as keyof NovoUsuarioForm
        if (!errs[f]) errs[f] = err.message
      })
      setNovoErros(errs)
      return
    }
    if (usuarios.some(u => u.email === novoForm.email)) {
      setNovoErros({ email: 'Este e-mail já está cadastrado' })
      return
    }
    await createUsuario({ id: uuidv4(), ...novoForm, dataCadastro: new Date().toISOString() })
    mostrarToast('Usuário cadastrado!', 'sucesso')
    setNovoForm(novoInicial)
    setNovoErros({})
    setModalNovoAberto(false)
    carregar()
  }

  // EDITAR USUÁRIO
  const abrirEditar = (u: Usuario) => {
    setEditId(u.id)
    setEditForm({ nome: u.nome, email: u.email, perfil: u.perfil })
    setEditErros({})
    setModalEditarAberto(true)
  }

  const handleEditChange = (field: keyof EditarUsuarioForm, value: string) => {
    setEditForm(prev => ({ ...prev, [field]: value }))
    setEditErros(prev => ({ ...prev, [field]: undefined }))
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editId) return
    const result = editarUsuarioSchema.safeParse(editForm)
    if (!result.success) {
      const errs: FormErrors<EditarUsuarioForm> = {}
      result.error.issues.forEach(err => {
        const f = err.path[0] as keyof EditarUsuarioForm
        if (!errs[f]) errs[f] = err.message
      })
      setEditErros(errs)
      return
    }
    if (usuarios.some(u => u.email === editForm.email && u.id !== editId)) {
      setEditErros({ email: 'Este e-mail já está cadastrado' })
      return
    }
    await updateUsuario(editId, editForm)
    mostrarToast('Usuário atualizado!', 'sucesso')
    setModalEditarAberto(false)
    carregar()
  }

  // REMOVER USUÁRIO
  const handleDeletar = (id: string) =>
    abrirConfirm('Excluir este usuário? Todos os dados vinculados (matrículas, assinaturas, certificados, progressos) serão removidos.', async () => {
      const [mats, assins, pags, progs, certs, avals] = await Promise.all([
        getMatriculas(), getAssinaturas(), getPagamentos(), getProgressos(), getCertificados(), getAvaliacoes(),
      ])
      const assinsDoUsuario = assins.filter(a => a.idUsuario === id)
      await Promise.all(assinsDoUsuario.flatMap(a =>
        pags.filter(p => p.idAssinatura === a.id).map(p => deletePagamento(p.id))
      ))
      await Promise.all([
        ...mats.filter(m => m.idUsuario === id).map(m => deleteMatricula(m.id)),
        ...assinsDoUsuario.map(a => deleteAssinatura(a.id)),
        ...progs.filter(p => p.idUsuario === id).map(p => deleteProgresso(p.id)),
        ...certs.filter(c => c.idUsuario === id).map(c => deleteCertificado(c.id)),
        ...avals.filter(a => a.idUsuario === id).map(a => deleteAvaliacao(a.id)),
      ])
      await deleteUsuario(id)
      if (painelUsuarioId === id) setPainelUsuarioId(null)
      mostrarToast('Usuário removido.', 'aviso')
      setConfirmAberto(false)
      carregar()
    })

  // MATRÍCULAS
  const abrirModalMatricula = (idUsuario: string) => {
    setMatUsuarioId(idUsuario)
    setMatCursoId('')
    setMatErro('')
    setModalMatriculaAberto(true)
  }

  const handleMatSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!matUsuarioId) return
    if (!matCursoId) { setMatErro('Selecione um curso'); return }
    await createMatricula({
      id: uuidv4(),
      idUsuario: matUsuarioId,
      idCurso: matCursoId,
      status: 'ativa',
      dataConclusao: null,
      dataMatricula: new Date().toISOString(),
    })
    mostrarToast('Matrícula realizada!', 'sucesso')
    setModalMatriculaAberto(false)
    carregar()
  }

  const handleCancelarMatricula = (id: string) =>
    abrirConfirm('Deseja cancelar esta matrícula?', async () => {
      await deleteMatricula(id)
      mostrarToast('Matrícula cancelada.', 'aviso')
      setConfirmAberto(false)
      carregar()
    })

  /* helpers */
  const nomeCurso  = (id: string) => cursos.find(c => c.id === id)?.titulo ?? '—'
  const nivelCurso = (id: string) => cursos.find(c => c.id === id)?.nivel ?? ''
  const nomeUsuario = (id: string) => usuarios.find(u => u.id === id)?.nome ?? '—'

  const nivelBadgeClass = (nivel: string) => {
    if (nivel === 'Iniciante')     return 'bg-success'
    if (nivel === 'Intermediário') return 'bg-warning'
    return 'bg-danger'
  }

  const temAssinaturaAtiva = (idUsuario: string) =>
    assinaturas.some(
      a => a.idUsuario === idUsuario &&
           a.status === 'ativa' &&
           new Date(a.dataFim) >= new Date()
    )

  const cursosDisponiveis = matUsuarioId
    ? cursos.filter(c => !matriculas.some(m => m.idUsuario === matUsuarioId && m.idCurso === c.id))
    : []

  const matriculasPainel = painelUsuarioId
    ? matriculas.filter(m => m.idUsuario === painelUsuarioId)
    : []

  // RENDER
  return (
    <>
      {/* ── Header ── */}
      <header className="page-header">
        <div className="d-flex align-items-start justify-content-between gap-3 flex-wrap">
          <div>
            <h1 className="page-title">Usuários do Sistema</h1>
            <p className="page-subtitle">Cadastro e gestão de alunos e instrutores.</p>
          </div>
          <button
            className="btn btn-primary"
            onClick={() => { setNovoForm(novoInicial); setNovoErros({}); setModalNovoAberto(true) }}
          >
            <i className="bi bi-person-plus-fill me-1" /> Novo Usuário
          </button>
        </div>
      </header>

      {/* ── Tabela de Usuários ── */}
      <div className="table-card mb-4">
        <div className="p-3 border-bottom d-flex align-items-center gap-2">
          <i className="bi bi-people text-muted" />
          <span className="fw-semibold text-sm">Lista de Usuários</span>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th className="ps-4">ID</th>
                <th>Nome Completo</th>
                <th>E-mail</th>
                <th>Senha (Hash)</th>
                <th>Data Cadastro</th>
                <th className="text-center pe-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-5 text-muted">
                    Nenhum usuário cadastrado.
                  </td>
                </tr>
              ) : usuarios.map((u, i) => (
                <tr key={u.id}>
                  <td className="ps-4 text-muted small">#{i + 1}</td>
                  <td>
                    <div className="fw-bold d-flex align-items-center gap-2">
                      {u.nome}
                      <span className={`perfil-badge ${u.perfil === 'instrutor' ? 'badge-instrutor' : 'badge-aluno'}`}>
                        <i className={u.perfil === 'instrutor' ? 'bi bi-mic-fill' : 'bi bi-mortarboard-fill'} />
                        {u.perfil === 'instrutor' ? 'Instrutor' : 'Aluno'}
                      </span>
                    </div>
                  </td>
                  <td className="text-muted small">{u.email}</td>
                  <td>
                    <code className="small" style={{ color: 'var(--indigo)' }}>{u.senha}</code>
                  </td>
                  <td className="text-muted small">
                    {new Date(u.dataCadastro).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="text-center pe-4">
                    {u.perfil === 'aluno' && (
                      <>
                        <button
                          className="btn btn-sm btn-outline-success border-0 me-1"
                          title="Ver Matrículas"
                          onClick={() => setPainelUsuarioId(prev => prev === u.id ? null : u.id)}
                        >
                          <i className="bi bi-journal-bookmark" />
                          <span className="badge bg-success ms-1" style={{ fontSize: '.65rem' }}>
                            {matriculas.filter(m => m.idUsuario === u.id).length}
                          </span>
                        </button>
                        <button
                          className="btn btn-sm btn-outline-primary border-0 me-1"
                          title="Matricular em Curso"
                          onClick={() => abrirModalMatricula(u.id)}
                        >
                          <i className="bi bi-journal-plus" />
                        </button>
                      </>
                    )}
                    <button
                      className="btn btn-sm btn-outline-warning border-0 me-1"
                      title="Editar"
                      onClick={() => abrirEditar(u)}
                    >
                      <i className="bi bi-pencil" />
                    </button>
                    <button
                      className="btn btn-sm btn-outline-danger border-0"
                      title="Excluir"
                      onClick={() => handleDeletar(u.id)}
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

      {/* ── Painel de Matrículas ── */}
      {painelUsuarioId && (
        <div>
          <div className="d-flex align-items-center justify-content-between mb-3">
            <h4 className="section-title mb-0">
              <i className="bi bi-journal-bookmark-fill me-2 text-success" />
              Matrículas de: <span className="text-indigo">{nomeUsuario(painelUsuarioId)}</span>
            </h4>
            <button className="btn btn-ghost btn-sm" onClick={() => setPainelUsuarioId(null)}>
              <i className="bi bi-x-lg" />
            </button>
          </div>

          {matriculasPainel.length === 0 ? (
            <div className="table-card p-4 text-center text-muted">
              Nenhuma matrícula encontrada para este usuário.
            </div>
          ) : (
            <div className="table-card">
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th className="ps-4">ID</th>
                      <th>Curso</th>
                      <th>Nível</th>
                      <th>Data Matrícula</th>
                      <th>Conclusão</th>
                      <th className="text-center pe-4">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {matriculasPainel.map((m, i) => {
                      const nivel = nivelCurso(m.idCurso)
                      return (
                        <tr key={m.id}>
                          <td className="ps-4 text-muted small">#{i + 1}</td>
                          <td className="fw-bold">{nomeCurso(m.idCurso)}</td>
                          <td>
                            {nivel && (
                              <span className={`badge ${nivelBadgeClass(nivel)}`}>{nivel}</span>
                            )}
                          </td>
                          <td className="text-muted small">
                            {new Date(m.dataMatricula).toLocaleDateString('pt-BR')}
                          </td>
                          <td className="text-muted small">
                            {m.dataConclusao
                              ? new Date(m.dataConclusao).toLocaleDateString('pt-BR')
                              : <span className="badge bg-primary">Em andamento</span>
                            }
                          </td>
                          <td className="text-center pe-4">
                            <button
                              className="btn btn-sm btn-outline-danger border-0"
                              title="Cancelar Matrícula"
                              onClick={() => handleCancelarMatricula(m.id)}
                            >
                              <i className="bi bi-x-circle" />
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
      {modalNovoAberto && (
        <div
          className="modal show"
          style={{ display: 'block', background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
          onClick={() => setModalNovoAberto(false)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={e => e.stopPropagation()}>
            <div className="modal-content border-0 shadow-lg">
              <div className="modal-header bg-dark text-white border-0">
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-shield-lock me-2 text-warning" />Novo Usuário
                </h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setModalNovoAberto(false)} />
              </div>
              <form onSubmit={handleNovoSubmit}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">NOME COMPLETO</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Ex: Rodrigo Vieira"
                      value={novoForm.nome}
                      onChange={e => handleNovoChange('nome', e.target.value)}
                    />
                    {novoErros.nome && <div className="form-text text-danger">{novoErros.nome}</div>}
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">E-MAIL</label>
                    <input
                      type="email"
                      className="form-control"
                      placeholder="exemplo@email.com"
                      value={novoForm.email}
                      onChange={e => handleNovoChange('email', e.target.value)}
                    />
                    {novoErros.email && <div className="form-text text-danger">{novoErros.email}</div>}
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">SENHA</label>
                    <input
                      type="password"
                      className="form-control"
                      placeholder="Mínimo 4 caracteres"
                      value={novoForm.senha}
                      onChange={e => handleNovoChange('senha', e.target.value)}
                    />
                    {novoErros.senha && <div className="form-text text-danger">{novoErros.senha}</div>}
                  </div>
                  <div className="mb-1">
                    <label className="form-label small fw-bold text-muted">PERFIL</label>
                    <div className="perfil-toggle">
                      <button
                        type="button"
                        className={`btn${novoForm.perfil === 'aluno' ? ' active' : ''}`}
                        onClick={() => handleNovoChange('perfil', 'aluno')}
                      >
                        <i className="bi bi-mortarboard-fill me-1" /> Aluno
                      </button>
                      <button
                        type="button"
                        className={`btn${novoForm.perfil === 'instrutor' ? ' active' : ''}`}
                        onClick={() => handleNovoChange('perfil', 'instrutor')}
                      >
                        <i className="bi bi-mic-fill me-1" /> Instrutor
                      </button>
                    </div>
                  </div>
                </div>
                <div className="modal-footer border-0 p-4 pt-0">
                  <button type="submit" className="btn btn-primary w-100 fw-bold py-3">
                    CRIAR CONTA PROTEGIDA
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      {modalEditarAberto && (
        <div
          className="modal show"
          style={{ display: 'block', background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
          onClick={() => setModalEditarAberto(false)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={e => e.stopPropagation()}>
            <div className="modal-content border-0 shadow-lg">
              <div className="modal-header bg-dark text-white border-0">
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-pencil-square me-2 text-warning" />Editar Usuário
                </h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setModalEditarAberto(false)} />
              </div>
              <form onSubmit={handleEditSubmit}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">NOME COMPLETO</label>
                    <input
                      type="text"
                      className="form-control"
                      value={editForm.nome}
                      onChange={e => handleEditChange('nome', e.target.value)}
                    />
                    {editErros.nome && <div className="form-text text-danger">{editErros.nome}</div>}
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">E-MAIL</label>
                    <input
                      type="email"
                      className="form-control"
                      value={editForm.email}
                      onChange={e => handleEditChange('email', e.target.value)}
                    />
                    {editErros.email && <div className="form-text text-danger">{editErros.email}</div>}
                  </div>
                  <div className="mb-1">
                    <label className="form-label small fw-bold text-muted">PERFIL</label>
                    <div className="perfil-toggle">
                      <button
                        type="button"
                        className={`btn${editForm.perfil === 'aluno' ? ' active' : ''}`}
                        onClick={() => handleEditChange('perfil', 'aluno')}
                      >
                        <i className="bi bi-mortarboard-fill me-1" /> Aluno
                      </button>
                      <button
                        type="button"
                        className={`btn${editForm.perfil === 'instrutor' ? ' active' : ''}`}
                        onClick={() => handleEditChange('perfil', 'instrutor')}
                      >
                        <i className="bi bi-mic-fill me-1" /> Instrutor
                      </button>
                    </div>
                  </div>
                </div>
                <div className="modal-footer border-0 p-4 pt-0">
                  <button
                    type="submit"
                    className="btn btn-warning w-100 fw-bold py-3"
                    style={{ color: '#0f0f1a' }}
                  >
                    SALVAR ALTERAÇÕES
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      {modalMatriculaAberto && (
        <div
          className="modal show"
          style={{ display: 'block', background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
          onClick={() => setModalMatriculaAberto(false)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={e => e.stopPropagation()}>
            <div className="modal-content border-0 shadow-lg">
              <div className="modal-header bg-dark text-white border-0">
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-journal-plus me-2 text-success" />Nova Matrícula
                </h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setModalMatriculaAberto(false)} />
              </div>
              <form onSubmit={handleMatSubmit}>
                <div className="modal-body p-4">
                  <p className="text-muted small mb-3">
                    Aluno: <strong className="text-indigo">
                      {matUsuarioId ? nomeUsuario(matUsuarioId) : ''}
                    </strong>
                  </p>
                  {matUsuarioId && !temAssinaturaAtiva(matUsuarioId) && (
                    <div className="alert alert-danger py-2 small mb-3">
                      <i className="bi bi-shield-lock-fill me-1" />
                      <strong>Assinatura necessária.</strong>{' '}
                      Este usuário não possui um plano ativo.
                    </div>
                  )}
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">SELECIONAR CURSO</label>
                    <select
                      className="form-select"
                      value={matCursoId}
                      onChange={e => { setMatCursoId(e.target.value); setMatErro('') }}
                      disabled={cursosDisponiveis.length === 0 || (matUsuarioId ? !temAssinaturaAtiva(matUsuarioId) : true)}
                    >
                      <option value="">
                        {cursosDisponiveis.length === 0 ? 'Nenhum curso disponível' : 'Selecione um curso'}
                      </option>
                      {cursosDisponiveis.map(c => (
                        <option key={c.id} value={c.id}>{c.titulo}</option>
                      ))}
                    </select>
                    {matErro && <div className="form-text text-danger">{matErro}</div>}
                  </div>
                  {cursosDisponiveis.length === 0 && matUsuarioId && temAssinaturaAtiva(matUsuarioId) && (
                    <div className="text-warning small">
                      <i className="bi bi-exclamation-triangle me-1" />
                      Todos os cursos disponíveis já estão matriculados para este aluno.
                    </div>
                  )}
                </div>
                <div className="modal-footer border-0 p-4 pt-0">
                  <button
                    type="submit"
                    className="btn btn-success w-100 fw-bold py-3"
                    disabled={cursosDisponiveis.length === 0 || (matUsuarioId ? !temAssinaturaAtiva(matUsuarioId) : true)}
                    style={{ color: '#fff' }}
                  >
                    CONFIRMAR MATRÍCULA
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

export default UsuarioPage
