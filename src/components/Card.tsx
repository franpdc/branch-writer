import { useRef, useEffect, useCallback } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Trash2, ChevronRight, PanelRight } from 'lucide-react'
import { useNodeStore, type NodeId, ROOT_ID } from '../store/useNodeStore'

interface CardProps {
  id: NodeId
  isActive: boolean
  isAncestor: boolean
}

export function Card({ id, isActive, isAncestor }: CardProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const node = useNodeStore((s) => s.nodes[id])
  const nodes = useNodeStore((s) => s.nodes)
  const editingId = useNodeStore((s) => s.editingId)
  const sidebarNodeId = useNodeStore((s) => s.sidebarNodeId)
  const setActive = useNodeStore((s) => s.setActive)
  const setEditing = useNodeStore((s) => s.setEditing)
  const setSidebar = useNodeStore((s) => s.setSidebar)
  const updateContent = useNodeStore((s) => s.updateContent)
  const removeNode = useNodeStore((s) => s.removeNode)
  const addSiblingBelow = useNodeStore((s) => s.addSiblingBelow)
  const hasChildren = useNodeStore((s) =>
    Object.values(s.nodes).some((n) => n.parentId === id),
  )
  const hasBody = useNodeStore((s) => {
    const body = s.nodes[id]?.body ?? ''
    return body.replace(/<[^>]*>/g, '').trim().length > 0
  })

  const isEditing = editingId === id
  const isSidebarOpen = sidebarNodeId === id
  const isSomeoneElseEditing = !!editingId && !isEditing

  const cardState: 'editing' | 'active' | 'ancestor' | 'default' = isEditing
    ? 'editing'
    : isActive || isSidebarOpen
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
    if (!isEditing) {
      setActive(id)
      if (sidebarNodeId) setSidebar(id)
    }
  }

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    setActive(id)
    setEditing(id)
  }

  const siblings = node
    ? Object.values(nodes)
        .filter((n) => n.parentId === node.parentId)
        .sort((a, b) => a.order - b.order)
    : []
  const myIndex = siblings.findIndex((s) => s.id === id)

  const handleTextareaKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const isMod = e.ctrlKey || e.metaKey
    if (e.key === 'Escape' || (isMod && e.key === 'Enter')) {
      e.preventDefault()
      setEditing(null)
      return
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      addSiblingBelow(id)
      return
    }
    if (e.key === 'ArrowUp' && !isMod && !e.shiftKey) {
      if (myIndex > 0) {
        e.preventDefault()
        setEditing(null)
        setActive(siblings[myIndex - 1].id)
      }
      return
    }
    if (e.key === 'ArrowDown' && !isMod && !e.shiftKey) {
      if (myIndex < siblings.length - 1) {
        e.preventDefault()
        setEditing(null)
        setActive(siblings[myIndex + 1].id)
      }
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
    isEditing || isActive || isSidebarOpen
      ? 'var(--text-card-active)'
      : isAncestor
      ? 'var(--text-card-ancestor)'
      : 'var(--text-card-default)'

  return (
    <div
      ref={setNodeRef}
      style={dndStyle}
      data-no-deselect="true"
      className={`group relative animate-card-in ${isSomeoneElseEditing ? 'card-dimmed' : ''}`}
    >
      {/* Whole card is the drag target — listeners disabled while editing */}
      <div
        data-state={cardState}
        className="card"
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
        {...attributes}
        {...(isEditing ? {} : listeners)}
      >
        <div style={{ padding: '10px 14px 12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {isEditing ? (
            <textarea
              ref={textareaRef}
              value={node.content}
              placeholder="Title..."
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
                fontSize: '13px',
                lineHeight: '1.5',
                letterSpacing: '-0.01em',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                color: node.content ? textColor : 'var(--text-card-empty)',
                fontStyle: node.content ? 'normal' : 'italic',
                transition: 'color 100ms ease-out',
              }}>
                {node.content || (isActive || isSidebarOpen ? 'double-click to name…' : '')}
              </p>
              {hasChildren && (
                <ChevronRight
                  size={11}
                  style={{
                    flexShrink: 0,
                    marginTop: '3px',
                    color: isActive || isSidebarOpen ? 'var(--text-muted)' : 'var(--text-dim)',
                    transition: 'color 100ms',
                  }}
                />
              )}
            </div>
          )}

          {/* Body indicator dot */}
          {hasBody && !isEditing && (
            <div style={{
              width: '5px', height: '5px', borderRadius: '50%',
              background: isActive || isSidebarOpen ? 'var(--accent)' : 'var(--text-dim)',
              alignSelf: 'flex-end',
              transition: 'background 100ms',
              flexShrink: 0,
            }} />
          )}
        </div>
      </div>

      {/* Action buttons — shown on group hover */}
      {!isEditing && (
        <div
          className="card-actions"
          style={{ position: 'absolute', top: '6px', right: '6px', display: 'flex', gap: '2px' }}
        >
          <button
            className="card-action-btn"
            onClick={(e) => { e.stopPropagation(); setSidebar(id) }}
            title="Open note"
          >
            <PanelRight size={12} />
          </button>
          <button
            className="card-action-btn card-action-btn--delete"
            onClick={(e) => { e.stopPropagation(); removeNode(id) }}
            title="Delete"
          >
            <Trash2 size={12} />
          </button>
        </div>
      )}
    </div>
  )
}
