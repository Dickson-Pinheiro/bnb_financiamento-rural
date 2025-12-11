import { useState } from 'react'
import { api } from '../services/api'
import type { Projeto } from '../types'

export default function PesquisaPage() {
  const [query, setQuery] = useState('')
  const [resultados, setResultados] = useState<Projeto[]>([])
  const [loading, setLoading] = useState(false)

  const buscar = async () => {
    setLoading(true)
    try {
      const res = await api.searchProjetos(query)
      setResultados(res)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page">
      <h2>Pesquisa de Projeto</h2>
      <div className="card" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input className="input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Nome ou protocolo" />
        <button className="btn" onClick={buscar}>Buscar</button>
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
        <ul style={{ marginTop: 12 }}>
          {resultados.map((p) => (
            <li key={p.id} className="card" style={{ marginBottom: 8 }}>
              <strong>{p.cliente_nome}</strong> — Protocolo: {p.protocolo} — Etapa: {p.etapa_kanban}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}