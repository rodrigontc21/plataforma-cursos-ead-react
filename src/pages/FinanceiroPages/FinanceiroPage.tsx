import { useEffect, useState } from 'react'
import { z } from 'zod'
import { v4 as uuidv4 } from 'uuid'
import { Plano } from '../../models/Plano'
import { Assinatura } from '../../models/Assinatura'
import { Pagamento } from '../../models/Pagamento'
import { Usuario } from '../../models/Usuario'
import { getPlanos, createPlano, deletePlano } from '../../services/planoService'
import { getAssinaturas, createAssinatura, deleteAssinatura } from '../../services/assinaturaService'
import { getPagamentos, createPagamento, deletePagamento } from '../../services/pagamentoService'
import { getUsuarios } from '../../services/usuarioService'
import { useToast } from '../../components/Toast/Toast'
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog'

// SCHEMA ZOD — Plano
const planoSchema = z.object({
  nome:         z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
  descricao:    z.string(),
  preco:        z.coerce.number().min(0.01, 'Preço deve ser maior que zero'),
  duracaoMeses: z.coerce.number().min(1, 'Duração mínima é 1 mês'),
})

type PlanoForm    = z.infer<typeof planoSchema>
type FormErrors<T> = Partial<Record<keyof T, string>>

const planoInicial: PlanoForm = { nome: '', descricao: '', preco: 0, duracaoMeses: 1 }

type Metodo = 'PIX' | 'Cartão' | 'Boleto'

const gerarTxn = () => 'TXN-' + uuidv4().replace(/-/g, '').substring(0, 8).toUpperCase()

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

const metodoCor: Record<Metodo, string>  = { PIX: 'bg-success', Cartão: 'bg-primary', Boleto: 'bg-warning' }
const metodoIcon: Record<Metodo, string> = { PIX: 'bi-qr-code', Cartão: 'bi-credit-card', Boleto: 'bi-upc' }

const BARCODE_PATTERN = [1,3,1,2,3,1,1,2,1,3,2,1,1,3,1,2,1,3,1,1,2,3,1,1,2,1,3,2,1,1,
                         3,1,2,1,1,3,2,1,3,1,1,2,1,1,3,2,1,3,1,1,2,3,1,1,2,1,3,1,2,1]

