import { useEffect, useState } from 'react'
import { z } from 'zod'
import { v4 as uuidv4 } from 'uuid'
import { Modulo } from '../../models/Modulo'
import { Aula } from '../../models/Aula'
import { Curso } from '../../models/Curso'
import { Usuario } from '../../models/Usuario'
import { ProgressoAula } from '../../models/ProgressoAula'
import { Assinatura } from '../../models/Assinatura'
import { Avaliacao } from '../../models/Avaliacao'
import { getModulos, createModulo, deleteModulo } from '../../services/moduloService'
import { getAulas, createAula, deleteAula } from '../../services/aulaService'
import { getCursos } from '../../services/cursoService'
import { getUsuarios } from '../../services/usuarioService'
import { getProgressos, createProgresso, deleteProgresso } from '../../services/progressoAulaService'
import { getAssinaturas } from '../../services/assinaturaService'
import { getAvaliacoes, createAvaliacao } from '../../services/avaliacaoService'
import { useToast } from '../../components/Toast/Toast'
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog'

// SCHEMAS ZOD
const moduloSchema = z.object({
  titulo: z.string().min(3, 'Título deve ter pelo menos 3 caracteres'),
  ordem:  z.coerce.number().min(1, 'Ordem deve ser maior que 0'),
})

const aulaSchema = z.object({
  titulo:      z.string().min(3, 'Título deve ter pelo menos 3 caracteres'),
  tipo:        z.enum(['Video', 'Texto', 'Quiz']),
  duracao:     z.coerce.number().min(1, 'Duração deve ser maior que 0'),
  ordem:       z.coerce.number().min(1, 'Ordem deve ser maior que 0'),
  urlConteudo: z.string().url('Informe uma URL válida'),
})

const avaliacaoSchema = z.object({
  nota:       z.coerce.number().int().min(1).max(5) as z.ZodType<1 | 2 | 3 | 4 | 5>,
  comentario: z.string().nullable(),
})

type ModuloForm    = z.infer<typeof moduloSchema>
type AulaForm      = z.infer<typeof aulaSchema>
type AvaliacaoForm = z.infer<typeof avaliacaoSchema>
type FormErrors<T> = Partial<Record<keyof T, string>>

const modInicial:  ModuloForm    = { titulo: '', ordem: 1 }
const aulaInicial: AulaForm      = { titulo: '', tipo: 'Video', duracao: 1, ordem: 1, urlConteudo: '' }
const avalInicial: AvaliacaoForm = { nota: 5, comentario: null }

