import { useEffect, useCallback, useRef, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragOverEvent,
  type DragEndEvent,
} from '@dnd-kit/core'
import { AlignLeft, Archive, Sun, Moon, GitBranch, Trash2 } from 'lucide-react'
import { useNodeStore, ROOT_ID } from './store/useNodeStore'
import { Column } from './components/Column'
import { StashPanel } from './components/StashPanel'
import { TrashPanel } from './components/TrashPanel'
import { LinearView } from './components/LinearView'
import { EditorSidebar } from './components/EditorSidebar'

// ── Theme ──────────────────────────────────────────────────
type Theme = 'light' | 'dark'

function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem('bw-theme')
    return (saved as Theme) ?? 'dark'
  })
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('bw-theme', theme)
  }, [theme])
  const toggle = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))
  return { theme, toggle }
}

// ── Welcome screen ──────────────────────────────────────────
function WelcomeScreen({ onAdd }: { onAdd: () => void }) {
  return (
    <div
      className="animate-welcome-in"
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '28px',
        padding: '40px',
      }}
    >
      {/* Logo mark */}
      <div style={{
        width: '60px', height: '60px',
        borderRadius: '16px',
        border: '1px solid var(--border-divider)',
        background: 'var(--card-bg)',
        boxShadow: 'var(--card-shadow)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <GitBranch size={26} style={{ color: 'var(--accent)' }} />
      </div>

      {/* Wordmark + tagline */}
      <div style={{ textAlign: 'center' }}>
        <h1 style={{
          margin: 0,
          fontSize: '24px',
          fontWeight: 300,
          letterSpacing: '-0.04em',
          color: 'var(--text-primary)',
        }}>
          BranchWriter
        </h1>
        <p style={{
          margin: '8px 0 0',
          fontSize: '12px',
          color: 'var(--text-muted)',
          letterSpacing: '0.04em',
        }}>
          Think in branches. Write in flow.
        </p>
      </div>

      {/* Primary action */}
      <button
        onClick={(e) => { e.stopPropagation(); onAdd() }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = 'var(--accent)'
          e.currentTarget.style.color = '#fff'
          e.currentTarget.style.borderColor = 'var(--accent)'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = 'transparent'
          e.currentTarget.style.color = 'var(--accent)'
          e.currentTarget.style.borderColor = 'var(--accent)'
        }}
        style={{
          padding: '9px 24px',
          fontSize: '13px',
          fontWeight: 400,
          letterSpacing: '-0.01em',
          color: 'var(--accent)',
          background: 'transparent',
          border: '1px solid var(--accent)',
          borderRadius: '8px',
          cursor: 'pointer',
          transition: 'background 160ms, color 160ms',
          fontFamily: 'inherit',
        }}
      >
        + New card
      </button>

      <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-dim)' }}>
        or press <kbd style={{ fontFamily: 'monospace', color: 'var(--text-muted)' }}>Enter</kbd>
      </p>
    </div>
  )
}

