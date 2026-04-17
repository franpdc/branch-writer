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
      if (current.length > 0) {
        paragraphs.push(current.join(' '))
        current = []
      }
    } else {
      for (const child of children) walk(child.id)
    }
  }

  for (const n of rootChildren) walk(n.id)
  if (current.length > 0) paragraphs.push(current.join(' '))

  return paragraphs.join('\n\n')
}

interface LinearViewProps {
  onClose: () => void
}

export function LinearView({ onClose }: LinearViewProps) {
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="relative w-full max-w-2xl mx-4 bg-graphite-850 border border-graphite-700 rounded-lg shadow-2xl flex flex-col max-h-[80vh]">
        <div className="flex items-center justify-between px-5 py-3 border-b border-graphite-700 shrink-0">
          <span className="text-xs font-medium text-graphite-300 tracking-widest uppercase">
            Compiled Text
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1 text-xs rounded bg-graphite-700 hover:bg-graphite-600 text-graphite-100 transition-colors"
            >
              {copied ? (
                <Check size={12} className="text-green-400" />
              ) : (
                <Copy size={12} />
              )}
              {copied ? 'Copied!' : 'Copy'}
            </button>
            <button
              onClick={onClose}
              className="text-graphite-400 hover:text-graphite-100 transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        </div>
        <div className="overflow-y-auto p-5 flex-1">
          {text ? (
            <pre className="whitespace-pre-wrap text-sm leading-relaxed text-graphite-100 font-sans">
              {text}
            </pre>
          ) : (
            <p className="text-graphite-500 italic text-sm">No content yet.</p>
          )}
        </div>
      </div>
    </div>
  )
}