// PÁGINA
function ConteudoPage() {
  const { mostrarToast } = useToast()

  /* dados */
  const [cursos,      setCursos]      = useState<Curso[]>([])
  const [modulos,     setModulos]     = useState<Modulo[]>([])
  const [aulas,       setAulas]       = useState<Aula[]>([])
  const [usuarios,    setUsuarios]    = useState<Usuario[]>([])
  const [progressos,  setProgressos]  = useState<ProgressoAula[]>([])
  const [assinaturas, setAssinaturas] = useState<Assinatura[]>([])
  const [avaliacoes,  setAvaliacoes]  = useState<Avaliacao[]>([])

  /* seleção */
  const [selectedCursoId,   setSelectedCursoId]   = useState<string>('')
  const [selectedUsuarioId, setSelectedUsuarioId] = useState<string>('')

  /* modais */
  const [modalModuloAberto, setModalModuloAberto] = useState(false)
  const [modalAulaAberto,   setModalAulaAberto]   = useState(false)
  const [modalAvalAberto,   setModalAvalAberto]   = useState(false)

  /* contexto dos modais */
  const [moduloIdParaAula, setModuloIdParaAula] = useState<string | null>(null)

  /* forms */
  const [modForm,  setModForm]  = useState<ModuloForm>(modInicial)
  const [modErros, setModErros] = useState<FormErrors<ModuloForm>>({})

  const [aulaForm,  setAulaForm]  = useState<AulaForm>(aulaInicial)
  const [aulaErros, setAulaErros] = useState<FormErrors<AulaForm>>({})

  const [avalForm,  setAvalForm]  = useState<AvaliacaoForm>(avalInicial)

  /* confirm */
  const [confirmAberto, setConfirmAberto] = useState(false)
  const [confirmMsg,    setConfirmMsg]    = useState('')
  const [onConfirmar,   setOnConfirmar]   = useState<() => void>(() => {})

  const carregar = async () => {
    const [curs, mods, auls, usrs, progs, asss, avs] = await Promise.all([
      getCursos(), getModulos(), getAulas(), getUsuarios(),
      getProgressos(), getAssinaturas(), getAvaliacoes(),
    ])
    setCursos(curs)
    setModulos(mods)
    setAulas(auls)
    setUsuarios(usrs)
    setProgressos(progs)
    setAssinaturas(asss)
    setAvaliacoes(avs)
  }

  useEffect(() => { carregar() }, [])

  const abrirConfirm = (msg: string, fn: () => void) => {
    setConfirmMsg(msg)
    setOnConfirmar(() => fn)
    setConfirmAberto(true)
  }

  // HELPERS
  const temAssinaturaAtiva = (idUsuario: string) =>
    assinaturas.some(
      a => a.idUsuario === idUsuario &&
           a.status === 'ativa' &&
           new Date(a.dataFim) >= new Date()
    )

  const aulaConcluidaPeloUsuario = (idAula: string) =>
    !!progressos.find(p => p.idUsuario === selectedUsuarioId && p.idAula === idAula)

  const progressoModulo = (idModulo: string) => {
    const aulasDoModulo = aulas.filter(a => a.idModulo === idModulo)
    const concluidas = selectedUsuarioId
      ? aulasDoModulo.filter(a => aulaConcluidaPeloUsuario(a.id)).length
      : 0
    return { concluidas, total: aulasDoModulo.length }
  }

  const mediaAvaliacoes = (idCurso: string) => {
    const avs = avaliacoes.filter(a => a.idCurso === idCurso)
    if (avs.length === 0) return null
    return { media: (avs.reduce((s, a) => s + a.nota, 0) / avs.length).toFixed(1), total: avs.length }
  }

  const badgeTipo = (tipo: string) => {
    if (tipo === 'Video') return 'bg-danger'
    if (tipo === 'Texto') return 'bg-info'
    return 'bg-warning'
  }

  // PROGRESSO (toggle)
  const toggleProgresso = async (idAula: string) => {
    if (!selectedUsuarioId) {
      mostrarToast('Selecione um usuário ativo para registrar o progresso.', 'aviso')
      return
    }
    const existente = progressos.find(
      p => p.idUsuario === selectedUsuarioId && p.idAula === idAula
    )
    if (existente) {
      await deleteProgresso(existente.id)
    } else {
      await createProgresso({
        id: uuidv4(),
        idUsuario: selectedUsuarioId,
        idAula: idAula,
        concluida: true,
        dataConclusao: new Date().toISOString().substring(0, 10),
      })
    }
    carregar()
  }

  // MÓDULOS
  const handleModChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setModForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
    setModErros(prev => ({ ...prev, [e.target.name]: undefined }))
  }

  const handleModSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const result = moduloSchema.safeParse(modForm)
    if (!result.success) {
      const errs: FormErrors<ModuloForm> = {}
      result.error.issues.forEach(err => {
        const f = err.path[0] as keyof ModuloForm
        if (!errs[f]) errs[f] = err.message
      })
      setModErros(errs)
      return
    }
    await createModulo({ id: uuidv4(), ...modForm, descricao: '', idCurso: selectedCursoId })
    mostrarToast('Módulo cadastrado!', 'sucesso')
    setModForm(modInicial)
    setModErros({})
    setModalModuloAberto(false)
    carregar()
  }

  const handleModDeletar = (id: string) =>
    abrirConfirm('Excluir este módulo? Todas as aulas e progressos vinculados serão removidos.', async () => {
      const aulasDoModulo = aulas.filter(a => a.idModulo === id)
      await Promise.all(aulasDoModulo.flatMap(a =>
        progressos.filter(p => p.idAula === a.id).map(p => deleteProgresso(p.id))
      ))
      await Promise.all(aulasDoModulo.map(a => deleteAula(a.id)))
      await deleteModulo(id)
      mostrarToast('Módulo removido.', 'aviso')
      setConfirmAberto(false)
      carregar()
    })

  // AULAS
  const abrirModalAula = (idModulo: string) => {
    setModuloIdParaAula(idModulo)
    setAulaForm(aulaInicial)
    setAulaErros({})
    setModalAulaAberto(true)
  }

  const handleAulaChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setAulaForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
    setAulaErros(prev => ({ ...prev, [e.target.name]: undefined }))
  }

  const handleAulaSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!moduloIdParaAula) return
    const result = aulaSchema.safeParse(aulaForm)
    if (!result.success) {
      const errs: FormErrors<AulaForm> = {}
      result.error.issues.forEach(err => {
        const f = err.path[0] as keyof AulaForm
        if (!errs[f]) errs[f] = err.message
      })
      setAulaErros(errs)
      return
    }
    await createAula({ id: uuidv4(), ...aulaForm, descricao: '', idModulo: moduloIdParaAula })
    mostrarToast('Aula cadastrada!', 'sucesso')
    setAulaForm(aulaInicial)
    setAulaErros({})
    setModalAulaAberto(false)
    carregar()
  }

  const handleAulaDeletar = (id: string) =>
    abrirConfirm('Tem certeza que deseja excluir esta aula?', async () => {
      await Promise.all(progressos.filter(p => p.idAula === id).map(p => deleteProgresso(p.id)))
      await deleteAula(id)
      mostrarToast('Aula removida.', 'aviso')
      setConfirmAberto(false)
      carregar()
    })

  // AVALIAÇÃO
  const abrirModalAval = () => {
    setAvalForm(avalInicial)
    setModalAvalAberto(true)
  }

  const handleAvalSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedUsuarioId || !selectedCursoId) return
    const jaAvaliou = avaliacoes.some(
      a => a.idUsuario === selectedUsuarioId && a.idCurso === selectedCursoId
    )
    if (jaAvaliou) {
      mostrarToast('Você já avaliou este curso.', 'aviso')
      setModalAvalAberto(false)
      return
    }
    await createAvaliacao({
      id: uuidv4(),
      idUsuario: selectedUsuarioId,
      idCurso: selectedCursoId,
      nota: avalForm.nota,
      comentario: avalForm.comentario,
      dataAvaliacao: new Date().toISOString(),
    })
    mostrarToast('Avaliação enviada!', 'sucesso')
    setModalAvalAberto(false)
    carregar()
  }

  // DADOS DO CURSO SELECIONADO
  const cursoAtual = cursos.find(c => c.id === selectedCursoId) ?? null
  const modulosDoCurso = modulos
    .filter(m => m.idCurso === selectedCursoId)
    .sort((a, b) => a.ordem - b.ordem)
  const usuarioAtual = usuarios.find(u => u.id === selectedUsuarioId) ?? null
  const assinaturaAtiva = selectedUsuarioId ? temAssinaturaAtiva(selectedUsuarioId) : false
  const rating = cursoAtual ? mediaAvaliacoes(cursoAtual.id) : null

  // RENDER
  return (
    <>
      {/* ── Header ── */}
      <header className="page-header">
        <h1 className="page-title">Conteúdo dos Cursos</h1>
        <p className="page-subtitle">Módulos, aulas e acompanhamento de progresso.</p>
      </header>

      {/* ── Selector Toolbar ── */}
      <div className="selector-toolbar">
        <div className="selector-group">
          <div className="selector-icon">
            <i className="bi bi-person-circle" />
          </div>
          <span className="selector-label">Usuário</span>
          <div className="selector-select-wrap">
            <select
              className="form-select"
              value={selectedUsuarioId}
              onChange={e => setSelectedUsuarioId(e.target.value)}
            >
              <option value="">
                {usuarios.filter(u => u.perfil === 'aluno').length === 0
                  ? 'Nenhum aluno cadastrado'
                  : 'Selecione o usuário ativo'}
              </option>
              {usuarios.filter(u => u.perfil === 'aluno').map(u => (
                <option key={u.id} value={u.id}>{u.nome}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="selector-divider" />
        <div className="selector-group">
          <div className="selector-icon">
            <i className="bi bi-book" />
          </div>
          <span className="selector-label">Curso</span>
          <div className="selector-select-wrap">
            <select
              className="form-select"
              value={selectedCursoId}
              onChange={e => setSelectedCursoId(e.target.value)}
            >
              <option value="">Selecione um curso</option>
              {cursos.map(c => (
                <option key={c.id} value={c.id}>{c.titulo}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ── Alerta sem usuários ── */}
      {usuarios.length === 0 && (
        <div className="alert alert-warning mb-4">
          <i className="bi bi-exclamation-triangle me-1" />
          Cadastre usuários para registrar progresso.
        </div>
      )}

      {/* ── Área do Curso ── */}
      {cursoAtual && (
        <>
          {/* Alerta de assinatura */}
          {selectedUsuarioId && !assinaturaAtiva && (
            <div className="alert alert-warning mb-4">
              <i className="bi bi-shield-exclamation me-2" />
              <div>
                <strong>Assinatura necessária.</strong>{' '}
                O progresso das aulas está bloqueado para este usuário.
              </div>
            </div>
          )}

          {/* Course Header */}
          <div className="curso-header">
            <div>
              <h2 className="curso-titulo">{cursoAtual.titulo}</h2>
              {rating && (
                <div className="curso-rating">
                  ⭐ {rating.media} <span>({rating.total} avaliações)</span>
                </div>
              )}
            </div>
            <div className="d-flex align-items-center gap-2">
              {selectedUsuarioId && (
                <button className="btn btn-ghost btn-sm" onClick={abrirModalAval}>
                  <i className="bi bi-star me-1" />Avaliar
                </button>
              )}
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => { setModForm(modInicial); setModErros({}); setModalModuloAberto(true) }}
              >
                + Novo Módulo
              </button>
            </div>
          </div>

          {/* Módulos */}
          {modulosDoCurso.length === 0 ? (
            <div className="empty-modulos">Nenhum módulo cadastrado para este curso.</div>
          ) : modulosDoCurso.map(mod => {
            const aulasDoMod = aulas
              .filter(a => a.idModulo === mod.id)
              .sort((a, b) => a.ordem - b.ordem)
            const { concluidas, total } = progressoModulo(mod.id)
            const pct = total > 0 ? Math.round((concluidas / total) * 100) : 0

            return (
              <div key={mod.id} className="modulo-card">
                <div className="modulo-card-header">
                  <div className="modulo-card-left">
                    <div className="modulo-name">{mod.ordem}. {mod.titulo}</div>
                    <div className="modulo-meta-row">
                      <span className="modulo-count">
                        {aulasDoMod.length} aula{aulasDoMod.length !== 1 ? 's' : ''}
                      </span>
                      {selectedUsuarioId && total > 0 && (
                        <>
                          <div className="modulo-prog-bar">
                            <div className="modulo-prog-fill" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="modulo-prog-text">{concluidas}/{total}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="modulo-actions">
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => abrirModalAula(mod.id)}
                    >
                      + Nova Aula
                    </button>
                    <button
                      className="btn btn-icon"
                      title="Remover módulo"
                      style={{ color: 'var(--text-3)' }}
                      onClick={() => handleModDeletar(mod.id)}
                    >
                      <i className="bi bi-trash3" style={{ fontSize: 14 }} />
                    </button>
                  </div>
                </div>

                {aulasDoMod.length === 0 ? (
                  <div className="aula-empty">Nenhuma aula neste módulo.</div>
                ) : aulasDoMod.map(aula => {
                  const concluida = aulaConcluidaPeloUsuario(aula.id)
                  return (
                    <div key={aula.id} className={`aula-item${concluida ? ' done' : ''}`}>
                      <div className="aula-left">
                        {!selectedUsuarioId ? (
                          <span style={{ width: 24, display: 'inline-block' }} />
                        ) : !assinaturaAtiva ? (
                          <span className="aula-check-btn locked" title="Assinatura necessária">
                            <i className="bi bi-lock" style={{ fontSize: 18 }} />
                          </span>
                        ) : concluida ? (
                          <button
                            className="aula-check-btn done"
                            title="Desmarcar conclusão"
                            onClick={() => toggleProgresso(aula.id)}
                          >
                            <i className="bi bi-check-circle" />
                          </button>
                        ) : (
                          <button
                            className="aula-check-btn"
                            title="Marcar como concluída"
                            onClick={() => toggleProgresso(aula.id)}
                          >
                            <i className="bi bi-circle" />
                          </button>
                        )}
                        <span className="aula-order">{aula.ordem}.</span>
                        <span className={`aula-title${concluida ? ' done' : ''}`}>{aula.titulo}</span>
                        <span className={`badge ${badgeTipo(aula.tipo)}`}>{aula.tipo}</span>
                        <span className="aula-duration">{aula.duracao}min</span>
                        <a
                          href={aula.urlConteudo}
                          target="_blank"
                          rel="noreferrer"
                          className="aula-link"
                          style={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis' }}
                          title={aula.urlConteudo}
                        >
                          ↗ Link
                        </a>
                      </div>
                      <button
                        className="btn btn-icon"
                        title="Remover aula"
                        style={{ color: 'var(--text-3)' }}
                        onClick={() => handleAulaDeletar(aula.id)}
                      >
                        <i className="bi bi-trash3" style={{ fontSize: 14 }} />
                      </button>
                    </div>
                  )
                })}
              </div>
            )
          })}
        </>
      )}
      {modalModuloAberto && (
        <div
          className="modal show"
          style={{ display: 'block', background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
          onClick={() => setModalModuloAberto(false)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={e => e.stopPropagation()}>
            <div className="modal-content border-0 shadow-lg">
              <div className="modal-header bg-dark text-white border-0">
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-layers me-2 text-warning" />Novo Módulo
                </h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setModalModuloAberto(false)} />
              </div>
              <form onSubmit={handleModSubmit}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">TÍTULO DO MÓDULO</label>
                    <input
                      type="text"
                      name="titulo"
                      className="form-control"
                      placeholder="Ex: Introdução ao JavaScript"
                      value={modForm.titulo}
                      onChange={handleModChange}
                    />
                    {modErros.titulo && <div className="form-text text-danger">{modErros.titulo}</div>}
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">ORDEM</label>
                    <input
                      type="number"
                      name="ordem"
                      className="form-control"
                      min={1}
                      value={modForm.ordem}
                      onChange={handleModChange}
                    />
                    {modErros.ordem && <div className="form-text text-danger">{modErros.ordem}</div>}
                  </div>
                </div>
                <div className="modal-footer border-0 p-4 pt-0">
                  <button type="submit" className="btn btn-primary w-100 fw-bold py-3">
                    CADASTRAR MÓDULO
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      {modalAulaAberto && (
        <div
          className="modal show"
          style={{ display: 'block', background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
          onClick={() => setModalAulaAberto(false)}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered" onClick={e => e.stopPropagation()}>
            <div className="modal-content border-0 shadow-lg">
              <div className="modal-header bg-dark text-white border-0">
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-play-circle me-2 text-success" />Nova Aula
                </h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setModalAulaAberto(false)} />
              </div>
              <form onSubmit={handleAulaSubmit}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">TÍTULO DA AULA</label>
                    <input
                      type="text"
                      name="titulo"
                      className="form-control"
                      placeholder="Ex: Variáveis e Tipos"
                      value={aulaForm.titulo}
                      onChange={handleAulaChange}
                    />
                    {aulaErros.titulo && <div className="form-text text-danger">{aulaErros.titulo}</div>}
                  </div>
                  <div className="row">
                    <div className="col-md-4 mb-3">
                      <label className="form-label small fw-bold text-muted">TIPO DE CONTEÚDO</label>
                      <select name="tipo" className="form-select" value={aulaForm.tipo} onChange={handleAulaChange}>
                        <option value="Video">Vídeo</option>
                        <option value="Texto">Texto</option>
                        <option value="Quiz">Quiz</option>
                      </select>
                    </div>
                    <div className="col-md-4 mb-3">
                      <label className="form-label small fw-bold text-muted">DURAÇÃO (minutos)</label>
                      <input
                        type="number"
                        name="duracao"
                        className="form-control"
                        min={1}
                        value={aulaForm.duracao}
                        onChange={handleAulaChange}
                      />
                      {aulaErros.duracao && <div className="form-text text-danger">{aulaErros.duracao}</div>}
                    </div>
                    <div className="col-md-4 mb-3">
                      <label className="form-label small fw-bold text-muted">ORDEM</label>
                      <input
                        type="number"
                        name="ordem"
                        className="form-control"
                        min={1}
                        value={aulaForm.ordem}
                        onChange={handleAulaChange}
                      />
                      {aulaErros.ordem && <div className="form-text text-danger">{aulaErros.ordem}</div>}
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">URL DO CONTEÚDO</label>
                    <input
                      type="text"
                      name="urlConteudo"
                      className="form-control"
                      placeholder="https://..."
                      value={aulaForm.urlConteudo}
                      onChange={handleAulaChange}
                    />
                    {aulaErros.urlConteudo && <div className="form-text text-danger">{aulaErros.urlConteudo}</div>}
                  </div>
                </div>
                <div className="modal-footer border-0 p-4 pt-0">
                  <button type="submit" className="btn btn-primary w-100 fw-bold py-3">
                    CADASTRAR AULA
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
                  <i className="bi bi-star-half me-2 text-warning" />Avaliar Curso
                </h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setModalAvalAberto(false)} />
              </div>
              <form onSubmit={handleAvalSubmit}>
                <div className="modal-body p-4">
                  <p className="text-muted small mb-3">
                    Avaliando como: <strong className="text-indigo">{usuarioAtual?.nome}</strong>
                  </p>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">NOTA</label>
                    <select
                      name="nota"
                      className="form-select"
                      value={avalForm.nota}
                      onChange={e => setAvalForm(prev => ({ ...prev, nota: Number(e.target.value) as 1|2|3|4|5 }))}
                    >
                      <option value={5}>⭐⭐⭐⭐⭐ — Excelente (5)</option>
                      <option value={4}>⭐⭐⭐⭐ — Muito Bom (4)</option>
                      <option value={3}>⭐⭐⭐ — Bom (3)</option>
                      <option value={2}>⭐⭐ — Regular (2)</option>
                      <option value={1}>⭐ — Ruim (1)</option>
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">COMENTÁRIO (opcional)</label>
                    <textarea
                      className="form-control"
                      rows={3}
                      placeholder="Compartilhe sua experiência com o curso..."
                      value={avalForm.comentario ?? ''}
                      onChange={e => setAvalForm(prev => ({ ...prev, comentario: e.target.value || null }))}
                    />
                  </div>
                  {/* Avaliações existentes */}
                  {avaliacoes.filter(a => a.idCurso === selectedCursoId).length > 0 && (
                    <>
                      <hr style={{ borderColor: 'var(--border)' }} />
                      <p className="small fw-bold text-muted mb-2">
                        AVALIAÇÕES ANTERIORES ({avaliacoes.filter(a => a.idCurso === selectedCursoId).length})
                      </p>
                      {avaliacoes.filter(a => a.idCurso === selectedCursoId).map(av => {
                        const u = usuarios.find(u => u.id === av.idUsuario)
                        return (
                          <div key={av.id} className="mb-2 p-2 rounded" style={{ background: 'rgba(255,255,255,.05)' }}>
                            <div className="d-flex justify-content-between align-items-center">
                              <span className="small fw-bold">{u?.nome ?? 'Usuário removido'}</span>
                              <span>{'⭐'.repeat(av.nota)}</span>
                            </div>
                            {av.comentario && (
                              <p className="small text-muted mb-0 mt-1">{av.comentario}</p>
                            )}
                          </div>
                        )
                      })}
                    </>
                  )}
                </div>
                <div className="modal-footer border-0 p-4 pt-0">
                  <button type="submit" className="btn btn-warning w-100 fw-bold py-3" style={{ color: '#0f0f1a' }}>
                    ENVIAR AVALIAÇÃO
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

export default ConteudoPage
