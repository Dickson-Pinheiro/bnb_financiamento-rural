import React from 'react'

type SkeletonProps = {
  width?: number | string
  height?: number
  style?: React.CSSProperties
  className?: string
}

export function SkeletonLine({ width = '100%', height = 12, style, className }: SkeletonProps) {
  return (
    <div
      className={`skeleton ${className || ''}`}
      style={{ width, height, borderRadius: 6, ...(style || {}) }}
    />
  )
}

export function SkeletonCircle({ size = 28, style, className }: { size?: number; style?: React.CSSProperties; className?: string }) {
  return (
    <div
      className={`skeleton ${className || ''}`}
      style={{ width: size, height: size, borderRadius: '50%', ...(style || {}) }}
    />
  )
}

export function SkeletonCard({ lines = 3, gap = 8, style }: { lines?: number; gap?: number; style?: React.CSSProperties }) {
  return (
    <div className="card" style={{ display: 'grid', gap, ...(style || {}) }}>
      {Array.from({ length: lines }).map((_, i) => (
        <SkeletonLine key={i} width={i === 0 ? '60%' : '100%'} height={i === 0 ? 14 : 10} />
      ))}
    </div>
  )
}

export function ListSkeleton({ count = 5, itemLines = 3, itemStyle }: { count?: number; itemLines?: number; itemStyle?: React.CSSProperties }) {
  return (
    <ul style={{ marginTop: 12, listStyle: 'none', padding: 0 }}>
      {Array.from({ length: count }).map((_, i) => (
        <li key={i} style={{ marginBottom: 8 }}>
          <SkeletonCard lines={itemLines} style={itemStyle} />
        </li>
      ))}
    </ul>
  )
}

export function KanbanColumnSkeleton({ cards = 4 }: { cards?: number }) {
  return (
    <div className="kanban-column" style={{ minWidth: 280, width: 280, maxWidth: 280 }}>
      <h3 style={{ padding: '6px 8px', margin: 0, fontSize: 13, fontWeight: 600 }}>Carregando…</h3>
      <div style={{ padding: 8 }}>
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="card kanban-card" style={{ marginBottom: 8 }}>
            <SkeletonLine width="70%" height={14} style={{ marginBottom: 6 }} />
            <SkeletonLine width="50%" height={12} />
          </div>
        ))}
      </div>
    </div>
  )
}

export default SkeletonLine