// PÁGINA
function FinanceiroPage() {
  const { mostrarToast } = useToast()

  const [planos,      setPlanos]      = useState<Plano[]>([])
  const [assinaturas, setAssinaturas] = useState<Assinatura[]>([])
  const [pagamentos,  setPagamentos]  = useState<Pagamento[]>([])
  const [usuarios,    setUsuarios]    = useState<Usuario[]>([])

  /* seleção */
  const [selectedUsuarioId, setSelectedUsuarioId] = useState<string>('')

  /* modal novo plano */
  const [modalPlanoAberto, setModalPlanoAberto] = useState(false)
  const [planoForm,        setPlanoForm]        = useState<PlanoForm>(planoInicial)
  const [planoErros,       setPlanoErros]       = useState<FormErrors<PlanoForm>>({})

  /* modal pagamento */
  const [modalPagAberto,  setModalPagAberto]  = useState(false)
  const [planoParaPagar,  setPlanoParaPagar]  = useState<Plano | null>(null)
  const [metodo,          setMetodo]          = useState<Metodo>('PIX')
  /* campos cartão (visuais) */
  const [cardNumero,   setCardNumero]   = useState('')
  const [cardNome,     setCardNome]     = useState('')
  const [cardValidade, setCardValidade] = useState('')
  const [cardCvv,      setCardCvv]      = useState('')

  /* confirm */
  const [confirmAberto, setConfirmAberto] = useState(false)
  const [confirmMsg,    setConfirmMsg]    = useState('')
  const [onConfirmar,   setOnConfirmar]   = useState<() => void>(() => {})

  const carregar = async () => {
    const [pl, ass, pag, usr] = await Promise.all([
      getPlanos(), getAssinaturas(), getPagamentos(), getUsuarios(),
    ])
    setPlanos(pl)
    setAssinaturas(ass)
    setPagamentos(pag)
    setUsuarios(usr)
  }

  useEffect(() => { carregar() }, [])

  const abrirConfirm = (msg: string, fn: () => void) => {
    setConfirmMsg(msg)
    setOnConfirmar(() => fn)
    setConfirmAberto(true)
  }

  /* ── Helpers ── */
  const nomePlano  = (id: string) => planos.find(p => p.id === id)?.nome ?? '—'
  const nomeUsuario = (id: string) => usuarios.find(u => u.id === id)?.nome ?? '—'

  const assinaturaAtivaParaPlano = (idUsuario: string, idPlano: string) =>
    assinaturas.find(
      a => a.idUsuario === idUsuario &&
           a.idPlano === idPlano &&
           a.status === 'ativa' &&
           new Date(a.dataFim) >= new Date()
    ) ?? null

  /* ── PLANO ── */
  const handlePlanoChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setPlanoForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
    setPlanoErros(prev => ({ ...prev, [e.target.name]: undefined }))
  }

  const handlePlanoSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const result = planoSchema.safeParse(planoForm)
    if (!result.success) {
      const errs: FormErrors<PlanoForm> = {}
      result.error.issues.forEach(err => {
        const f = err.path[0] as keyof PlanoForm
        if (!errs[f]) errs[f] = err.message
      })
      setPlanoErros(errs)
      return
    }
    await createPlano({ id: uuidv4(), ...planoForm })
    mostrarToast('Plano cadastrado!', 'sucesso')
    setPlanoForm(planoInicial)
    setPlanoErros({})
    setModalPlanoAberto(false)
    carregar()
  }

  const handlePlanoDeletar = (id: string) =>
    abrirConfirm('Excluir este plano? As assinaturas e pagamentos vinculados também serão removidos.', async () => {
      const assinsDoPlan = assinaturas.filter(a => a.idPlano === id)
      await Promise.all(assinsDoPlan.flatMap(a =>
        pagamentos.filter(p => p.idAssinatura === a.id).map(p => deletePagamento(p.id))
      ))
      await Promise.all(assinsDoPlan.map(a => deleteAssinatura(a.id)))
      await deletePlano(id)
      mostrarToast('Plano removido.', 'aviso')
      setConfirmAberto(false)
      carregar()
    })

  /* ── PAGAMENTO / ASSINATURA ── */
  const abrirModalPag = (plano: Plano) => {
    setPlanoParaPagar(plano)
    setMetodo('PIX')
    setCardNumero(''); setCardNome(''); setCardValidade(''); setCardCvv('')
    setModalPagAberto(true)
  }

  const confirmarPagamento = async () => {
    if (!planoParaPagar || !selectedUsuarioId) return
    const inicio = new Date()
    const fim    = new Date(inicio)
    fim.setMonth(fim.getMonth() + planoParaPagar.duracaoMeses)

    const novaAss = await createAssinatura({
      id:         uuidv4(),
      idUsuario:  selectedUsuarioId,
      idPlano:    planoParaPagar.id,
      dataInicio: inicio.toISOString().substring(0, 10),
      dataFim:    fim.toISOString().substring(0, 10),
      status:     'ativa',
    })

    await createPagamento({
      id:              uuidv4(),
      idAssinatura:    novaAss.id,
      valor:           planoParaPagar.preco,
      dataPagamento:   inicio.toISOString(),
      metodoPagamento: metodo,
      idTransacao:     gerarTxn(),
    })

    mostrarToast('Assinatura ativada com sucesso!', 'sucesso')
    setModalPagAberto(false)
    carregar()
  }

  const cancelarAssinatura = (idAss: string) =>
    abrirConfirm('Cancelar esta assinatura? O pagamento vinculado também será removido.', async () => {
      const pag = pagamentos.find(p => p.idAssinatura === idAss)
      if (pag) await deletePagamento(pag.id)
      await deleteAssinatura(idAss)
      mostrarToast('Assinatura cancelada.', 'aviso')
      setConfirmAberto(false)
      carregar()
    })

  /* ── Boleto code ── */
  const codigoBoleto = planoParaPagar
    ? `3474 81234 5678 0000 0 1234 5678 9012 3 6800 0000 ${Math.round(planoParaPagar.preco * 100).toString().padStart(10, '0')}`
    : ''
  const vencBoleto = (() => { const d = new Date(); d.setDate(d.getDate() + 3); return d.toLocaleDateString('pt-BR') })()

  /* ── Dados do usuário selecionado ── */
  const usuarioAtual      = usuarios.find(u => u.id === selectedUsuarioId) ?? null
  const assDoUsuario      = assinaturas.filter(a => a.idUsuario === selectedUsuarioId)
  const inicioPag         = planoParaPagar ? new Date() : null
  const fimPag            = planoParaPagar && inicioPag
    ? (() => { const d = new Date(inicioPag); d.setMonth(d.getMonth() + planoParaPagar.duracaoMeses); return d })()
    : null

  // RENDER
  return (
    <>
      {/* ── Header ── */}
      <header className="page-header">
        <h1 className="page-title">Gestão Financeira</h1>
        <p className="page-subtitle">Gerencie planos, assinaturas e pagamentos.</p>
      </header>
      <div className="fin-grid">

        {/* ── Coluna esquerda: Planos ── */}
        <div className="table-card">
          <div className="p-3 border-bottom d-flex align-items-center justify-content-between">
            <div className="d-flex align-items-center gap-2">
              <i className="bi bi-tags" style={{ fontSize: 15, color: 'var(--text-2)' }} />
              <span className="fw-semibold" style={{ fontSize: '0.875rem' }}>Planos</span>
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => { setPlanoForm(planoInicial); setPlanoErros({}); setModalPlanoAberto(true) }}>
              <i className="bi bi-plus-lg me-1" />Novo Plano
            </button>
          </div>
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th className="ps-4">Nome</th>
                  <th className="text-center">Preço</th>
                  <th className="text-center">Duração</th>
                  <th className="text-center pe-4">Ações</th>
                </tr>
              </thead>
              <tbody>
                {planos.length === 0 ? (
                  <tr><td colSpan={4} className="text-center py-4 text-muted">Nenhum plano cadastrado.</td></tr>
                ) : planos.map(p => (
                  <tr key={p.id}>
                    <td className="ps-4">
                      <div className="fw-bold">{p.nome}</div>
                      {p.descricao && (
                        <div className="text-muted small" style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {p.descricao}
                        </div>
                      )}
                    </td>
                    <td className="text-center fw-bold" style={{ color: '#4ade80' }}>{brl(p.preco)}</td>
                    <td className="text-center">
                      <span className="badge bg-secondary">{p.duracaoMeses} {p.duracaoMeses === 1 ? 'mês' : 'meses'}</span>
                    </td>
                    <td className="text-center pe-4">
                      <button
                        className="btn btn-sm btn-outline-danger border-0"
                        title="Remover plano"
                        onClick={() => handlePlanoDeletar(p.id)}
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

        {/* ── Coluna direita: Simulador ── */}
        <div className="table-card">
          <div className="p-3 border-bottom d-flex align-items-center gap-2">
            <i className="bi bi-person-check" style={{ fontSize: 15, color: 'var(--text-2)' }} />
            <span className="fw-semibold" style={{ fontSize: '0.875rem' }}>Simulador de Assinatura</span>
          </div>
          <div className="fin-selector">
            <div className="fin-selector-inner">
              <i className="bi bi-person" />
              <select
                value={selectedUsuarioId}
                onChange={e => setSelectedUsuarioId(e.target.value)}
              >
                <option value="">Selecione um aluno</option>
                {usuarios.filter(u => u.perfil === 'aluno').map(u => (
                  <option key={u.id} value={u.id}>{u.nome}</option>
                ))}
              </select>
            </div>
          </div>

          {!selectedUsuarioId ? (
            <div className="sim-empty">Selecione um usuário para ver os planos disponíveis.</div>
          ) : planos.length === 0 ? (
            <div className="sim-empty">Nenhum plano cadastrado ainda.</div>
          ) : (
            <div className="plan-sim-grid">
              {planos.map(p => {
                const ass = assinaturaAtivaParaPlano(selectedUsuarioId, p.id)
                return (
                  <div key={p.id} className="plan-sim-card">
                    <div className="plan-sim-name">{p.nome}</div>
                    <div className="plan-sim-price">{brl(p.preco)}</div>
                    <div className="plan-sim-duration">{p.duracaoMeses} {p.duracaoMeses === 1 ? 'mês' : 'meses'}</div>
                    {p.descricao && <div className="plan-sim-desc">{p.descricao}</div>}
                    {ass ? (
                      <div className="plan-sim-active">
                        <i className="bi bi-check-circle-fill" />
                        Ativo até {ass.dataFim}
                      </div>
                    ) : (
                      <button className="plan-sim-btn" onClick={() => abrirModalPag(p)}>
                        <i className="bi bi-cart-plus me-1" />Assinar
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── Histórico de Assinaturas ── */}
      {selectedUsuarioId && usuarioAtual && (
        <div>
          <div className="hist-header">
            <i className="bi bi-receipt" />
            <span className="hist-label">
              Histórico de: <em className="hist-name">{usuarioAtual.nome}</em>
            </span>
          </div>

          {assDoUsuario.length === 0 ? (
            <div className="table-card p-4 text-center text-muted small">Nenhuma assinatura encontrada.</div>
          ) : (
            <div className="table-card">
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead>
                    <tr>
                      <th className="ps-4">Plano</th>
                      <th>Início</th>
                      <th>Vencimento</th>
                      <th className="text-center">Status</th>
                      <th>Pagamento</th>
                      <th className="text-end">Valor</th>
                      <th className="text-center pe-4">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assDoUsuario.map(a => {
                      const pag    = pagamentos.find(p => p.idAssinatura === a.id)
                      const ativa  = a.status === 'ativa' && new Date(a.dataFim) >= new Date()
                      return (
                        <tr key={a.id}>
                          <td className="ps-4 fw-bold">{nomePlano(a.idPlano)}</td>
                          <td className="text-muted small">{a.dataInicio}</td>
                          <td className="text-muted small">{a.dataFim}</td>
                          <td className="text-center">
                            <span className={`badge ${ativa ? 'bg-success' : 'bg-secondary'}`}>
                              {ativa ? 'Ativa' : a.status === 'cancelada' ? 'Cancelada' : 'Expirada'}
                            </span>
                          </td>
                          <td>
                            {pag ? (
                              <span className={`badge ${metodoCor[pag.metodoPagamento]}`}>
                                <i className={`bi ${metodoIcon[pag.metodoPagamento]} me-1`} />
                                {pag.metodoPagamento}
                              </span>
                            ) : <span className="text-muted small">—</span>}
                          </td>
                          <td className="text-end fw-bold" style={{ color: '#4ade80' }}>
                            {pag ? brl(pag.valor) : '—'}
                          </td>
                          <td className="text-center pe-4">
                            <button
                              className="btn btn-sm btn-outline-danger border-0"
                              title="Cancelar assinatura"
                              onClick={() => cancelarAssinatura(a.id)}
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
      {modalPlanoAberto && (
        <div
          className="modal show"
          style={{ display: 'block', background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
          onClick={() => setModalPlanoAberto(false)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={e => e.stopPropagation()}>
            <div className="modal-content border-0 shadow-lg">
              <div className="modal-header bg-dark text-white border-0">
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-tags-fill me-2 text-warning" />Novo Plano
                </h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setModalPlanoAberto(false)} />
              </div>
              <form onSubmit={handlePlanoSubmit}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">NOME DO PLANO</label>
                    <input type="text" name="nome" className="form-control" placeholder="Ex: Pro Anual"
                      value={planoForm.nome} onChange={handlePlanoChange} />
                    {planoErros.nome && <div className="form-text text-danger">{planoErros.nome}</div>}
                  </div>
                  <div className="row">
                    <div className="col-6 mb-3">
                      <label className="form-label small fw-bold text-muted">PREÇO (R$)</label>
                      <input type="number" name="preco" className="form-control" min="0.01" step="0.01" placeholder="29.90"
                        value={planoForm.preco || ''} onChange={handlePlanoChange} />
                      {planoErros.preco && <div className="form-text text-danger">{planoErros.preco}</div>}
                    </div>
                    <div className="col-6 mb-3">
                      <label className="form-label small fw-bold text-muted">DURAÇÃO (MESES)</label>
                      <input type="number" name="duracaoMeses" className="form-control" min="1"
                        value={planoForm.duracaoMeses} onChange={handlePlanoChange} />
                      {planoErros.duracaoMeses && <div className="form-text text-danger">{planoErros.duracaoMeses}</div>}
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">DESCRIÇÃO (opcional)</label>
                    <textarea name="descricao" className="form-control" rows={2} placeholder="Benefícios do plano..."
                      value={planoForm.descricao} onChange={handlePlanoChange} />
                  </div>
                </div>
                <div className="modal-footer border-0 p-4 pt-0">
                  <button type="submit" className="btn btn-primary w-100 fw-bold py-3">
                    CADASTRAR PLANO
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      {modalPagAberto && planoParaPagar && (
        <div
          className="modal show"
          style={{ display: 'block', background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
          onClick={() => setModalPagAberto(false)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={e => e.stopPropagation()}>
            <div className="modal-content border-0 shadow-lg">
              <div className="modal-header bg-dark text-white border-0">
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-shield-lock-fill me-2 text-success" />Confirmar Pagamento
                </h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setModalPagAberto(false)} />
              </div>
              <div className="modal-body p-4">

                {/* Resumo */}
                <div className="pag-summary">
                  <div className="pag-row">
                    <span className="pag-label">Usuário</span>
                    <span className="pag-val">{nomeUsuario(selectedUsuarioId)}</span>
                  </div>
                  <div className="pag-row">
                    <span className="pag-label">Plano</span>
                    <span className="pag-val">{planoParaPagar.nome}</span>
                  </div>
                  <div className="pag-row">
                    <span className="pag-label">Período</span>
                    <span className="pag-val">
                      {inicioPag?.toLocaleDateString('pt-BR')} → {fimPag?.toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                  <div className="pag-row pag-total">
                    <span className="pag-label">Total</span>
                    <span className="pag-val">{brl(planoParaPagar.preco)}</span>
                  </div>
                </div>

                {/* Método */}
                <label className="form-label small fw-bold text-muted d-block mb-2">MÉTODO DE PAGAMENTO</label>
                <div className="pay-methods mb-0">
                  {(['PIX', 'Cartão', 'Boleto'] as Metodo[]).map(m => (
                    <button
                      key={m}
                      type="button"
                      className={`btn-met${metodo === m ? ' active' : ''}`}
                      onClick={() => setMetodo(m)}
                    >
                      <i className={`bi ${metodoIcon[m]}`} />
                      {m}
                    </button>
                  ))}
                </div>

                {/* Detalhe do método */}
                {metodo === 'PIX' && (
                  <div className="pix-box">
                    <div style={{ width: 100, height: 100, background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <i className="bi bi-qr-code" style={{ fontSize: 52, color: 'var(--indigo)' }} />
                    </div>
                    <div className="pix-info">
                      <div className="pix-label">Chave PIX</div>
                      <div className="pix-key">contato@plataforma.com</div>
                      <div className="pix-label mt-2">Tipo</div>
                      <div className="pix-key" style={{ fontSize: '0.78rem' }}>E-mail</div>
                      <div className="pix-timer mt-2">
                        <i className="bi bi-clock me-1" />Válido por 30 minutos
                      </div>
                    </div>
                  </div>
                )}

                {metodo === 'Cartão' && (
                  <div className="d-flex flex-column gap-2 mt-3">
                    <div>
                      <label className="form-label small fw-bold text-muted">NÚMERO DO CARTÃO</label>
                      <input type="text" className="form-control" placeholder="0000 0000 0000 0000"
                        maxLength={19} value={cardNumero}
                        onChange={e => {
                          const v = e.target.value.replace(/\D/g, '').substring(0, 16)
                          setCardNumero(v.replace(/(.{4})/g, '$1 ').trim())
                        }} />
                    </div>
                    <div>
                      <label className="form-label small fw-bold text-muted">NOME NO CARTÃO</label>
                      <input type="text" className="form-control" placeholder="NOME SOBRENOME"
                        style={{ textTransform: 'uppercase' }} value={cardNome}
                        onChange={e => setCardNome(e.target.value.toUpperCase())} />
                    </div>
                    <div className="row g-2">
                      <div className="col-6">
                        <label className="form-label small fw-bold text-muted">VALIDADE</label>
                        <input type="text" className="form-control" placeholder="MM/AA"
                          maxLength={5} value={cardValidade}
                          onChange={e => {
                            let v = e.target.value.replace(/\D/g, '').substring(0, 4)
                            if (v.length >= 3) v = v.substring(0, 2) + '/' + v.substring(2)
                            setCardValidade(v)
                          }} />
                      </div>
                      <div className="col-6">
                        <label className="form-label small fw-bold text-muted">CVV</label>
                        <input type="text" className="form-control" placeholder="000"
                          maxLength={3} value={cardCvv}
                          onChange={e => setCardCvv(e.target.value.replace(/\D/g, ''))} />
                      </div>
                    </div>
                  </div>
                )}

                {metodo === 'Boleto' && (
                  <div className="boleto-box">
                    <div className="pix-label">Código de Barras</div>
                    <div className="boleto-barcode">
                      {BARCODE_PATTERN.map((w, i) => (
                        <span key={i} style={{ flex: w, opacity: i % 2 === 0 ? 1 : 0.08 }} />
                      ))}
                    </div>
                    <div className="boleto-code">{codigoBoleto}</div>
                    <div className="d-flex justify-content-between align-items-center mt-2">
                      <span className="pix-label">Vencimento</span>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-1)', fontWeight: 600 }}>{vencBoleto}</span>
                    </div>
                    <div className="text-muted small mt-2" style={{ fontSize: '0.7rem' }}>
                      <i className="bi bi-info-circle me-1" />Pague em qualquer banco ou lotérica até a data de vencimento.
                    </div>
                  </div>
                )}

              </div>
              <div className="modal-footer border-0 p-4 pt-0">
                <button className="btn btn-primary w-100 fw-bold py-3" onClick={confirmarPagamento}>
                  <i className="bi bi-lock-fill me-2" />CONFIRMAR PAGAMENTO
                </button>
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

export default FinanceiroPage
