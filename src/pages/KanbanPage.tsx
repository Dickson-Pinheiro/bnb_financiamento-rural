// Importações e setup do cache de medição
import { useEffect, useMemo, useState, useLayoutEffect, useRef } from 'react'
import { api } from '../services/api'
import ChecklistModal from './ChecklistModal'
import type { Projeto } from '../types'
import { DndContext, PointerSensor, useDroppable, useDraggable, useSensor, useSensors, closestCenter, DragOverlay } from '@dnd-kit/core'
import type { DragEndEvent } from '@dnd-kit/core'
// @ts-expect-error: react-virtualized não fornece tipos; usar List diretamente
import { List } from 'react-virtualized'

const COLUNAS = [
  'Entrada',
  'Pré-análise',
  'Pendências enviadas',
  'Análise BNB',
  'Aprovado',
  'Reprovado',
  'Assinatura',
  'Desembolso',
]

export default function KanbanPage() {
  const [projetos, setProjetos] = useState<Projeto[]>([])
  const [loading, setLoading] = useState(true)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const boardRef = useRef<HTMLDivElement | null>(null)
  const [boardHeight, setBoardHeight] = useState<number>(600)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  )

  useEffect(() => {
    ;(async () => {
      setLoading(true)
      try {
        const res = await api.listProjetosMesAtual()
        setProjetos(Array.isArray(res) ? res : [])
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  // Calcula altura disponível para colunas considerando header e espaçamentos
  useLayoutEffect(() => {
    const calc = () => {
      const viewportH = typeof window !== 'undefined' ? window.innerHeight : 800
      const top = boardRef.current ? boardRef.current.getBoundingClientRect().top : 0
      const bottomSpacing = 16 // padding inferior do container
      const available = Math.max(360, Math.floor(viewportH - top - bottomSpacing))
      setBoardHeight(available)
    }
    calc()
    window.addEventListener('resize', calc)
    return () => window.removeEventListener('resize', calc)
  }, [])

  const mover = async (id: string, para: string) => {
    // Regras seriam aplicadas lado servidor; aqui apenas chamada
    const atualizado = await api.moverProjetoEtapa(id, para)
    setProjetos((prev) => prev.map((p) => (p.id === id ? atualizado : p)))
  }

  const porColuna = useMemo(() => {
    const map: Record<string, Projeto[]> = {}
    for (const col of COLUNAS) map[col] = []
    for (const p of projetos) {
      const c = COLUNAS.includes(String(p.etapa_kanban)) ? String(p.etapa_kanban) : COLUNAS[0]
      map[c].push(p)
    }
    return map
  }, [projetos])

  const activeProjeto = useMemo(() => {
    if (!activeId) return null
    return projetos.find((p) => p.id === activeId) || null
  }, [projetos, activeId])

  const onDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    setActiveId(null)
    if (!over) return
    const projetoId = String(active.id)
    const targetCol = String(over.id)
    const current = projetos.find((p) => p.id === projetoId)
    if (!current || current.etapa_kanban === targetCol) return
    // Otimista: atualiza localmente
    setProjetos((prev) => prev.map((p) => (p.id === projetoId ? { ...p, etapa_kanban: targetCol } : p)))
    try {
      await mover(projetoId, targetCol)
    } catch (e) {
      // Se falhar, ideal: refetch; aqui apenas log
      console.error('Falha ao mover projeto', e)
    }
  }

  // Altura mínima das colunas baseada na altura calculada do quadro
  const columnMinHeight = boardHeight
  const COLUMN_HEADER_H = 32 // altura aproximada do título da coluna
  const COLUMN_VERTICAL_SPACING = 12 // padding/gap vertical interno
  
  function DraggableCard({ projeto, style }: { projeto: Projeto; style?: React.CSSProperties }) {
    const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: projeto.id })
    return (
      <div
        ref={setNodeRef}
        {...attributes}
        {...listeners}
        className="card kanban-card"
        style={{ cursor: 'grab', opacity: isDragging ? 0.6 : 1, ...(style || {}) }}
        onClick={() => { if (!isDragging) setSelectedId(projeto.id) }}
      >
        <div className="kanban-card-title"><strong>{projeto.cliente_nome}</strong></div>
        <div>Protocolo: {projeto.protocolo}</div>
      </div>
    )
  }

  function CardPreview({ projeto }: { projeto: Projeto }) {
    return (
      <div className="card" style={{ width: 260, boxShadow: '0 8px 24px rgba(0,0,0,0.15)', cursor: 'grabbing' }}>
        <div><strong>{projeto.cliente_nome}</strong></div>
        <div>Protocolo: {projeto.protocolo}</div>
      </div>
    )
  }

  function DroppableColumn({ col, children }: { col: string; children: React.ReactNode }) {
    const { setNodeRef, isOver } = useDroppable({ id: col })
    return (
      <div
        ref={setNodeRef}
        className="kanban-column"
        style={{ minWidth: 280, width: 280, maxWidth: 280, height: columnMinHeight, minHeight: columnMinHeight, maxHeight: columnMinHeight }}
      >
        <h3 style={{ position: 'sticky', top: 0, background: '#fff', padding: '6px 8px', margin: 0, fontSize: 13, fontWeight: 600 }}>{col}</h3>
        <div style={{ background: isOver ? '#F0F7FF' : 'transparent', transition: 'background 120ms ease', padding: 8 }}>
          {children}
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <h2>Kanban de Projetos</h2>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={(e) => setActiveId(String(e.active.id))}
        onDragEnd={onDragEnd}
      >
        <div ref={boardRef} className="kanban-board" style={{ display: 'flex', gap: 12, paddingBottom: 8 }}>
          {loading ? (
            COLUNAS.map((col) => (
              <div key={col}>
                {/* Skeleton de coluna */}
                <div className="kanban-column" style={{ minWidth: 280, width: 280, maxWidth: 280, height: columnMinHeight, minHeight: columnMinHeight, maxHeight: columnMinHeight }}>
                  <h3 style={{ position: 'sticky', top: 0, background: '#fff', padding: '6px 8px', margin: 0, fontSize: 13, fontWeight: 600 }}>{col}</h3>
                  <div style={{ padding: 8 }}>
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="card kanban-card" style={{ marginBottom: 8 }}>
                        <div className="skeleton" style={{ width: '70%', height: 14, borderRadius: 6, marginBottom: 6 }} />
                        <div className="skeleton" style={{ width: '50%', height: 12, borderRadius: 6 }} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))
          ) : (
            COLUNAS.map((col) => {
              const items = porColuna[col] || []
              const height = Math.max(180, columnMinHeight - COLUMN_HEADER_H - COLUMN_VERTICAL_SPACING)
              return (
                <DroppableColumn key={col} col={col}>
                  <List
                    width={264}
                    height={height - 16}
                    rowCount={items.length}
                    rowHeight={94}
                    rowRenderer={({ index, key, style }: { index: number; key: string; style: React.CSSProperties }) => (
                      <div key={key} style={style}>
                        <div style={{ height: 86 }}>
                          <DraggableCard projeto={items[index]} />
                        </div>
                      </div>
                    )}
                  />
                </DroppableColumn>
              )
            })
          )}
        </div>
        <DragOverlay>
          {activeProjeto ? <CardPreview projeto={activeProjeto} /> : null}
        </DragOverlay>
      </DndContext>
      {selectedId && (
        <ChecklistModal projetoId={selectedId} onClose={() => setSelectedId(null)} />
      )}
    </div>
  )
}