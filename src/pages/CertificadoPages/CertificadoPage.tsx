import { useEffect, useState } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { Certificado } from '../../models/Certificado'
import { Usuario } from '../../models/Usuario'
import { Curso } from '../../models/Curso'
import { Modulo } from '../../models/Modulo'
import { Aula } from '../../models/Aula'
import { Matricula } from '../../models/Matricula'
import { ProgressoAula } from '../../models/ProgressoAula'
import { getCertificados, createCertificado, deleteCertificado } from '../../services/certificadoService'
import { getUsuarios } from '../../services/usuarioService'
import { getCursos } from '../../services/cursoService'
import { getModulos } from '../../services/moduloService'
import { getAulas } from '../../services/aulaService'
import { getMatriculas } from '../../services/matriculaService'
import { getProgressos } from '../../services/progressoAulaService'
import { useToast } from '../../components/Toast/Toast'
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog'

const gerarCodigo = () =>
  'CERT-' + uuidv4().replace(/-/g, '').substring(0, 8).toUpperCase()

const nivelBadge: Record<string, string> = {
  'Iniciante':     'bg-success',
  'Intermediário': 'bg-warning',
  'Avançado':      'bg-danger',
}

interface DiplomaInfo {
  nomeAluno: string
  tituloCurso: string
  dataEmissao: string
  codigo: string
}

