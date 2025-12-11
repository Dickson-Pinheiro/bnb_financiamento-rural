import { useEffect, useMemo, useState } from 'react'
import { api } from '../services/api'
import type { Projeto } from '../types'
import { useNavigate } from 'react-router-dom'
import { CadastroProjetoModal } from './CadastroProjetoPage'

export default function ProjetosListPage() {
  const [projetos, setProjetos] = useState<Projeto[]>([])
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [showModal, setShowModal] = useState(false)
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  const refresh = async () => {
    setLoading(true)
    try {
      const res = await api.listProjetos()
      setProjetos(Array.isArray(res) ? res : [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { refresh() }, [])

  const sorted = useMemo(() => {
    const arr = [...projetos]
    arr.sort((a, b) => {
      const ta = new Date(String((a as any)['criado em'] || a.data_criacao || 0)).getTime()
      const tb = new Date(String((b as any)['criado em'] || b.data_criacao || 0)).getTime()
      return tb - ta
    })
    return arr
  }, [projetos])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return sorted
    return sorted.filter((p) =>
      String(p.cliente_nome || '').toLowerCase().includes(q) || String(p.protocolo || '').toLowerCase().includes(q)
    )
  }, [sorted, query])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const startIdx = (currentPage - 1) * pageSize
  const pageItems = filtered.slice(startIdx, startIdx + pageSize)

  const abrirChecklist = (projetoId: string) => {
    navigate(`/checklist?projetoId=${encodeURIComponent(projetoId)}`)
  }

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Projetos</h2>
        <button className="btn" onClick={() => setShowModal(true)}>Novo Projeto</button>
      </div>
      <div className="card" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input className="input" placeholder="Buscar por cliente ou protocolo" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select className="input" value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}>
          <option value={5}>5</option>
          <option value={10}>10</option>
          <option value={20}>20</option>
        </select>
      </div>

      {loading ? (
        // Skeleton: lista de cards de projeto
        <ul style={{ marginTop: 12 }}>
          {Array.from({ length: pageSize }).map((_, i) => (
            <li key={i} className="card" style={{ marginBottom: 8 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 8, alignItems: 'center' }}>
                <div>
                  <div className="skeleton" style={{ width: '60%', height: 14, borderRadius: 6, marginBottom: 6 }} />
                  <div className="skeleton" style={{ width: '40%', height: 10, borderRadius: 6 }} />
                </div>
                <div><div className="skeleton" style={{ width: '50%', height: 10, borderRadius: 6 }} /></div>
                <div><div className="skeleton" style={{ width: '40%', height: 10, borderRadius: 6 }} /></div>
                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                  <div className="skeleton" style={{ width: 96, height: 32, borderRadius: 6 }} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <ul style={{ marginTop: 12 }}>
          {pageItems.map((p) => (
            <li key={p.id} className="card" style={{ marginBottom: 8, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 8, alignItems: 'center' }}>
              <div>
                <strong>{p.cliente_nome}</strong>
                <div><small>Protocolo: {p.protocolo}</small></div>
              </div>
              <div><small>Etapa: {p.etapa_kanban}</small></div>
              <div><small>Status: {p.status}</small></div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button className="btn btn-secondary" onClick={() => abrirChecklist(p.id)}>Checklist</button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="card" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <button className="btn btn-secondary" disabled={currentPage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Anterior</button>
        <span>Página {currentPage} de {totalPages}</span>
        <button className="btn btn-secondary" disabled={currentPage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Próxima</button>
      </div>

      {showModal && (
        <CadastroProjetoModal
          onClose={() => setShowModal(false)}
          onCreated={() => { refresh() }}
        />
      )}
    </div>
  )
}