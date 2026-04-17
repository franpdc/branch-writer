import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Plus } from 'lucide-react'
import shallow from 'zustand/shallow'
import { useNodeStore, type NodeId, ROOT_ID } from '../store/useNodeStore'
import { Card } from './Card'

interface ColumnProps {
  parentId: NodeId
}

export function Column({ parentId }: ColumnProps) {
  const activePath = useNodeStore((s) => s.activePath)

  const cardIds = useNodeStore(
    (s) =>
      Object.values(s.nodes)
        .filter((n) => n.parentId === parentId)
        .sort((a, b) => a.order - b.order)
        .map((n) => n.id),
    shallow,
  )

  // Header context: first line of parent card's text
  const parentContent = useNodeStore((s) =>
    parentId !== ROOT_ID ? (s.nodes[parentId]?.content ?? '') : null,
  )

  const addRootCard = useNodeStore((s) => s.addRootCard)
  const addSiblingBelow = useNodeStore((s) => s.addSiblingBelow)
  const addFirstChild = useNodeStore((s) => s.addFirstChild)

  const { setNodeRef, isOver } = useDroppable({ id: `col-drop-${parentId}` })

  const isRootColumn = parentId === ROOT_ID

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (cardIds.length > 0) {
      addSiblingBelow(cardIds[cardIds.length - 1])
    } else if (isRootColumn) {
      addRootCard()
    } else {
      addFirstChild(parentId)
    }
  }

  return (
    <div
      className={`
        animate-col-in flex flex-col w-80 shrink-0
        border-r border-graphite-800
        transition-colors duration-150
        ${isOver ? 'bg-graphite-900' : ''}
      `}
    >
      {/* Column header */}
      <div className="px-4 pt-4 pb-2 shrink-0">
        {isRootColumn ? (
          <span className="text-[10px] text-graphite-700 tracking-[0.15em] uppercase font-medium">
            Document
          </span>
        ) : (
          <p className="text-[11px] text-graphite-600 leading-snug truncate">
            {parentContent || <span className="italic text-graphite-700">Untitled</span>}
          </p>
        )}
      </div>

      {/* Cards */}
      <div
        ref={setNodeRef}
        className="flex-1 overflow-y-auto px-3 pb-4 flex flex-col gap-1.5"
      >
        <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
          {cardIds.map((id) => (
            <Card
              key={id}
              id={id}
              isActive={activePath[activePath.length - 1] === id}
              isAncestor={
                activePath.includes(id) && activePath[activePath.length - 1] !== id
              }
            />
          ))}
        </SortableContext>

        {/* Empty states */}
        {cardIds.length === 0 && isRootColumn && (
          <div className="py-8 px-1 flex flex-col gap-2">
            <p className="text-sm text-graphite-700">Your document is empty.</p>
            <p className="text-xs text-graphite-800 leading-relaxed">
              Press <kbd className="font-mono">Enter</kbd> or click below to start.
            </p>
          </div>
        )}
        {cardIds.length === 0 && !isRootColumn && (
          <p className="text-xs text-graphite-800 italic px-1 py-3">No children yet</p>
        )}

        {/* Add card */}
        <button
          className="flex items-center gap-1.5 px-2 py-1.5 mt-0.5 text-xs text-graphite-700 hover:text-graphite-400 rounded hover:bg-graphite-850 transition-colors duration-150 self-start"
          onClick={handleAdd}
        >
          <Plus size={11} />
          Add card
        </button>
      </div>
    </div>
  )
}
