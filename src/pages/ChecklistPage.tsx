import { useEffect, useState } from 'react'
import { api } from '../services/api'
import type { Assessoria, ChecklistItem, Projeto } from '../types'
import { useSearchParams } from 'react-router-dom'
import { buildWhatsAppLink } from '../utils/whatsapp'

export default function ChecklistPage() {
  const [searchParams] = useSearchParams()
  const [projetoId, setProjetoId] = useState('')
  const [itens, setItens] = useState<ChecklistItem[]>([])
  const [dirty, setDirty] = useState(false)
  const [loadingSave, setLoadingSave] = useState(false)
  const [assessorias, setAssessorias] = useState<Assessoria[]>([])
  const [projetoInfo, setProjetoInfo] = useState<Projeto | null>(null)
  const [novoItemNome, setNovoItemNome] = useState('')
  const [creatingItem, setCreatingItem] = useState(false)
  const [loadingInitial, setLoadingInitial] = useState(false)

  // Modal de pendências
  const [showPendenciasModal, setShowPendenciasModal] = useState(false)
  const [pendenciasMsg, setPendenciasMsg] = useState('')
  // Página agora apenas exibe e permite editar o checklist do projeto.

  const toggleLocal = (idx: number) => {
    const item = itens[idx]
    const novoStatus = item.status === 'entregue' ? 'pendente' : 'entregue'
    setItens((prev) => prev.map((i, iidx) => (iidx === idx ? { ...i, status: novoStatus } : i)))
    setDirty(true)
  }

  useEffect(() => {
    const pid = searchParams.get('projetoId') || ''
    if (!pid) return
    setProjetoId(pid)
    ;(async () => {
      setLoadingInitial(true)
      const list = await api.getChecklist(pid)
      setItens(list)
      setDirty(false)
      // Carregar dados do projeto e assessorias para uso no modal de pendências
      const [proj, ass] = await Promise.all([api.getProjeto(pid), api.listAssessorias()])
      setProjetoInfo(proj)
      setAssessorias(ass || [])
      setLoadingInitial(false)
    })()
  }, [searchParams])

  const salvarTudo = async () => {
    if (!projetoId || !itens.length) return
    try {
      setLoadingSave(true)
      await api.bulkUpdateChecklistItems(
        projetoId,
        itens.map((i) => ({ id: i.id, status: i.status, observacao: i.observacao }))
      )
      const refreshed = await api.getChecklist(projetoId)
      setItens(refreshed)
      setDirty(false)

      // Se ainda houver itens pendentes, montar mensagem e abrir modal
      const pendentes = refreshed.filter((i) => i.status !== 'entregue')
      if (pendentes.length > 0) {
        // Garantir dados do projeto e assessoria
        const proj = projetoInfo || (await api.getProjeto(projetoId))
        setProjetoInfo(proj || null)
        const assessoria = assessorias.find((a) => a.id === (proj?.assessoria_id || ''))
        const assessoriaNome = assessoria?.nome || proj?.assessoria_id || 'Assessoria'

        // Mapear números 1..9 para emojis 1️⃣..9️⃣ (fallback para "•" se único)
        const numEmoji = (n: number) => {
          const map: Record<number, string> = { 1: '1️⃣', 2: '2️⃣', 3: '3️⃣', 4: '4️⃣', 5: '5️⃣', 6: '6️⃣', 7: '7️⃣', 8: '8️⃣', 9: '9️⃣', 10: '🔟' }
          return map[n] || `${n}.`
        }

        const ocorrencias = pendentes
          .map((p, idx) => `${numEmoji(idx + 1)} *${p.documento_nome}:* ${p.observacao?.trim() || 'pendente'}`)
          .join('\n')

        const msg =
          `⚠️ *Projeto Devolvido* para resolução de pendências, parceiros da _${assessoriaNome}_\n` +
          `👨‍🌾 Cliente: *${proj?.cliente_nome || ''}*\n` +
          `📎 Solicitação: *${proj?.programa || ''}*\n` +
          `📌 Protocolo: *${proj?.protocolo || ''}*\n` +
          `📌 Por gentileza, verificar as seguintes ocorrências:\n` +
          `${ocorrencias}\n` +
          `_${'⚡ O andamento deste projeto depende do envio das pendências pela assessoria. Qualquer atraso impactará diretamente no prazo de análise.'}_`

        setPendenciasMsg(msg)
        setShowPendenciasModal(true)
      }
    } catch (e) {
      // opcional: exibir erro
      console.error('Falha ao salvar checklist em lote', e)
    } finally {
      setLoadingSave(false)
    }
  }

  const addNovoItem = async () => {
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
      console.error('Falha ao criar item do checklist', e)
    } finally {
      setCreatingItem(false)
    }
  }

  return (
    <div className="page">
      <h2>Checklist</h2>
      {!projetoId && (
        <p className="card" style={{ marginTop: 12, padding: 12 }}>
          Selecione um projeto na listagem para visualizar o checklist.
        </p>
      )}

      {projetoId && (
        <div style={{ marginTop: 12, marginBottom: 12, display: 'grid', gap: 8 }}>
          <div className="card" style={{ display: 'flex', gap: 8, alignItems: 'center', padding: 12 }}>
            <input
              className="input"
              placeholder="Novo item do checklist"
              value={novoItemNome}
              onChange={(e) => setNovoItemNome(e.target.value)}
            />
            <button className="btn" onClick={addNovoItem} disabled={creatingItem || !novoItemNome.trim()}>
              {creatingItem ? 'Adicionando...' : 'Adicionar Item'}
            </button>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
          <button
            className="btn btn-primary"
            disabled={!dirty || loadingSave}
            onClick={salvarTudo}
          >
            {loadingSave ? 'Salvando...' : 'Salvar'}
          </button>
          {!dirty && itens.length > 0 && (
            <small style={{ alignSelf: 'center' }}>Nenhuma alteração pendente</small>
          )}
          </div>
        </div>
      )}

      {loadingInitial ? (
        <ul style={{ marginTop: 12 }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <li key={i} className="card" style={{ marginBottom: 8 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
                <div className="skeleton" style={{ width: 18, height: 18, borderRadius: 4 }} />
                <div className="skeleton" style={{ width: '40%', height: 12, borderRadius: 6 }} />
                <div className="skeleton" style={{ width: 64, height: 10, borderRadius: 6 }} />
              </div>
              <div className="skeleton" style={{ width: '60%', height: 10, borderRadius: 6 }} />
            </li>
          ))}
        </ul>
      ) : (
        <ul style={{ marginTop: 12 }}>
          {itens.map((i, idx) => (
            <li key={i.id} className="card" style={{ marginBottom: 8 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
                <input type="checkbox" checked={i.status === 'entregue'} onChange={() => toggleLocal(idx)} />
                <span>{i.documento_nome}</span>
                <small>({i.status})</small>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input className="input" placeholder="Observação" value={i.observacao || ''} onChange={(e) => {
                  const val = e.target.value
                  setItens((prev) => prev.map((it, iidx) => (iidx === idx ? { ...it, observacao: val } : it)))
                  setDirty(true)
                }} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {itens.length === 0 && projetoId && (
        <p className="card" style={{ marginTop: 8, padding: 12 }}>
          Nenhum item encontrado para este projeto.
        </p>
      )}

      {showPendenciasModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="card" style={{ maxWidth: 820, width: '100%', margin: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0 }}>Pendências do Projeto</h3>
              <button className="btn btn-secondary" onClick={() => setShowPendenciasModal(false)}>Fechar</button>
            </div>
            <div style={{ display: 'grid', gap: 12, marginTop: 8 }}>
              <div style={{ background: '#F7F8F9', borderRadius: 8, padding: 12 }}>
                <textarea
                  className="input"
                  readOnly
                  value={pendenciasMsg}
                  rows={10}
                  style={{ width: '100%', minHeight: 220, resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.5 }}
                />
              </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                <button className="btn btn-secondary" style={{ padding: '8px 12px', fontSize: '0.9rem' }} onClick={() => navigator.clipboard.writeText(pendenciasMsg)}>Copiar mensagem</button>
                <a
                  className="btn"
                  style={{ padding: '8px 12px', fontSize: '0.9rem' }}
                  href={buildWhatsAppLink(
                    (assessorias.find((a) => a.id === (projetoInfo?.assessoria_id || ''))?.whatsapp) || projetoInfo?.cliente_whatsapp || '',
                    pendenciasMsg
                  )}
                  target="_blank"
                  rel="noreferrer"
                >
                  Abrir WhatsApp
                </a>
                <button className="btn" style={{ padding: '8px 12px', fontSize: '0.9rem' }} onClick={() => setShowPendenciasModal(false)}>Concluir</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}