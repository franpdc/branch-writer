import { useDroppable } from '@dnd-kit/core'
import { Archive, CornerUpLeft } from 'lucide-react'
import { useNodeStore } from '../store/useNodeStore'

export function StashPanel() {
  const stash = useNodeStore((s) => s.stash)
  const nodes = useNodeStore((s) => s.nodes)
  const unstashNode = useNodeStore((s) => s.unstashNode)

  const { setNodeRef, isOver } = useDroppable({ id: 'stash-drop-zone' })

  return (
    <div
      data-no-deselect="true"
      style={{
        width: '220px', flexShrink: 0, display: 'flex', flexDirection: 'column',
        borderLeft: '1px solid var(--border-divider)',
        background: 'var(--bg-header)',
        transition: 'background 280ms',
      }}
    >
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: '7px',
        padding: '10px 14px', borderBottom: '1px solid var(--border-divider)',
      }}>
        <Archive size={11} style={{ color: 'var(--text-muted)' }} />
        <span style={{ fontSize: '10px', color: 'var(--text-muted)', letterSpacing: '0.15em', textTransform: 'uppercase', fontWeight: 500 }}>
          Stash
        </span>
        {stash.length > 0 && (
          <span style={{ marginLeft: 'auto', fontSize: '10px', color: 'var(--text-dim)' }}>
            {stash.length}
          </span>
        )}
      </div>

      {/* Drop zone */}
      <div
        ref={setNodeRef}
        style={{
          flex: 1, padding: '8px', overflowY: 'auto',
          background: isOver ? 'var(--accent-subtle)' : 'transparent',
          transition: 'background 150ms',
        }}
      >
        {stash.length === 0 ? (
          <p style={{
            fontSize: '11px', color: 'var(--col-empty)', fontStyle: 'italic',
            textAlign: 'center', marginTop: '32px', lineHeight: 1.6, padding: '0 8px',
          }}>
            Drag cards here to incubate ideas
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {stash.map((id) => {
              const node = nodes[id]
              if (!node) return null
              return (
                <div
                  key={id}
                  className="group"
                  style={{
                    display: 'flex', alignItems: 'flex-start', gap: '6px',
                    padding: '8px 10px', borderRadius: '8px',
                    border: '1px solid var(--card-border)',
                    background: 'var(--card-bg)',
                    boxShadow: 'var(--card-shadow)',
                  }}
                >
                  <p style={{
                    flex: 1, margin: 0, fontSize: '12px',
                    color: node.content ? 'var(--text-secondary)' : 'var(--text-dim)',
                    lineHeight: 1.5, wordBreak: 'break-word',
                    display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                    fontStyle: node.content ? 'normal' : 'italic',
                  }}>
                    {node.content || 'empty card'}
                  </p>
                  <button
                    onClick={() => unstashNode(id)}
                    title="Return to document"
                    style={{
                      flexShrink: 0, marginTop: '2px', padding: '2px',
                      background: 'transparent', border: 'none', borderRadius: '4px',
                      cursor: 'pointer', color: 'var(--text-dim)',
                      opacity: 0, transition: 'opacity 150ms, color 150ms', lineHeight: 0,
                    }}
                    className="group-hover:!opacity-60 hover:!opacity-100 hover:!text-blue-500"
                  >
                    <CornerUpLeft size={11} />
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
