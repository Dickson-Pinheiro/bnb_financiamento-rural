import { useEffect, useState } from 'react'
import { api } from '../services/api'
import type { ChecklistItem, Comentario, Projeto, AuthUser } from '../types'

export default function ChecklistModal({ projetoId, onClose }: { projetoId: string; onClose: () => void }) {
  const [projeto, setProjeto] = useState<Projeto | null>(null)
  const [itens, setItens] = useState<ChecklistItem[]>([])
  const [comentarios, setComentarios] = useState<Comentario[]>([])
  const [novoComentario, setNovoComentario] = useState('')
  const [savingComment, setSavingComment] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [loadingSave, setLoadingSave] = useState(false)
  const [novoItemNome, setNovoItemNome] = useState('')
  const [creatingItem, setCreatingItem] = useState(false)
  const [loadingInitial, setLoadingInitial] = useState(false)
  
  // Tokens de UI inspirados no guideline do layout
  const UI = {
    text: '#091E42',
    muted: '#5E6C84',
    border: '#DFE1E6',
    bgSoft: '#FAFBFC',
  }
  
  function formatComentarioDate(val: unknown): string {
    if (!val) return ''
    const d = new Date(String(val))
    if (isNaN(d.getTime())) return String(val)
    return d.toLocaleString('pt-BR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  function sortByCriadoEmAsc(a: Comentario, b: Comentario): number {
    const ta = Date.parse(String(a['criado em']))
    const tb = Date.parse(String(b['criado em']))
    if (!Number.isNaN(ta) && !Number.isNaN(tb)) return ta - tb
    return String(a['criado em']).localeCompare(String(b['criado em']))
  }


  useEffect(() => {
    let mounted = true
    ;(async () => {
      setLoadingInitial(true)
      const [proj, list, cmts] = await Promise.all([
        api.getProjeto(projetoId),
        api.getChecklist(projetoId),
        api.listComentarios(projetoId),
      ])
      if (!mounted) return
      setProjeto(proj)
      setItens(list || [])
      const listSorted = Array.isArray(cmts) ? [...cmts].sort(sortByCriadoEmAsc) : []
      setComentarios(listSorted)
      setDirty(false)
      setLoadingInitial(false)
    })()
    return () => { mounted = false }
  }, [projetoId])

  function toggleLocal(idx: number) {
    const item = itens[idx]
    const novoStatus = item.status === 'entregue' ? 'pendente' : 'entregue'
    setItens((prev) => prev.map((i, iidx) => (iidx === idx ? { ...i, status: novoStatus } : i)))
    setDirty(true)
  }

  async function salvarTudo() {
    if (!projetoId || !itens.length) return
    try {
      setLoadingSave(true)
      await api.bulkUpdateChecklistItems(
        projetoId,
        itens.map((i) => ({ id: i.id, status: i.status, observacao: i.observacao }))
      )
      const refreshed = await api.getChecklist(projetoId)
      setItens(refreshed || [])
      setDirty(false)
    } catch (e) {
      console.error('Falha ao salvar checklist em lote (modal)', e)
    } finally {
      setLoadingSave(false)
    }
  }

  async function addNovoItem() {
    const nome = novoItemNome.trim()
    if (!projetoId || !nome) return
    setCreatingItem(true)
    try {
      const created = await api.createChecklistItem(projetoId, nome)
      if (created) {
        setItens((prev) => [...prev, created])
        setNovoItemNome('')
      }
    } catch (e) {
      console.error('Falha ao criar item do checklist (modal)', e)
    } finally {
      setCreatingItem(false)
    }
  }

  async function addComentario() {
    const texto = novoComentario.trim()
    if (!texto) return
    const raw = typeof window !== 'undefined' ? localStorage.getItem('auth_user') : null
    const user: AuthUser | null = raw ? (() => { try { return JSON.parse(raw) } catch { return null } })() : null
    if (!user) return
    setSavingComment(true)
    try {
      const created = await api.createComentario(projetoId, user.id, texto, user.nome)
      if (created) {
        setComentarios((prev) => {
          const next = [...prev, created]
          return next.sort(sortByCriadoEmAsc)
        })
        setNovoComentario('')
      }
    } finally {
      setSavingComment(false)
    }
  }


  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
      <div className="card" style={{ maxWidth: 820, width: '100%', margin: 12, maxHeight: '85vh', overflowY: 'auto', fontSize: 13, lineHeight: 1.4, color: UI.text, border: `1px solid ${UI.border}`, borderRadius: 6 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, background: 'white', paddingTop: 6, paddingBottom: 6, borderBottom: `1px solid ${UI.border}` }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Checklist do Projeto</h3>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              className="btn btn-primary"
              onClick={salvarTudo}
              disabled={!dirty || loadingSave}
              title="Salva alterações de status e observações"
              style={{ padding: '4px 8px', fontSize: 12, borderRadius: 4 }}
            >
              {loadingSave ? 'Salvando...' : 'Salvar'}
            </button>
            <button className="btn btn-secondary" onClick={onClose} style={{ padding: '4px 8px', fontSize: 12, borderRadius: 4 }}>Fechar</button>
          </div>
        </div>
        {loadingInitial ? (
          <div style={{ marginTop: 6, display: 'grid', gap: 6 }}>
            <div className="skeleton" style={{ width: '40%', height: 12, borderRadius: 6 }} />
            <div className="skeleton" style={{ width: '30%', height: 12, borderRadius: 6 }} />
            <div className="skeleton" style={{ width: '20%', height: 12, borderRadius: 6 }} />
          </div>
        ) : projeto ? (
          <div style={{ marginTop: 6, display: 'grid', gap: 3 }}>
            <small style={{ fontSize: 12, color: UI.muted }}><strong>Cliente:</strong> {projeto.cliente_nome}</small>
            <small style={{ fontSize: 12, color: UI.muted }}><strong>Protocolo:</strong> {projeto.protocolo}</small>
            <small style={{ fontSize: 12, color: UI.muted }}><strong>Etapa:</strong> {projeto.etapa_kanban}</small>
          </div>
        ) : null}
        <div style={{ marginTop: 10, display: 'grid', gap: 8 }}>
          <div>
            <div style={{ marginTop: 8, borderTop: `1px solid ${UI.border}` }} />
            <h4 style={{ margin: '6px 0', fontSize: 12, fontWeight: 600, color: UI.muted, letterSpacing: 0.2, textTransform: 'uppercase' }}>Itens do Checklist</h4>
            <div className="card" style={{ display: 'flex', gap: 6, alignItems: 'center', padding: 8, borderRadius: 6, border: `1px solid ${UI.border}` }}>
              <input
                className="input"
                placeholder="Novo item do checklist"
                value={novoItemNome}
                onChange={(e) => setNovoItemNome(e.target.value)}
                style={{ fontSize: 13, padding: '6px 8px', height: 28, border: `1px solid ${UI.border}`, borderRadius: 4, flex: 1 }}
              />
              <button
                className="btn"
                onClick={addNovoItem}
                disabled={creatingItem || !novoItemNome.trim()}
                style={{ padding: '4px 8px', fontSize: 12, borderRadius: 4 }}
              >
                {creatingItem ? 'Adicionando...' : 'Adicionar'}
              </button>
            </div>
            {loadingInitial ? (
              <ul style={{ display: 'grid', gap: 6 }}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <li key={i} className="card" style={{ padding: 6, borderRadius: 6, border: `1px solid ${UI.border}`, background: UI.bgSoft }}>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 4 }}>
                      <div className="skeleton" style={{ width: 18, height: 18, borderRadius: 4 }} />
                      <div className="skeleton" style={{ width: '40%', height: 12, borderRadius: 6 }} />
                      <div className="skeleton" style={{ width: 64, height: 10, borderRadius: 6 }} />
                    </div>
                    <div className="skeleton" style={{ width: '60%', height: 10, borderRadius: 6 }} />
                  </li>
                ))}
              </ul>
            ) : (
              <ul style={{ display: 'grid', gap: 6 }}>
                {itens.map((i, idx) => (
                  <li key={i.id} className="card" style={{ padding: 6, borderRadius: 6, border: `1px solid ${UI.border}`, background: UI.bgSoft }}>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <input type="checkbox" checked={i.status === 'entregue'} onChange={() => toggleLocal(idx)} />
                      <span style={{ flex: 1 }}>{i.documento_nome}</span>
                      <small style={{ color: UI.muted, fontSize: 12 }}>{i.status}</small>
                    </div>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 4 }}>
                      <input
                        className="input"
                        placeholder="Observação"
                        value={i.observacao || ''}
                        onChange={(e) => {
                          const val = e.target.value
                          setItens((prev) => prev.map((it, iidx) => (iidx === idx ? { ...it, observacao: val } : it)))
                          setDirty(true)
                        }}
                        style={{ fontSize: 13, padding: '6px 8px', height: 28, border: `1px solid ${UI.border}`, borderRadius: 4 }}
                      />
                    </div>
                  </li>
                ))}
                {itens.length === 0 && <li className="card">Nenhum item encontrado.</li>}
              </ul>
            )}
          </div>
          <div>
            <div style={{ marginTop: 8, borderTop: `1px solid ${UI.border}` }} />
            <h4 style={{ margin: '6px 0', fontSize: 12, fontWeight: 600, color: UI.muted, letterSpacing: 0.2, textTransform: 'uppercase' }}>Comentários</h4>
            {loadingInitial ? (
              <ul style={{ marginTop: 0, display: 'grid', gap: 6 }}>
                {Array.from({ length: 3 }).map((_, i) => (
                  <li key={i} className="card" style={{ padding: 8, borderRadius: 6, border: `1px solid ${UI.border}`, background: UI.bgSoft }}>
                    <div className="skeleton" style={{ width: '30%', height: 12, borderRadius: 6, marginBottom: 6 }} />
                    <div className="skeleton" style={{ width: '80%', height: 10, borderRadius: 6 }} />
                  </li>
                ))}
              </ul>
            ) : (
              <ul style={{ marginTop: 0, display: 'grid', gap: 6 }}>
                {comentarios.map((c) => (
                  <li key={c.id} className="card" style={{ padding: 8, borderRadius: 6, border: `1px solid ${UI.border}`, background: UI.bgSoft }}>
                    <div style={{ display: 'grid', gap: 4 }}>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                        <strong style={{ fontWeight: 600, fontSize: 13 }}>{c.usuario_nome || `usuário ${c.usuario_id}`}</strong>
                        <small style={{ color: UI.muted, fontSize: 12 }}>{formatComentarioDate(c['criado em'])}</small>
                      </div>
                      <div style={{ whiteSpace: 'pre-wrap', fontSize: 13 }}>{c.texto}</div>
                    </div>
                  </li>
                ))}
                {comentarios.length === 0 && <li className="card">Sem comentários ainda.</li>}
              </ul>
            )}
            <div className="card" style={{ display: 'grid', gap: 6, marginTop: 6, padding: 8, borderRadius: 6, border: `1px solid ${UI.border}` }}>
              <textarea
                className="input"
                rows={3}
                placeholder="Escreva um comentário"
                value={novoComentario}
                onChange={(e) => setNovoComentario(e.target.value)}
                disabled={savingComment}
                style={{ width: '100%', resize: 'vertical', fontFamily: 'inherit', fontSize: 13, padding: '6px 8px', lineHeight: 1.35, border: `1px solid ${UI.border}`, borderRadius: 4 }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button className="btn" onClick={addComentario} disabled={savingComment} style={{ padding: '4px 8px', fontSize: 12, borderRadius: 4 }}>
                  {savingComment ? 'Salvando...' : 'Adicionar Comentário'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}