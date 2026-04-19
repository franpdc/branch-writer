import { Fragment } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Plus, X } from 'lucide-react'
import shallow from 'zustand/shallow'
import { useNodeStore, type NodeId, ROOT_ID } from '../store/useNodeStore'
import { Card } from './Card'

interface ColumnProps {
  parentId: NodeId
  onClose?: () => void
}

export function Column({ parentId, onClose }: ColumnProps) {
  const activePath = useNodeStore((s) => s.activePath)

  const cardIds = useNodeStore(
    (s) =>
      Object.values(s.nodes)
        .filter((n) => n.parentId === parentId)
        .sort((a, b) => a.order - b.order)
        .map((n) => n.id),
    shallow,
  )

  const parentLabel = useNodeStore((s) => {
    if (parentId === ROOT_ID) return null
    const content = s.nodes[parentId]?.content ?? ''
    return content.split('\n')[0].trim() || null
  })

  const addRootCard = useNodeStore((s) => s.addRootCard)
  const addSiblingBelow = useNodeStore((s) => s.addSiblingBelow)
  const addFirstChild = useNodeStore((s) => s.addFirstChild)
  const dragState = useNodeStore((s) => s.dragState)

  const { setNodeRef, isOver } = useDroppable({ id: `col-drop-${parentId}` })
  const isRootColumn = parentId === ROOT_ID

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (cardIds.length > 0) addSiblingBelow(cardIds[cardIds.length - 1])
    else if (isRootColumn) addRootCard()
    else addFirstChild(parentId)
  }

  return (
    <div
      className="animate-col-in"
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '300px',
        flexShrink: 0,
        borderRight: '1px solid var(--border-divider)',
        background: isOver ? 'var(--card-bg-hover)' : 'transparent',
        transition: 'background 150ms',
      }}
    >
      {/* Column header */}
      <div style={{ padding: '20px 16px 10px', minHeight: '52px', display: 'flex', alignItems: 'flex-end', gap: '6px' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          {isRootColumn ? (
            <span style={{ fontSize: '10px', color: 'var(--col-header)', letterSpacing: '0.18em', textTransform: 'uppercase', fontWeight: 500 }}>
              Document
            </span>
          ) : parentLabel ? (
            <p style={{
              margin: 0, fontSize: '11px', color: 'var(--col-header)', lineHeight: 1.4,
              overflow: 'hidden', display: '-webkit-box',
              WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
            }}>
              {parentLabel}
            </p>
          ) : (
            <span style={{ fontSize: '11px', color: 'var(--col-empty)', fontStyle: 'italic' }}>Untitled</span>
          )}
        </div>
        {onClose && (
          <button
            data-no-deselect="true"
            onClick={onClose}
            title="Close column"
            style={{
              flexShrink: 0, padding: '2px', background: 'transparent', border: 'none',
              color: 'var(--text-dim)', cursor: 'pointer', lineHeight: 0, borderRadius: '4px',
              transition: 'color 120ms',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--text-muted)' }}
            onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-dim)' }}
          >
            <X size={11} />
          </button>
        )}
      </div>

      {/* Cards */}
      <div
        ref={setNodeRef}
        style={{ flex: 1, overflowY: 'auto', padding: '0 12px 24px', display: 'flex', flexDirection: 'column', gap: '6px' }}
      >
        <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
          {cardIds.map((id) => (
            <Fragment key={id}>
              {dragState.activeId && dragState.overId === id && dragState.activeId !== id && (
                <div className="drop-indicator" />
              )}
              <Card
                id={id}
                isActive={activePath[activePath.length - 1] === id}
                isAncestor={activePath.includes(id) && activePath[activePath.length - 1] !== id}
              />
            </Fragment>
          ))}
        </SortableContext>

        {cardIds.length === 0 && !isRootColumn && (
          <p style={{ margin: 0, fontSize: '11px', color: 'var(--col-empty)', fontStyle: 'italic', padding: '12px 4px' }}>
            No children yet
          </p>
        )}

        {/* Add card button */}
        <button
          data-no-deselect="true"
          onClick={handleAdd}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = 'var(--add-btn-hover)'
            e.currentTarget.style.background = 'var(--add-btn-hover-bg)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = 'var(--add-btn)'
            e.currentTarget.style.background = 'transparent'
          }}
          style={{
            display: 'flex', alignItems: 'center', gap: '6px',
            padding: '6px 8px', marginTop: '4px',
            fontSize: '11px', color: 'var(--add-btn)',
            background: 'transparent', border: 'none', borderRadius: '6px',
            cursor: 'pointer', alignSelf: 'flex-start',
            transition: 'color 150ms, background 150ms',
          }}
        >
          <Plus size={11} />
          Add card
        </button>
      </div>
    </div>
  )
}
