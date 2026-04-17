import { useState } from 'react'
import { X, Copy, Check } from 'lucide-react'
import { useNodeStore, type NodeMap, type NodeId, ROOT_ID } from '../store/useNodeStore'

function compile(nodes: NodeMap): string {
  const rootChildren = Object.values(nodes)
    .filter((n) => n.parentId === ROOT_ID)
    .sort((a, b) => a.order - b.order)

  const paragraphs: string[] = []
  let current: string[] = []

  function walk(nodeId: NodeId) {
    const node = nodes[nodeId]
    if (!node) return
    if (node.content.trim()) current.push(node.content.trim())
    const children = Object.values(nodes)
      .filter((n) => n.parentId === nodeId)
      .sort((a, b) => a.order - b.order)
    if (children.length === 0) {
      if (current.length > 0) { paragraphs.push(current.join(' ')); current = [] }
    } else {
      for (const child of children) walk(child.id)
    }
  }

  for (const n of rootChildren) walk(n.id)
  if (current.length > 0) paragraphs.push(current.join(' '))
  return paragraphs.join('\n\n')
}

export function LinearView({ onClose }: { onClose: () => void }) {
  const nodes = useNodeStore((s) => s.nodes)
  const [copied, setCopied] = useState(false)
  const text = compile(nodes)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 50,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(0,0,0,.5)', backdropFilter: 'blur(4px)',
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div style={{
        position: 'relative', width: '100%', maxWidth: '640px', margin: '0 16px',
        background: 'var(--card-bg)', border: '1px solid var(--border-divider)',
        borderRadius: '12px', boxShadow: 'var(--card-shadow-active)',
        display: 'flex', flexDirection: 'column', maxHeight: '80vh',
        transition: 'background 280ms',
      }}>
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '12px 16px', borderBottom: '1px solid var(--border-divider)',
          flexShrink: 0,
        }}>
          <span style={{ fontSize: '10px', color: 'var(--text-muted)', letterSpacing: '0.15em', textTransform: 'uppercase', fontWeight: 500 }}>
            Compiled Text
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              onClick={handleCopy}
              style={{
                display: 'flex', alignItems: 'center', gap: '5px',
                padding: '5px 12px', fontSize: '11px', borderRadius: '6px',
                background: 'var(--border-divider)', border: 'none',
                color: 'var(--text-secondary)', cursor: 'pointer', fontFamily: 'inherit',
                transition: 'background 150ms',
              }}
            >
              {copied ? <Check size={11} style={{ color: '#22c55e' }} /> : <Copy size={11} />}
              {copied ? 'Copied!' : 'Copy'}
            </button>
            <button
              onClick={onClose}
              style={{
                padding: '4px', background: 'transparent', border: 'none',
                color: 'var(--text-muted)', cursor: 'pointer', lineHeight: 0, borderRadius: '4px',
              }}
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div style={{ overflowY: 'auto', padding: '20px' }}>
          {text ? (
            <pre style={{
              margin: 0, whiteSpace: 'pre-wrap',
              fontSize: '14px', lineHeight: '1.75',
              color: 'var(--text-primary)', fontFamily: 'inherit',
              letterSpacing: '-0.01em',
            }}>
              {text}
            </pre>
          ) : (
            <p style={{ margin: 0, color: 'var(--text-dim)', fontStyle: 'italic', fontSize: '13px' }}>
              No content yet.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
