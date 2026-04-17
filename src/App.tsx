import { useEffect, useCallback, useRef, useState } from 'react'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { AlignLeft, Archive } from 'lucide-react'
import { useNodeStore, ROOT_ID } from './store/useNodeStore'
import { Column } from './components/Column'
import { StashPanel } from './components/StashPanel'
import { LinearView } from './components/LinearView'

export default function App() {
  const [showLinear, setShowLinear] = useState(false)
  const [stashOpen, setStashOpen] = useState(false)
  const columnsRef = useRef<HTMLDivElement>(null)

  const activePath = useNodeStore((s) => s.activePath)
  const editingId = useNodeStore((s) => s.editingId)
  const nodes = useNodeStore((s) => s.nodes)
  const setActive = useNodeStore((s) => s.setActive)
  const setEditing = useNodeStore((s) => s.setEditing)
  const addSiblingBelow = useNodeStore((s) => s.addSiblingBelow)
  const addSiblingAbove = useNodeStore((s) => s.addSiblingAbove)
  const addFirstChild = useNodeStore((s) => s.addFirstChild)
  const addRootCard = useNodeStore((s) => s.addRootCard)
  const getChildren = useNodeStore((s) => s.getChildren)
  const reorderSiblings = useNodeStore((s) => s.reorderSiblings)
  const stashNode = useNodeStore((s) => s.stashNode)

  // Columns = [ROOT_ID, ...activePath]
  // Column k has parentId=columnParents[k], active card=activePath[k]
  const columnParents = [ROOT_ID, ...activePath]

  // Scroll to rightmost column when depth changes
  useEffect(() => {
    if (columnsRef.current) {
      columnsRef.current.scrollTo({
        left: columnsRef.current.scrollWidth,
        behavior: 'smooth',
      })
    }
  }, [activePath.length])

  const activeId = activePath[activePath.length - 1] ?? null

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

  // Global keyboard handler (fires when not editing)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      // If editing, let the textarea handle its own keys
      if (target.tagName === 'TEXTAREA') return

      const isMod = e.ctrlKey || e.metaKey

      if (activeId) {
        if (isMod && e.key === 'Enter') {
          e.preventDefault()
          setEditing(activeId)
        } else if (isMod && e.key === 'ArrowDown') {
          e.preventDefault()
          addSiblingBelow(activeId)
        } else if (isMod && e.key === 'ArrowUp') {
          e.preventDefault()
          addSiblingAbove(activeId)
        } else if (isMod && e.key === 'ArrowRight') {
          e.preventDefault()
          addFirstChild(activeId)
        } else if (!isMod && e.key === 'ArrowUp') {
          e.preventDefault()
          navigatePrev()
        } else if (!isMod && e.key === 'ArrowDown') {
          e.preventDefault()
          navigateNext()
        } else if (!isMod && e.key === 'ArrowLeft') {
          e.preventDefault()
          navigateLeft()
        } else if (!isMod && e.key === 'ArrowRight') {
          e.preventDefault()
          navigateRight()
        } else if (e.key === 'Escape') {
          setActive(null)
        }
      } else {
        // No card selected — create first card on Enter
        if (e.key === 'Enter' || (isMod && e.key === 'Enter')) {
          e.preventDefault()
          addRootCard()
        }
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [
    editingId,
    activeId,
    addSiblingBelow,
    addSiblingAbove,
    addFirstChild,
    addRootCard,
    setEditing,
    setActive,
    navigatePrev,
    navigateNext,
    navigateLeft,
    navigateRight,
  ])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  )

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return

    if (over.id === 'stash-drop-zone') {
      stashNode(String(active.id))
      return
    }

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

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <div
        className="flex flex-col h-screen overflow-hidden" style={{ background: '#0a0a0a' }}
        onClick={() => { if (!editingId) setActive(null) }}
      >
        {/* Header */}
        <header
          className="flex items-center justify-between px-5 py-2 border-b border-graphite-900 shrink-0"
          style={{ background: '#0d0d0d' }}
          onClick={(e) => e.stopPropagation()}
        >
          <span className="text-graphite-700 font-mono text-[10px] tracking-[0.2em] uppercase select-none">
            BranchWriter
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setShowLinear(true)}
              className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] rounded text-graphite-600 hover:text-graphite-200 hover:bg-graphite-900 transition-colors duration-150"
            >
              <AlignLeft size={11} />
              Compile
            </button>
            <button
              onClick={() => setStashOpen((v) => !v)}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] rounded transition-colors duration-150 ${
                stashOpen
                  ? 'text-graphite-300 bg-graphite-900'
                  : 'text-graphite-600 hover:text-graphite-200 hover:bg-graphite-900'
              }`}
            >
              <Archive size={11} />
              Stash
            </button>
          </div>
        </header>

        {/* Main */}
        <div className="flex flex-1 overflow-hidden">
          {/* Columns — horizontally scrollable */}
          <div
            ref={columnsRef}
            className="flex flex-1 overflow-x-auto overflow-y-hidden"
            onClick={(e) => {
              if (e.target === e.currentTarget && !editingId) setActive(null)
            }}
          >
            {columnParents.map((parentId) => (
              <Column
                key={`col-${parentId}`}
                parentId={parentId}
              />
            ))}
          </div>

          {stashOpen && <StashPanel />}
        </div>

        {/* Footer shortcuts */}
        <footer
          className="flex items-center gap-4 px-5 py-1.5 border-t border-graphite-900 shrink-0"
          style={{ background: '#0d0d0d' }}
          onClick={(e) => e.stopPropagation()}
        >
          {[
            ['⌘↓', 'below'],
            ['⌘↑', 'above'],
            ['⌘→', 'child'],
            ['⌘↵', 'edit'],
            ['↑↓←→', 'navigate'],
            ['Esc', 'deselect'],
          ].map(([key, label]) => (
            <span key={key} className="flex items-center gap-1 text-[10px] text-graphite-800">
              <kbd className="font-mono text-graphite-700">{key}</kbd>
              {label}
            </span>
          ))}
        </footer>
      </div>

      {showLinear && <LinearView onClose={() => setShowLinear(false)} />}
    </DndContext>
  )
}