// ── App ─────────────────────────────────────────────────────
export default function App() {
  const [showLinear, setShowLinear] = useState(false)
  const [stashOpen, setStashOpen] = useState(false)
  const [trashOpen, setTrashOpen] = useState(false)
  const columnsRef = useRef<HTMLDivElement>(null)
  const { theme, toggle: toggleTheme } = useTheme()

  const activePath = useNodeStore((s) => s.activePath)
  const editingId = useNodeStore((s) => s.editingId)
  const nodes = useNodeStore((s) => s.nodes)
  const hasContent = useNodeStore((s) =>
    Object.values(s.nodes).some((n) => n.parentId === ROOT_ID),
  )

  const sidebarNodeId = useNodeStore((s) => s.sidebarNodeId)
  const setActive = useNodeStore((s) => s.setActive)
  const setEditing = useNodeStore((s) => s.setEditing)
  const setSidebar = useNodeStore((s) => s.setSidebar)
  const addSiblingBelow = useNodeStore((s) => s.addSiblingBelow)
  const addSiblingAbove = useNodeStore((s) => s.addSiblingAbove)
  const addFirstChild = useNodeStore((s) => s.addFirstChild)
  const addRootCard = useNodeStore((s) => s.addRootCard)
  const getChildren = useNodeStore((s) => s.getChildren)
  const removeNode = useNodeStore((s) => s.removeNode)
  const reorderSiblings = useNodeStore((s) => s.reorderSiblings)
  const moveNode = useNodeStore((s) => s.moveNode)
  const stashNode = useNodeStore((s) => s.stashNode)
  const setDragState = useNodeStore((s) => s.setDragState)

  const [dragActiveId, setDragActiveId] = useState<string | null>(null)

  // Always-fresh ref for editingId — avoids stale closures in event handlers
  const editingIdRef = useRef(editingId)
  useEffect(() => { editingIdRef.current = editingId }, [editingId])

  // Deselect when pressing on empty canvas space.
  // Uses mousedown (not click) so it fires before React's synthetic events
  // and is unaffected by stopPropagation in card handlers.
  // data-no-deselect guards cards, sidebar, and stash panel.
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (
        target.closest('[data-no-deselect]') ||
        target.closest('header') ||
        target.closest('footer')
      ) return
      setSidebar(null)
      setEditing(null)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [setActive, setSidebar])

  // Column 0 = ROOT_ID, column k = activePath[k-1]
  const columnParents = [ROOT_ID, ...activePath]
  const activeId = activePath[activePath.length - 1] ?? null

  // Scroll right when depth grows
  useEffect(() => {
    if (columnsRef.current) {
      columnsRef.current.scrollTo({ left: columnsRef.current.scrollWidth, behavior: 'smooth' })
    }
  }, [activePath.length])

  // Navigation helpers
  const navigatePrev = useCallback(() => {
    if (!activeId) return
    const node = nodes[activeId]
    if (!node) return
    const siblings = Object.values(nodes)
      .filter((n) => n.parentId === node.parentId)
      .sort((a, b) => a.order - b.order)
    const idx = siblings.findIndex((s) => s.id === activeId)
    if (idx > 0) setActive(siblings[idx - 1].id)
  }, [activeId, nodes, setActive])

  const navigateNext = useCallback(() => {
    if (!activeId) return
    const node = nodes[activeId]
    if (!node) return
    const siblings = Object.values(nodes)
      .filter((n) => n.parentId === node.parentId)
      .sort((a, b) => a.order - b.order)
    const idx = siblings.findIndex((s) => s.id === activeId)
    if (idx < siblings.length - 1) setActive(siblings[idx + 1].id)
  }, [activeId, nodes, setActive])

  const navigateLeft = useCallback(() => {
    if (activePath.length > 1) setActive(activePath[activePath.length - 2])
    else setActive(null)
  }, [activePath, setActive])

  const navigateRight = useCallback(() => {
    if (!activeId) return
    const children = getChildren(activeId)
    if (children.length > 0) setActive(children[0].id)
  }, [activeId, getChildren, setActive])

  // Global keyboard handler
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT' || target.isContentEditable) return
      const isMod = e.ctrlKey || e.metaKey

      if (activeId) {
        if (isMod && e.key === 'Enter') { e.preventDefault(); setEditing(activeId) }
        else if (isMod && e.key === 'ArrowDown') { e.preventDefault(); addSiblingBelow(activeId) }
        else if (isMod && e.key === 'ArrowUp') { e.preventDefault(); addSiblingAbove(activeId) }
        else if (isMod && e.key === 'ArrowRight') { e.preventDefault(); addFirstChild(activeId) }
        else if (!isMod && e.key === 'ArrowUp') { e.preventDefault(); navigatePrev() }
        else if (!isMod && e.key === 'ArrowDown') { e.preventDefault(); navigateNext() }
        else if (!isMod && e.key === 'ArrowLeft') { e.preventDefault(); navigateLeft() }
        else if (!isMod && e.key === 'ArrowRight') { e.preventDefault(); navigateRight() }
        else if (!isMod && e.key === 'Enter') { e.preventDefault(); setSidebar(activeId) }
        else if (!isMod && (e.key === 'Backspace' || e.key === 'Delete')) { e.preventDefault(); removeNode(activeId) }
        else if (e.shiftKey && e.key === 'Tab') { e.preventDefault(); navigateLeft() }
        else if (e.key === 'Escape') { setSidebar(null); setActive(null) }
      } else {
        if (!isMod && e.key === 'Enter') { e.preventDefault(); addRootCard() }
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [
    activeId, addSiblingBelow, addSiblingAbove, addFirstChild,
    addRootCard, setEditing, setActive, setSidebar, removeNode, navigatePrev, navigateNext, navigateLeft, navigateRight,
  ])

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  const handleDragStart = (event: DragStartEvent) => {
    const id = String(event.active.id)
    setDragActiveId(id)
    setDragState({ activeId: id, overId: null })
  }

  const handleDragOver = (event: DragOverEvent) => {
    setDragState({
      activeId: String(event.active.id),
      overId: event.over ? String(event.over.id) : null,
    })
  }

  const handleDragEnd = (event: DragEndEvent) => {
    setDragActiveId(null)
    setDragState({ activeId: null, overId: null })
    const { active, over } = event
    if (!over || active.id === over.id) return
    if (over.id === 'stash-drop-zone') { stashNode(String(active.id)); return }

    const activeNode = nodes[String(active.id)]
    if (!activeNode) return

    // Dropped onto a column's empty drop zone
    if (String(over.id).startsWith('col-drop-')) {
      const targetParentId = String(over.id).replace('col-drop-', '')
      if (activeNode.parentId === targetParentId) return
      const colChildren = Object.values(nodes)
        .filter((n) => n.parentId === targetParentId)
        .sort((a, b) => a.order - b.order)
      const newOrder = colChildren.length > 0 ? colChildren[colChildren.length - 1].order + 1 : 0
      moveNode(String(active.id), targetParentId, newOrder)
      return
    }

    const overNode = nodes[String(over.id)]
    if (!overNode) return

    if (activeNode.parentId === overNode.parentId) {
      // Same column: reorder
      const siblings = Object.values(nodes)
        .filter((n) => n.parentId === activeNode.parentId)
        .sort((a, b) => a.order - b.order)
      const oldIdx = siblings.findIndex((s) => s.id === active.id)
      const newIdx = siblings.findIndex((s) => s.id === over.id)
      if (oldIdx === -1 || newIdx === -1) return
      const reordered = [...siblings]
      reordered.splice(oldIdx, 1)
      reordered.splice(newIdx, 0, siblings[oldIdx])
      reorderSiblings(activeNode.parentId, reordered.map((s) => s.id))
    } else {
      // Cross-column: move to over node's parent at over node's position
      moveNode(String(active.id), overNode.parentId, overNode.order)
    }
  }

  // ── Shared button style helper ─────────────────────────
  const headerBtn = (active = false): React.CSSProperties => ({
    display: 'flex', alignItems: 'center', gap: '5px',
    padding: '4px 10px', fontSize: '11px', borderRadius: '6px', border: 'none',
    background: active ? 'var(--border-divider)' : 'transparent',
    color: active ? 'var(--text-secondary)' : 'var(--text-muted)',
    cursor: 'pointer', fontFamily: 'inherit',
    transition: 'background 150ms, color 150ms',
  })

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: 'var(--bg-page)' }}>
        {/* ── Header ─────────────────────────────────── */}
        <header
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '8px 20px', flexShrink: 0,
            background: 'var(--bg-header)', borderBottom: '1px solid var(--border-divider)',
            transition: 'background 280ms',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <span style={{
            fontFamily: 'monospace', fontSize: '10px', color: 'var(--text-dim)',
            letterSpacing: '0.2em', textTransform: 'uppercase', userSelect: 'none',
          }}>
            BranchWriter
          </span>

          <div style={{ display: 'flex', gap: '2px', alignItems: 'center' }}>
            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Switch to light' : 'Switch to dark'}
              style={headerBtn()}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--border-divider)'; e.currentTarget.style.color = 'var(--text-secondary)' }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-muted)' }}
            >
              {theme === 'dark' ? <Sun size={12} /> : <Moon size={12} />}
            </button>

            <button
              onClick={() => setShowLinear(true)}
              style={headerBtn()}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--border-divider)'; e.currentTarget.style.color = 'var(--text-secondary)' }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-muted)' }}
            >
              <AlignLeft size={11} /> Compile
            </button>

            <button
              onClick={() => setStashOpen((v) => !v)}
              style={headerBtn(stashOpen)}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--border-divider)'; e.currentTarget.style.color = 'var(--text-secondary)' }}
              onMouseLeave={(e) => { e.currentTarget.style.background = stashOpen ? 'var(--border-divider)' : 'transparent'; e.currentTarget.style.color = stashOpen ? 'var(--text-secondary)' : 'var(--text-muted)' }}
            >
              <Archive size={11} /> Stash
            </button>

            <button
              onClick={() => setTrashOpen((v) => !v)}
              style={headerBtn(trashOpen)}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--border-divider)'; e.currentTarget.style.color = 'var(--text-secondary)' }}
              onMouseLeave={(e) => { e.currentTarget.style.background = trashOpen ? 'var(--border-divider)' : 'transparent'; e.currentTarget.style.color = trashOpen ? 'var(--text-secondary)' : 'var(--text-muted)' }}
            >
              <Trash2 size={11} /> Trash
            </button>
          </div>
        </header>

        {/* ── Main ───────────────────────────────────── */}
        {!hasContent ? (
          <WelcomeScreen onAdd={addRootCard} />
        ) : (
          <>
            <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
              {/* Columns — centered when few, scrollable when many */}
              <div
                ref={columnsRef}
                style={{ flex: 1, overflowX: 'auto', overflowY: 'hidden', display: 'flex' }}
              >
                {/* Inner wrapper: auto-centers via margin: auto */}
                <div style={{
                  display: 'flex',
                  alignItems: 'stretch',
                  alignSelf: 'stretch',
                  margin: '0 auto',
                  minWidth: 'max-content',
                }}>
                  {columnParents.map((parentId, idx) => (
                    <Column
                      key={`col-${parentId}`}
                      parentId={parentId}
                      onClose={idx > 0
                        ? () => idx === 1 ? setActive(null) : setActive(activePath[idx - 2])
                        : undefined}
                    />
                  ))}
                </div>
              </div>

              {stashOpen && <StashPanel />}
              {trashOpen && <TrashPanel onClose={() => setTrashOpen(false)} />}
              {sidebarNodeId && (
                <EditorSidebar
                  nodeId={sidebarNodeId}
                  onClose={() => setSidebar(null)}
                />
              )}
            </div>

            {/* ── Footer ───────────────────────────── */}
            <footer
              style={{
                display: 'flex', alignItems: 'center', gap: '16px',
                padding: '6px 20px', flexShrink: 0,
                background: 'var(--bg-header)', borderTop: '1px solid var(--border-divider)',
                transition: 'background 280ms',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {[
                ['↑↓←→', 'navigate'], ['↵', 'expand'], ['⌫', 'delete'],
                ['⌘↓', 'sibling'], ['⌘↑', 'above'], ['⌘→', 'child'], ['⌘↵', 'edit'],
              ].map(([key, label]) => (
                <span key={key} style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10px', color: 'var(--text-dim)' }}>
                  <kbd style={{ fontFamily: 'monospace', color: 'var(--col-header)' }}>{key}</kbd>
                  {label}
                </span>
              ))}
            </footer>
          </>
        )}
      </div>

      {showLinear && <LinearView onClose={() => setShowLinear(false)} />}

      <DragOverlay dropAnimation={null}>
        {dragActiveId && nodes[dragActiveId] ? (
          <div style={{
            borderRadius: '10px',
            border: '1px solid var(--card-border-active)',
            background: 'var(--card-bg-editing)',
            boxShadow: '0 8px 32px rgba(0,0,0,.4)',
            padding: '10px 16px',
            opacity: 0.9,
            cursor: 'grabbing',
            width: '276px',
          }}>
            <p style={{
              margin: 0, fontSize: '14px', lineHeight: '1.75',
              letterSpacing: '-0.01em', color: 'var(--text-card-active)',
              whiteSpace: 'pre-wrap', wordBreak: 'break-word',
            }}>
              {nodes[dragActiveId].content || 'empty card'}
            </p>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}
