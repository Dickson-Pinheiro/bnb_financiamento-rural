import { useEffect, useMemo, useState } from 'react'
import { api } from '../services/api'
import type { Assessoria } from '../types'

export default function CRUDAssessoriasPage() {
  const [itens, setItens] = useState<Assessoria[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const refresh = async () => {
    setLoading(true)
    try {
      const res = await api.listAssessorias()
      setItens(res)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refresh()
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return itens
    return itens.filter((a) =>
      String(a.nome || '').toLowerCase().includes(q) || String(a.responsavel || '').toLowerCase().includes(q)
    )
  }, [itens, query])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const startIdx = (currentPage - 1) * pageSize
  const pageItems = filtered.slice(startIdx, startIdx + pageSize)

  // Cadastro via modal

  return (
    <div className="page">
      <h2>Assessorias</h2>
      <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <input
          className="input"
          placeholder="Buscar por nome ou responsável"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setPage(1) }}
        />
        <button className="btn" onClick={() => setShowModal(true)}>Cadastrar</button>
      </div>

      {loading ? (
        <ul style={{ marginTop: 12 }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <li key={i} className="card" style={{ marginBottom: 8 }}>
              <div className="skeleton" style={{ width: '50%', height: 14, borderRadius: 6, marginBottom: 6 }} />
              <div className="skeleton" style={{ width: '80%', height: 12, borderRadius: 6 }} />
            </li>
          ))}
        </ul>
      ) : (
        <>
          <ul style={{ marginTop: 12, listStyle: 'none', paddingLeft: 0 }}>
            {pageItems.map((a) => (
              <li key={a.id} className="card" style={{ marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{a.nome}</strong>
                </div>
                <div style={{ color: 'var(--text-subtle)', marginTop: 4 }}>
                  Responsável: {a.responsavel || '-'} · WhatsApp: {a.whatsapp || '-'} · Email: {a.email || '-'}
                </div>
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
        <NovaAssessoriaModal
          onClose={() => setShowModal(false)}
          onCreated={async () => { await refresh(); setShowModal(false) }}
        />
      )}
    </div>
  )
}

function NovaAssessoriaModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({ nome: '', responsavel: '', whatsapp: '', email: '' })
  const [saving, setSaving] = useState(false)

  const onChange = (e: any) => {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
  }

  const salvar = async () => {
    setSaving(true)
    try {
      await api.createAssessoria({ nome: form.nome, responsavel: form.responsavel, whatsapp: form.whatsapp, email: form.email })
      onCreated()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
      <div className="card" style={{ maxWidth: 560, width: '100%', margin: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3>Cadastrar Assessoria</h3>
          <button className="btn btn-secondary" onClick={onClose} disabled={saving}>Fechar</button>
        </div>
        <div style={{ display: 'grid', gap: 12, marginTop: 8 }}>
          <input className="input" name="nome" placeholder="Nome" value={form.nome} onChange={onChange} disabled={saving} />
          <input className="input" name="responsavel" placeholder="Responsável" value={form.responsavel} onChange={onChange} disabled={saving} />
          <input className="input" name="whatsapp" placeholder="WhatsApp" value={form.whatsapp} onChange={onChange} disabled={saving} />
          <input className="input" name="email" placeholder="Email" value={form.email} onChange={onChange} disabled={saving} />
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button className="btn" onClick={salvar} disabled={saving || !form.nome}>{saving ? 'Salvando...' : 'Salvar'}</button>
          </div>
        </div>
      </div>
    </div>
  )
}