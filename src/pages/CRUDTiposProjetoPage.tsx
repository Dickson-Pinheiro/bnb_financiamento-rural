import { useEffect, useMemo, useState } from 'react'
import { api } from '../services/api'
import type { TipoProjeto } from '../types'

export default function CRUDTiposProjetoPage() {
  const [tipos, setTipos] = useState<TipoProjeto[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const refresh = async () => {
    setLoading(true)
    try {
      const res = await api.listTiposProjeto()
      setTipos(res)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { refresh() }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return tipos
    return tipos.filter((t) => String(t.nome || '').toLowerCase().includes(q))
  }, [tipos, query])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const startIdx = (currentPage - 1) * pageSize
  const pageItems = filtered.slice(startIdx, startIdx + pageSize)

  // Cadastro via modal

  return (
    <div className="page">
      <h2>Tipos de Projeto</h2>
      <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <input
          className="input"
          placeholder="Buscar por nome do tipo de projeto"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setPage(1) }}
        />
        <button className="btn" onClick={() => setShowModal(true)}>Cadastrar</button>
      </div>

      {loading ? (
        <ul style={{ marginTop: 12 }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <li key={i} className="card" style={{ marginBottom: 8 }}>
              <div className="skeleton" style={{ width: '40%', height: 14, borderRadius: 6, marginBottom: 6 }} />
              <div className="skeleton" style={{ width: '60%', height: 12, borderRadius: 6 }} />
            </li>
          ))}
        </ul>
      ) : (
        <>
          <ul style={{ marginTop: 12, listStyle: 'none', paddingLeft: 0 }}>
            {pageItems.map((t) => (
              <li key={t.id} className="card" style={{ marginBottom: 8 }}>
                <strong>{t.nome}</strong>
                {t.descricao ? (
                  <div style={{ color: 'var(--text-subtle)', marginTop: 4 }}>{t.descricao}</div>
                ) : null}
              </li>
            ))}
          </ul>
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'space-between' }}>
            <div>
              Página {currentPage} de {totalPages}
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button className="btn btn-secondary" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1}>Anterior</button>
              <button className="btn" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>Próxima</button>
              <select className="input" value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1) }} style={{ width: 100 }}>
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
              </select>
            </div>
          </div>
        </>
      )}

      {showModal && (
        <NovoTipoProjetoModal
          onClose={() => setShowModal(false)}
          onCreated={async () => { await refresh(); setShowModal(false) }}
        />
      )}
    </div>
  )
}

function NovoTipoProjetoModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [step, setStep] = useState<1 | 2>(1)
  const [nome, setNome] = useState('')
  const [descricao, setDescricao] = useState('')
  const [saving, setSaving] = useState(false)

  // Documentos obrigatórios para o tipo de projeto
  const [docs, setDocs] = useState<Array<{ documento_nome: string; descricao?: string }>>([])
  const [docNome, setDocNome] = useState('')
  const [docDesc, setDocDesc] = useState('')

  const addDoc = () => {
    const n = docNome.trim()
    const d = docDesc.trim()
    if (!n) return
    setDocs((prev) => [...prev, { documento_nome: n, descricao: d || undefined }])
    setDocNome('')
    setDocDesc('')
  }

  const removeDoc = (idx: number) => {
    setDocs((prev) => prev.filter((_, i) => i !== idx))
  }

  const salvar = async () => {
    setSaving(true)
    try {
      // Cria o tipo e registra os documentos obrigatórios como templates de checklist
      await api.createTipoProjetoWithDocs({ nome, descricao, documentos: docs })
      onCreated()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
      <div className="card" style={{ maxWidth: 720, width: '100%', margin: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3>Cadastrar Tipo de Projeto</h3>
          <button className="btn btn-secondary" onClick={onClose} disabled={saving}>Fechar</button>
        </div>

        {/* Indicador de passos */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
          <small style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-subtle)' }}>Passo {step} de 2</small>
          <div style={{ flex: 1, height: 6, background: 'var(--border)', borderRadius: 6 }}>
            <div style={{ width: `${step === 1 ? 50 : 100}%`, height: '100%', background: 'var(--primary)', borderRadius: 6 }} />
          </div>
        </div>

        {/* Conteúdo por passo */}
        {step === 1 ? (
          <div style={{ display: 'grid', gap: 12, marginTop: 12 }}>
            <input className="input" placeholder="Nome do tipo" value={nome} onChange={(e) => setNome(e.target.value)} disabled={saving} />
            <input className="input" placeholder="Descrição (opcional)" value={descricao} onChange={(e) => setDescricao(e.target.value)} disabled={saving} />
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn" onClick={() => setStep(2)} disabled={saving || !nome}>Próximo</button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 12, marginTop: 12 }}>
            <div style={{ display: 'grid', gap: 8 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <input className="input" placeholder="Nome do documento obrigatório" value={docNome} onChange={(e) => setDocNome(e.target.value)} disabled={saving} />
                <input className="input" placeholder="Descrição (opcional)" value={docDesc} onChange={(e) => setDocDesc(e.target.value)} disabled={saving} />
                <button className="btn" onClick={addDoc} disabled={saving || !docNome.trim()}>Adicionar</button>
              </div>
              <small style={{ fontSize: 12, color: 'var(--text-subtle)' }}>Adicione os documentos exigidos para este tipo. Você pode cadastrar sem documentos e incluir depois, se preferir.</small>
            </div>

            <ul style={{ listStyle: 'none', paddingLeft: 0, marginTop: 4 }}>
              {docs.length === 0 ? (
                <li className="card" style={{ padding: 8, color: 'var(--text-subtle)' }}>Nenhum documento adicionado.</li>
              ) : (
                docs.map((d, i) => (
                  <li key={i} className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                    <div>
                      <strong>{d.documento_nome}</strong>
                      {d.descricao ? (
                        <div style={{ color: 'var(--text-subtle)', marginTop: 2 }}>{d.descricao}</div>
                      ) : null}
                    </div>
                    <button className="btn btn-secondary" onClick={() => removeDoc(i)} disabled={saving}>Remover</button>
                  </li>
                ))
              )}
            </ul>

            <div style={{ display: 'flex', gap: 8, justifyContent: 'space-between', marginTop: 4 }}>
              <button className="btn btn-secondary" onClick={() => setStep(1)} disabled={saving}>Voltar</button>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn" onClick={salvar} disabled={saving || !nome}>{saving ? 'Salvando...' : 'Salvar'}</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}