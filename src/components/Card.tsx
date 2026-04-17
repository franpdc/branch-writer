import { useRef, useEffect, useCallback } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripHorizontal, X, ChevronRight } from 'lucide-react'
import { useNodeStore, type NodeId } from '../store/useNodeStore'

interface CardProps {
  id: NodeId
  isActive: boolean
  isAncestor: boolean
}

export function Card({ id, isActive, isAncestor }: CardProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const node = useNodeStore((s) => s.nodes[id])
  const editingId = useNodeStore((s) => s.editingId)
  const setActive = useNodeStore((s) => s.setActive)
  const setEditing = useNodeStore((s) => s.setEditing)
  const updateContent = useNodeStore((s) => s.updateContent)
  const removeNode = useNodeStore((s) => s.removeNode)
  const hasChildren = useNodeStore((s) =>
    Object.values(s.nodes).some((n) => n.parentId === id),
  )

  const isEditing = editingId === id

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
  }

  const resize = useCallback(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = el.scrollHeight + 'px'
  }, [])

  useEffect(() => {
    if (isEditing) resize()
  }, [isEditing, node?.content, resize])

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus()
      const len = textareaRef.current.value.length
      textareaRef.current.setSelectionRange(len, len)
    }
  }, [isEditing])

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!isActive) setActive(id)
  }

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    setActive(id)
    setEditing(id)
  }

  const handleTextareaKey = (e: React.KeyboardEvent) => {
    const isMod = e.ctrlKey || e.metaKey
    if ((isMod && e.key === 'Enter') || e.key === 'Escape') {
      e.preventDefault()
      setEditing(null)
    }
  }

  if (!node) return null

  // ── Visual state ──────────────────────────────────────────
  let bg = 'bg-graphite-850'
  let border = 'border-graphite-800'
  let leftAccent = ''
  let textColor = 'text-graphite-300'

  if (isEditing) {
    bg = 'bg-graphite-800'
    border = 'border-graphite-700'
    leftAccent = 'border-l-2 !border-l-blue-500/70'
    textColor = 'text-graphite-50'
  } else if (isActive) {
    bg = 'bg-graphite-800'
    border = 'border-graphite-600'
    leftAccent = 'border-l-2 !border-l-graphite-50'
    textColor = 'text-graphite-50'
  } else if (isAncestor) {
    bg = 'bg-graphite-850'
    border = 'border-graphite-700'
    leftAccent = 'border-l-2 !border-l-graphite-400'
    textColor = 'text-graphite-200'
  }

  const hoverClasses =
    !isActive && !isEditing
      ? 'hover:bg-graphite-800 hover:border-graphite-700 cursor-pointer'
      : 'cursor-default'

  return (
    <div ref={setNodeRef} style={style} className="group animate-card-in relative">
      <div
        className={`
          rounded-md border ${bg} ${border} ${leftAccent} ${hoverClasses}
          transition-all duration-150 ease-out
        `}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
      >
        {/* Drag handle */}
        <div
          {...attributes}
          {...listeners}
          className="flex justify-center pt-1.5 pb-0 cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-20 hover:!opacity-40 transition-opacity duration-150"
          onClick={(e) => e.stopPropagation()}
        >
          <GripHorizontal size={12} className="text-graphite-500" />
        </div>

        {/* Content */}
        <div className="px-3.5 pt-1 pb-3.5">
          {isEditing ? (
            <textarea
              ref={textareaRef}
              value={node.content}
              placeholder="Write here..."
              rows={1}
              className="w-full text-[13.5px] leading-[1.65] text-graphite-50 placeholder-graphite-700 bg-transparent resize-none outline-none"
              onChange={(e) => {
                updateContent(id, e.target.value)
                resize()
              }}
              onKeyDown={handleTextareaKey}
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <div className="flex items-start gap-2">
              <p
                className={`
                  flex-1 text-[13.5px] leading-[1.65] whitespace-pre-wrap break-words
                  min-h-[1.4rem] transition-colors duration-150
                  ${node.content ? textColor : 'text-graphite-700 italic'}
                `}
              >
                {node.content || '…'}
              </p>

              {/* Children indicator */}
              {hasChildren && (
                <ChevronRight
                  size={12}
                  className={`
                    shrink-0 mt-1 transition-colors duration-150
                    ${isActive ? 'text-graphite-400' : isAncestor ? 'text-graphite-600' : 'text-graphite-800 group-hover:text-graphite-600'}
                  `}
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Delete button */}
      {(isActive || isAncestor) && !isEditing && (
        <button
          className="absolute top-2 right-2 p-0.5 rounded opacity-0 group-hover:opacity-40 hover:!opacity-90 hover:text-red-400 text-graphite-500 transition-all duration-150"
          onClick={(e) => { e.stopPropagation(); removeNode(id) }}
          title="Delete"
        >
          <X size={10} />
        </button>
      )}
    </div>
  )
}
