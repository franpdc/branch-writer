import { useEffect, useCallback, useRef, useState } from 'react'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { AlignLeft, Archive, Sun, Moon, GitBranch } from 'lucide-react'
import { useNodeStore, ROOT_ID } from './store/useNodeStore'
import { Column } from './components/Column'
import { StashPanel } from './components/StashPanel'
import { LinearView } from './components/LinearView'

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
        onClick={onAdd}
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
  const columnsRef = useRef<HTMLDivElement>(null)
  const { theme, toggle: toggleTheme } = useTheme()

  const activePath = useNodeStore((s) => s.activePath)
  const editingId = useNodeStore((s) => s.editingId)
  const nodes = useNodeStore((s) => s.nodes)
  const hasContent = useNodeStore((s) =>
    Object.values(s.nodes).some((n) => n.parentId === ROOT_ID),
  )

  const setActive = useNodeStore((s) => s.setActive)
  const setEditing = useNodeStore((s) => s.setEditing)
  const addSiblingBelow = useNodeStore((s) => s.addSiblingBelow)
  const addSiblingAbove = useNodeStore((s) => s.addSiblingAbove)
  const addFirstChild = useNodeStore((s) => s.addFirstChild)
  const addRootCard = useNodeStore((s) => s.addRootCard)
  const getChildren = useNodeStore((s) => s.getChildren)
  const reorderSiblings = useNodeStore((s) => s.reorderSiblings)
  const stashNode = useNodeStore((s) => s.stashNode)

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
      if (target.tagName === 'TEXTAREA') return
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
        else if (e.shiftKey && e.key === 'Tab') { e.preventDefault(); navigateLeft() }
        else if (e.key === 'Escape') setActive(null)
      } else {
        if (e.key === 'Enter') { e.preventDefault(); addRootCard() }
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [
    editingId, activeId, addSiblingBelow, addSiblingAbove, addFirstChild,
    addRootCard, setEditing, setActive, navigatePrev, navigateNext, navigateLeft, navigateRight,
  ])

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    if (over.id === 'stash-drop-zone') { stashNode(String(active.id)); return }
    const activeNode = nodes[String(active.id)]
    const overNode = nodes[String(over.id)]
    if (!activeNode || !overNode || activeNode.parentId !== overNode.parentId) return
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
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <div
        style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: 'var(--bg-page)' }}
        onClick={() => { if (!editingId) setActive(null) }}
      >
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
                onClick={(e) => { if (e.target === e.currentTarget && !editingId) setActive(null) }}
              >
                {/* Inner wrapper: auto-centers via margin: auto */}
                <div style={{
                  display: 'flex',
                  alignItems: 'stretch',
                  alignSelf: 'stretch',
                  margin: '0 auto',
                  minWidth: 'max-content',
                }}>
                  {columnParents.map((parentId) => (
                    <Column key={`col-${parentId}`} parentId={parentId} />
                  ))}
                </div>
              </div>

              {stashOpen && <StashPanel />}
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
                ['⌘↓', 'sibling'], ['⌘↑', 'above'], ['⌘→', 'child'],
                ['⌘↵', 'edit'], ['⇧Tab', 'up'], ['↑↓←→', 'navigate'],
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
    </DndContext>
  )
}
