import { Trash2, RotateCcw, X } from 'lucide-react'
import { useNodeStore } from '../store/useNodeStore'

export function TrashPanel({ onClose }: { onClose: () => void }) {
  const trash = useNodeStore((s) => s.trash)
  const nodes = useNodeStore((s) => s.nodes)
  const restoreFromTrash = useNodeStore((s) => s.restoreFromTrash)
  const deleteForever = useNodeStore((s) => s.deleteForever)
  const emptyTrash = useNodeStore((s) => s.emptyTrash)

  return (
    <div
      data-no-deselect="true"
      style={{
        width: '260px', flexShrink: 0, display: 'flex', flexDirection: 'column',
        borderLeft: '1px solid var(--border-divider)',
        background: 'var(--bg-header)',
        transition: 'background 280ms',
      }}
    >
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: '7px',
        padding: '10px 14px', borderBottom: '1px solid var(--border-divider)',
        flexShrink: 0,
      }}>
        <Trash2 size={11} style={{ color: 'var(--text-muted)' }} />
        <span style={{ fontSize: '10px', color: 'var(--text-muted)', letterSpacing: '0.15em', textTransform: 'uppercase', fontWeight: 500 }}>
          Lixeira
        </span>
        {trash.length > 0 && (
          <span style={{ fontSize: '10px', color: 'var(--text-dim)' }}>
            {trash.length}
          </span>
        )}
        <div style={{ marginLeft: 'auto', display: 'flex', gap: '4px', alignItems: 'center' }}>
          {trash.length > 0 && (
            <button
              onClick={emptyTrash}
              title="Esvaziar lixeira"
              style={{
                fontSize: '10px', color: '#ef4444', background: 'transparent',
                border: '1px solid rgba(239,68,68,.3)', borderRadius: '4px',
                padding: '2px 8px', cursor: 'pointer', fontFamily: 'inherit',
                transition: 'background 120ms',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(239,68,68,.1)' }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
            >
              Esvaziar
            </button>
          )}
          <button
            onClick={onClose}
            style={{
              padding: '4px', background: 'transparent', border: 'none',
              color: 'var(--text-muted)', cursor: 'pointer', lineHeight: 0, borderRadius: '4px',
            }}
          >
            <X size={13} />
          </button>
        </div>
      </div>

      {/* List */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>
        {trash.length === 0 ? (
          <p style={{
            fontSize: '11px', color: 'var(--col-empty)', fontStyle: 'italic',
            textAlign: 'center', marginTop: '32px', lineHeight: 1.6, padding: '0 8px',
          }}>
            Lixeira vazia
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {trash.map((id) => {
              const node = nodes[id]
              if (!node) return null
              return (
                <div
                  key={id}
                  className="group"
                  style={{
                    padding: '8px 10px', borderRadius: '8px',
                    border: '1px solid var(--card-border)',
                    background: 'var(--card-bg)',
                    display: 'flex', flexDirection: 'column', gap: '6px',
                  }}
                >
                  <p style={{
                    margin: 0, fontSize: '12px', lineHeight: 1.4,
                    color: node.content ? 'var(--text-secondary)' : 'var(--text-dim)',
                    fontStyle: node.content ? 'normal' : 'italic',
                    display: '-webkit-box', WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical', overflow: 'hidden',
                    wordBreak: 'break-word',
                  }}>
                    {node.content || 'Sem título'}
                  </p>

                  {/* Actions */}
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button
                      onClick={() => restoreFromTrash(id)}
                      title="Restaurar"
                      style={{
                        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px',
                        padding: '4px 0', fontSize: '10px', borderRadius: '5px', border: 'none',
                        background: 'var(--border-divider)', color: 'var(--text-muted)',
                        cursor: 'pointer', fontFamily: 'inherit', transition: 'background 100ms, color 100ms',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--text-secondary)' }}
                      onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-muted)' }}
                    >
                      <RotateCcw size={10} /> Restaurar
                    </button>
                    <button
                      onClick={() => deleteForever(id)}
                      title="Excluir permanentemente"
                      style={{
                        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px',
                        padding: '4px 0', fontSize: '10px', borderRadius: '5px', border: 'none',
                        background: 'rgba(239,68,68,.08)', color: '#ef4444',
                        cursor: 'pointer', fontFamily: 'inherit', transition: 'background 100ms',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(239,68,68,.18)' }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(239,68,68,.08)' }}
                    >
                      <Trash2 size={10} /> Excluir
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
