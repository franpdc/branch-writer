import { useRef, useEffect, useCallback } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripHorizontal, X, ChevronRight } from 'lucide-react'
import { useNodeStore, type NodeId, ROOT_ID } from '../store/useNodeStore'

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
  const isSomeoneElseEditing = !!editingId && !isEditing

  const cardState: 'editing' | 'active' | 'ancestor' | 'default' = isEditing
    ? 'editing'
    : isActive
    ? 'active'
    : isAncestor
    ? 'ancestor'
    : 'default'

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id })

  const dndStyle = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.2 : 1,
  }

  const resize = useCallback(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = el.scrollHeight + 'px'
  }, [])

  useEffect(() => { if (isEditing) resize() }, [isEditing, node?.content, resize])

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus()
      const len = textareaRef.current.value.length
      textareaRef.current.setSelectionRange(len, len)
    }
  }, [isEditing])

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!isEditing) setActive(id)
  }

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    setActive(id)
    setEditing(id)
  }

  const handleTextareaKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const isMod = e.ctrlKey || e.metaKey
    if ((isMod && e.key === 'Enter') || e.key === 'Escape') {
      e.preventDefault()
      setEditing(null)
      return
    }
    if (e.shiftKey && e.key === 'Tab') {
      e.preventDefault()
      setEditing(null)
      if (node?.parentId && node.parentId !== ROOT_ID) setActive(node.parentId)
    }
  }

  if (!node) return null

  const textColor =
    isEditing || isActive ? 'var(--text-card-active)'
    : isAncestor ? 'var(--text-card-ancestor)'
    : 'var(--text-card-default)'

  return (
    <div
      ref={setNodeRef}
      style={dndStyle}
      className={`group relative animate-card-in ${isSomeoneElseEditing ? 'card-dimmed' : ''}`}
    >
      <div
        data-state={cardState}
        className="card"
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
      >
        {/* Drag handle */}
        <div
          {...attributes}
          {...listeners}
          className="drag-handle"
          onClick={(e) => e.stopPropagation()}
        >
          <GripHorizontal size={12} />
        </div>

        {/* Content */}
        <div style={{ padding: '0 16px 16px' }}>
          {isEditing ? (
            <textarea
              ref={textareaRef}
              value={node.content}
              placeholder="Write here..."
              rows={1}
              className="card-textarea"
              onChange={(e) => { updateContent(id, e.target.value); resize() }}
              onKeyDown={handleTextareaKey}
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
              <p style={{
                flex: 1,
                margin: 0,
                fontSize: '14px',
                lineHeight: '1.75',
                letterSpacing: '-0.01em',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                minHeight: '1.5rem',
                color: node.content ? textColor : 'var(--text-card-empty)',
                fontStyle: node.content ? 'normal' : 'italic',
                transition: 'color 180ms ease-out',
              }}>
                {node.content || (isActive ? 'double-click or ⌘↵ to edit' : '')}
              </p>
              {hasChildren && (
                <ChevronRight
                  size={11}
                  style={{
                    flexShrink: 0,
                    marginTop: '5px',
                    color: isActive ? 'var(--text-muted)' : 'var(--text-dim)',
                    transition: 'color 180ms',
                  }}
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Delete button */}
      {(isActive || isAncestor) && !isEditing && (
        <button
          style={{
            position: 'absolute', top: '8px', right: '8px',
            padding: '3px', opacity: 0, color: 'var(--text-muted)',
            borderRadius: '4px', border: 'none', background: 'transparent',
            cursor: 'pointer', transition: 'opacity 150ms, color 150ms', lineHeight: 0,
          }}
          className="group-hover:!opacity-60 hover:!opacity-100 hover:!text-red-500"
          onClick={(e) => { e.stopPropagation(); removeNode(id) }}
          title="Delete"
        >
          <X size={10} />
        </button>
      )}
    </div>
  )
}