function CertificadoPage() {
  const { mostrarToast } = useToast()

  const [usuarios,     setUsuarios]     = useState<Usuario[]>([])
  const [cursos,       setCursos]       = useState<Curso[]>([])
  const [modulos,      setModulos]      = useState<Modulo[]>([])
  const [aulas,        setAulas]        = useState<Aula[]>([])
  const [matriculas,   setMatriculas]   = useState<Matricula[]>([])
  const [progressos,   setProgressos]   = useState<ProgressoAula[]>([])
  const [certificados, setCertificados] = useState<Certificado[]>([])

  const [selectedUsuarioId, setSelectedUsuarioId] = useState<string>('')

  /* diploma modal */
  const [diplomaAberto, setDiplomaAberto] = useState(false)
  const [diplomaInfo,   setDiplomaInfo]   = useState<DiplomaInfo | null>(null)

  /* verificação */
  const [codigoBusca,    setCodigoBusca]    = useState('')
  const [resultadoBusca, setResultadoBusca] = useState<Certificado | null | 'nao_encontrado'>(null)

  /* confirm */
  const [confirmAberto, setConfirmAberto] = useState(false)
  const [confirmMsg,    setConfirmMsg]    = useState('')
  const [onConfirmar,   setOnConfirmar]   = useState<() => void>(() => {})

  const carregar = async () => {
    const [usrs, curs, mods, auls, mats, progs, certs] = await Promise.all([
      getUsuarios(), getCursos(), getModulos(), getAulas(),
      getMatriculas(), getProgressos(), getCertificados(),
    ])
    setUsuarios(usrs)
    setCursos(curs)
    setModulos(mods)
    setAulas(auls)
    setMatriculas(mats)
    setProgressos(progs)
    setCertificados(certs)
  }

  useEffect(() => { carregar() }, [])

  const abrirConfirm = (msg: string, fn: () => void) => {
    setConfirmMsg(msg)
    setOnConfirmar(() => fn)
    setConfirmAberto(true)
  }

  /* ── Helpers ── */
  const calcularProgresso = (idUsuario: string, idCurso: string) => {
    const idsModulos = modulos.filter(m => m.idCurso === idCurso).map(m => m.id)
    const aulasNoCurso = aulas.filter(a => idsModulos.includes(a.idModulo))
    const total = aulasNoCurso.length
    const concluidas = progressos.filter(
      p => p.idUsuario === idUsuario && aulasNoCurso.some(a => a.id === p.idAula)
    ).length
    const pct = total > 0 ? Math.min(Math.round((concluidas / total) * 100), 100) : 0
    return { concluidas, total, pct }
  }

  const certDoUsuarioCurso = (idUsuario: string, idCurso: string) =>
    certificados.find(c => c.idUsuario === idUsuario && c.idCurso === idCurso) ?? null

  /* ── Emitir ── */
  const emitirCertificado = async (idCurso: string) => {
    const cert = certDoUsuarioCurso(selectedUsuarioId, idCurso)
    if (cert) { visualizarDiploma(cert); return }
    const novoCert: Certificado = {
      id: uuidv4(),
      idUsuario: selectedUsuarioId,
      idCurso,
      idTrilha: null,
      codigoVerificacao: gerarCodigo(),
      dataEmissao: new Date().toISOString().substring(0, 10),
    }
    await createCertificado(novoCert)
    mostrarToast('Certificado emitido!', 'sucesso')
    await carregar()
    const certAtualizado = certificados.find(c => c.id === novoCert.id) ?? novoCert
    visualizarDiploma(certAtualizado)
  }

  /* ── Visualizar diploma ── */
  const visualizarDiploma = (cert: Certificado) => {
    const usuario = usuarios.find(u => u.id === cert.idUsuario)
    const curso   = cursos.find(c => c.id === cert.idCurso)
    setDiplomaInfo({
      nomeAluno:    usuario?.nome ?? '—',
      tituloCurso:  curso?.titulo ?? '—',
      dataEmissao:  cert.dataEmissao,
      codigo:       cert.codigoVerificacao,
    })
    setDiplomaAberto(true)
  }

  /* ── Remover certificado ── */
  const handleDeletar = (id: string) =>
    abrirConfirm('Remover este certificado permanentemente?', async () => {
      await deleteCertificado(id)
      mostrarToast('Certificado removido.', 'aviso')
      setConfirmAberto(false)
      carregar()
    })

  /* ── Verificar ── */
  const handleVerificar = () => {
    if (!codigoBusca.trim()) return
    const found = certificados.find(
      c => c.codigoVerificacao.toUpperCase() === codigoBusca.trim().toUpperCase()
    )
    setResultadoBusca(found ?? 'nao_encontrado')
  }

  /* ── Dados do aluno selecionado ── */
  const alunosSomente = usuarios.filter(u => u.perfil === 'aluno')
  const matriculasDoAluno = matriculas.filter(
    m => m.idUsuario === selectedUsuarioId && m.status !== 'cancelada'
  )
  const usuarioAtual = usuarios.find(u => u.id === selectedUsuarioId) ?? null

  // RENDER
  return (
    <>
      {/* ── Header ── */}
      <header className="page-header">
        <h1 className="page-title">Certificados</h1>
        <p className="page-subtitle">Acompanhe o progresso e emita diplomas de conclusão.</p>
      </header>

      {/* ── Selector Toolbar ── */}
      <div className="selector-toolbar">
        <div className="selector-group">
          <div className="selector-icon">
            <i className="bi bi-person-badge" />
          </div>
          <span className="selector-label">Aluno</span>
          <div className="selector-select-wrap">
            <select
              className="form-select"
              value={selectedUsuarioId}
              onChange={e => setSelectedUsuarioId(e.target.value)}
            >
              <option value="">
                {alunosSomente.length === 0
                  ? 'Nenhum aluno cadastrado'
                  : 'Selecione o aluno para ver seus certificados'}
              </option>
              {alunosSomente.map(u => (
                <option key={u.id} value={u.id}>{u.nome}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ── Galeria de Conquistas ── */}
      {selectedUsuarioId && (
        <>
          {matriculasDoAluno.length === 0 ? (
            <div className="certs-grid">
              <div className="certs-empty">
                <div style={{ fontSize: '2rem', marginBottom: '0.75rem', opacity: 0.3 }}>🎓</div>
                Este usuário não está matriculado em nenhum curso ainda.
              </div>
            </div>
          ) : (
            <div className="certs-grid">
              {matriculasDoAluno.map(m => {
                const curso = cursos.find(c => c.id === m.idCurso)
                if (!curso) return null
                const { concluidas, total, pct } = calcularProgresso(selectedUsuarioId, curso.id)
                const cert    = certDoUsuarioCurso(selectedUsuarioId, curso.id)
                const barClass = cert ? 'gold' : pct === 100 ? 'success' : 'indigo'

                return (
                  <div key={m.id} className="bento-card cert-card">
                    {/* Cabeçalho */}
                    <div className="cert-card-top">
                      <div style={{ minWidth: 0 }}>
                        <h3 className="cert-card-title">{curso.titulo}</h3>
                        <span className={`badge ${nivelBadge[curso.nivel] ?? 'badge-ghost'}`}>
                          {curso.nivel}
                        </span>
                      </div>
                      {cert ? (
                        <span className="cert-issued-icon" title="Certificado emitido">
                          <i className="bi bi-award-fill" style={{ fontSize: 22 }} />
                        </span>
                      ) : pct === 100 ? (
                        <span className="cert-complete-icon" title="Pronto para emitir">
                          <i className="bi bi-check-circle" style={{ fontSize: 20 }} />
                        </span>
                      ) : null}
                    </div>

                    {/* Progresso */}
                    <div className="cert-prog-wrap">
                      <div className="cert-prog-meta">
                        <span>{concluidas} de {total} aulas concluídas</span>
                        <span className={`pct${pct === 100 ? ' done' : ''}`}>{pct}%</span>
                      </div>
                      <div className="cert-prog-bar">
                        <div className={`cert-prog-fill ${barClass}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>

                    {cert && (
                      <div className="cert-issued-date">
                        <i className="bi bi-calendar3" style={{ fontSize: 11 }} />
                        Emitido em {cert.dataEmissao}
                      </div>
                    )}

                    {/* Ação */}
                    <div className="cert-card-footer">
                      {cert ? (
                        <div className="d-flex gap-2">
                          <button
                            className="btn btn-primary btn-sm flex-fill"
                            onClick={() => visualizarDiploma(cert)}
                          >
                            Ver Diploma
                          </button>
                          <button
                            className="btn btn-icon"
                            title="Remover certificado"
                            style={{ color: 'var(--text-3)' }}
                            onClick={() => handleDeletar(cert.id)}
                          >
                            <i className="bi bi-trash3" style={{ fontSize: 14 }} />
                          </button>
                        </div>
                      ) : pct === 100 ? (
                        <button
                          className="btn btn-success btn-sm w-100"
                          onClick={() => emitirCertificado(curso.id)}
                        >
                          Emitir Certificado
                        </button>
                      ) : (
                        <button className="btn btn-ghost btn-sm w-100" disabled style={{ cursor: 'default', opacity: 0.45 }}>
                          <i className="bi bi-clock me-1" />Em andamento
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}

      {/* ── Verificar Certificado ── */}
      <div className="bento-card" style={{ padding: '1.5rem', marginTop: '2rem' }}>
        <h2 className="section-title" style={{ marginBottom: '1rem' }}>
          <i className="bi bi-shield-check me-2" style={{ fontSize: 15 }} />
          Verificar Certificado
        </h2>
        <div className="d-flex gap-2 align-items-center">
          <input
            type="text"
            className="form-control"
            placeholder="Ex: CERT-A1B2C3D4"
            value={codigoBusca}
            onChange={e => { setCodigoBusca(e.target.value); setResultadoBusca(null) }}
            onKeyDown={e => e.key === 'Enter' && handleVerificar()}
            style={{ maxWidth: 320 }}
          />
          <button className="btn btn-primary" onClick={handleVerificar}>
            <i className="bi bi-search me-1" />Verificar
          </button>
        </div>
        {resultadoBusca === 'nao_encontrado' && (
          <div className="alert alert-danger mt-3 mb-0">
            <i className="bi bi-shield-x me-2" />
            Certificado não encontrado. Verifique o código digitado.
          </div>
        )}
        {resultadoBusca && resultadoBusca !== 'nao_encontrado' && (
          <div className="alert alert-success mt-3 mb-0">
            <i className="bi bi-shield-fill-check me-2" />
            <strong>Certificado válido!</strong>
            {' — '}
            Aluno: <strong>{usuarios.find(u => u.id === resultadoBusca.idUsuario)?.nome ?? '—'}</strong>
            {resultadoBusca.idCurso && (
              <> · Curso: <strong>{cursos.find(c => c.id === resultadoBusca.idCurso)?.titulo ?? '—'}</strong></>
            )}
            {' · '}Emitido em: <strong>{resultadoBusca.dataEmissao}</strong>
          </div>
        )}
      </div>
      {diplomaAberto && diplomaInfo && (
        <div
          className="modal show"
          style={{ display: 'block', background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)' }}
          onClick={() => setDiplomaAberto(false)}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered" onClick={e => e.stopPropagation()}>
            <div className="modal-content diploma-modal-content">
              <div className="modal-body p-0">
                <div className="diploma-wrapper">
                  <div className="area-diploma">
                    <div className="diploma-corner-bl" />
                    <div className="diploma-corner-br" />

                    {/* Selo */}
                    <svg xmlns="http://www.w3.org/2000/svg" width="52" height="52" viewBox="0 0 24 24"
                      fill="none" stroke="#6366f1" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                      <path d="m9 12 2 2 4-4"/>
                    </svg>

                    <div className="diploma-brand">CursosOnline · Plataforma de Ensino</div>
                    <h2 className="diploma-heading">Certificado de Conclusão</h2>
                    <div className="diploma-divider" />

                    <p className="diploma-certifies">Certificamos que</p>
                    <div className="diploma-aluno">{diplomaInfo.nomeAluno}</div>
                    <p className="diploma-concluded">concluiu com êxito o curso</p>
                    <div className="diploma-curso">{diplomaInfo.tituloCurso}</div>

                    <div className="diploma-footer">
                      <div className="diploma-footer-group">
                        <div className="diploma-footer-label">Data de Emissão</div>
                        <div className="diploma-data">{diplomaInfo.dataEmissao}</div>
                      </div>
                      <div className="diploma-footer-group" style={{ textAlign: 'center' }}>
                        <div className="diploma-footer-label">Desenvolvido por</div>
                        <div className="diploma-data">Rodrigo Vieira</div>
                      </div>
                      <div className="diploma-footer-group">
                        <div className="diploma-footer-label">Código de Verificação</div>
                        <div className="diploma-codigo">{diplomaInfo.codigo}</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="diploma-actions">
                  <button className="btn btn-ghost flex-fill" onClick={() => window.print()}>
                    <i className="bi bi-printer me-1" />Imprimir Diploma
                  </button>
                  <button className="btn btn-primary flex-fill" onClick={() => setDiplomaAberto(false)}>
                    Fechar
                  </button>
                </div>
              </div>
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

export default CertificadoPage
