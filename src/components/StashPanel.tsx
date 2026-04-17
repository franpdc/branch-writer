import { useDroppable } from '@dnd-kit/core'
import { Archive, CornerUpLeft } from 'lucide-react'
import { useNodeStore } from '../store/useNodeStore'

export function StashPanel() {
  const stash = useNodeStore((s) => s.stash)
  const nodes = useNodeStore((s) => s.nodes)
  const unstashNode = useNodeStore((s) => s.unstashNode)

  const { setNodeRef, isOver } = useDroppable({ id: 'stash-drop-zone' })

  return (
    <div className="w-56 flex flex-col border-l border-graphite-700 bg-graphite-900 shrink-0">
      <div className="flex items-center gap-2 px-3 py-3 border-b border-graphite-700">
        <Archive size={12} className="text-graphite-400" />
        <span className="text-xs font-medium text-graphite-300 tracking-widest uppercase">
          Stash
        </span>
        {stash.length > 0 && (
          <span className="ml-auto text-xs text-graphite-600">{stash.length}</span>
        )}
      </div>

      <div
        ref={setNodeRef}
        className={`flex-1 p-2 overflow-y-auto transition-colors ${
          isOver ? 'bg-graphite-800' : ''
        }`}
      >
        {stash.length === 0 ? (
          <p className="text-xs text-graphite-700 italic text-center mt-8 px-2 leading-relaxed">
            Drag cards here to incubate ideas without deleting them
          </p>
        ) : (
          <div className="flex flex-col gap-1.5">
            {stash.map((id) => {
              const node = nodes[id]
              if (!node) return null
              return (
                <div
                  key={id}
                  className="group flex items-start gap-1.5 rounded px-2 py-2 bg-graphite-800 border border-graphite-700 hover:border-graphite-600 transition-colors"
                >
                  <p className="flex-1 text-xs text-graphite-300 leading-relaxed line-clamp-4 break-words">
                    {node.content || (
                      <em className="text-graphite-600">empty card</em>
                    )}
                  </p>
                  <button
                    className="shrink-0 mt-0.5 opacity-0 group-hover:opacity-60 hover:!opacity-100 text-graphite-300 transition-opacity"
                    onClick={() => unstashNode(id)}
                    title="Return to document"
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
