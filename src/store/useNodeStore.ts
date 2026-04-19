import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { nanoid } from '../utils/nanoid'

export type NodeId = string

export interface BranchNode {
  id: NodeId
  content: string   // title
  body: string      // rich text HTML
  parentId: NodeId | null
  order: number
  _trashParentId?: NodeId | null
  _trashOrder?: number
}

export type NodeMap = Record<NodeId, BranchNode>

export const ROOT_ID = 'root'

function childrenOf(nodes: NodeMap, parentId: NodeId | null): BranchNode[] {
  return Object.values(nodes)
    .filter((n) => n.parentId === parentId)
    .sort((a, b) => a.order - b.order)
}

function descendants(nodes: NodeMap, id: NodeId): NodeId[] {
  return childrenOf(nodes, id).flatMap((c) => [c.id, ...descendants(nodes, c.id)])
}

function buildPath(nodes: NodeMap, id: NodeId): NodeId[] {
  const path: NodeId[] = []
  let node: BranchNode | undefined = nodes[id]
  while (node) {
    path.unshift(node.id)
    if (!node.parentId || node.parentId === ROOT_ID) break
    node = nodes[node.parentId]
  }
  return path
}

interface NodeStore {
  nodes: NodeMap
  stash: NodeId[]
  trash: NodeId[]
  activePath: NodeId[]
  editingId: NodeId | null
  sidebarNodeId: NodeId | null
  dragState: { activeId: string | null; overId: string | null }

  getChildren: (parentId: NodeId | null) => BranchNode[]

  setActive: (id: NodeId | null) => void
  setEditing: (id: NodeId | null) => void
  activateAndEdit: (id: NodeId) => void
  setSidebar: (id: NodeId | null) => void
  setDragState: (s: { activeId: string | null; overId: string | null }) => void

  addRootCard: () => void
  addSiblingBelow: (id: NodeId) => void
  addSiblingAbove: (id: NodeId) => void
  addFirstChild: (id: NodeId) => void

  updateContent: (id: NodeId, content: string) => void
  updateBody: (id: NodeId, body: string) => void
  removeNode: (id: NodeId) => void
  reorderSiblings: (parentId: NodeId | null, orderedIds: NodeId[]) => void
  moveNode: (id: NodeId, newParentId: NodeId | null, newOrder: number) => void

  stashNode: (id: NodeId) => void
  unstashNode: (id: NodeId) => void

  restoreFromTrash: (id: NodeId) => void
  deleteForever: (id: NodeId) => void
  emptyTrash: () => void
}

export const useNodeStore = create<NodeStore>()(
  persist(
    (set, get) => ({
  nodes: {},
  stash: [],
  trash: [],
  activePath: [],
  editingId: null,
  sidebarNodeId: null,
  dragState: { activeId: null, overId: null },

  getChildren: (parentId) => childrenOf(get().nodes, parentId),

  setActive: (id) => {
    if (!id) { set({ activePath: [], editingId: null, sidebarNodeId: null }); return }
    const path = buildPath(get().nodes, id)
    set({ activePath: path, editingId: null })
  },

  setEditing: (id) => set({ editingId: id }),

  activateAndEdit: (id) => {
    const path = buildPath(get().nodes, id)
    set({ activePath: path, editingId: id, sidebarNodeId: id })
  },

  setSidebar: (id) => {
    if (!id) { set({ sidebarNodeId: null }); return }
    const path = buildPath(get().nodes, id)
    set({ activePath: path, sidebarNodeId: id, editingId: null })
  },

  setDragState: (dragState) => set({ dragState }),

  addRootCard: () => {
    const { nodes } = get()
    const newId = nanoid()
    const topLevel = childrenOf(nodes, ROOT_ID)
    const maxOrder = topLevel.reduce((m, c) => Math.max(m, c.order), -1)
    const updated: NodeMap = {
      ...nodes,
      [newId]: { id: newId, content: '', body: '', parentId: ROOT_ID, order: maxOrder + 1 },
    }
    set({ nodes: updated, activePath: [newId], editingId: newId, sidebarNodeId: null })
  },

  addSiblingBelow: (id) => {
    const { nodes } = get()
    const node = nodes[id]
    if (!node) return
    const newId = nanoid()
    const updated: NodeMap = { ...nodes }
    childrenOf(nodes, node.parentId).forEach((s) => {
      if (s.order > node.order) updated[s.id] = { ...s, order: s.order + 1 }
    })
    updated[newId] = { id: newId, content: '', body: '', parentId: node.parentId, order: node.order + 1 }
    const path = buildPath(updated, newId)
    set({ nodes: updated, activePath: path, editingId: newId, sidebarNodeId: null })
  },

  addSiblingAbove: (id) => {
    const { nodes } = get()
    const node = nodes[id]
    if (!node) return
    const newId = nanoid()
    const updated: NodeMap = { ...nodes }
    childrenOf(nodes, node.parentId).forEach((s) => {
      if (s.order >= node.order) updated[s.id] = { ...s, order: s.order + 1 }
    })
    updated[newId] = { id: newId, content: '', body: '', parentId: node.parentId, order: node.order }
    const path = buildPath(updated, newId)
    set({ nodes: updated, activePath: path, editingId: newId, sidebarNodeId: null })
  },

  addFirstChild: (id) => {
    const { nodes } = get()
    const newId = nanoid()
    const children = childrenOf(nodes, id)
    const maxOrder = children.reduce((m, c) => Math.max(m, c.order), -1)
    const updated: NodeMap = {
      ...nodes,
      [newId]: { id: newId, content: '', body: '', parentId: id, order: maxOrder + 1 },
    }
    const path = buildPath(updated, newId)
    set({ nodes: updated, activePath: path, editingId: newId, sidebarNodeId: null })
  },

  updateContent: (id, content) =>
    set((state) => ({
      nodes: { ...state.nodes, [id]: { ...state.nodes[id], content } },
    })),

  updateBody: (id, body) =>
    set((state) => ({
      nodes: { ...state.nodes, [id]: { ...state.nodes[id], body } },
    })),

  removeNode: (id) => {
    // Soft delete — moves node (and children) to trash
    set((state) => {
      const node = state.nodes[id]
      if (!node) return state
      const updated = { ...state.nodes }
      childrenOf(state.nodes, node.parentId)
        .filter((s) => s.id !== id)
        .forEach((s, i) => { updated[s.id] = { ...s, order: i } })
      updated[id] = { ...node, parentId: null, order: 0, _trashParentId: node.parentId, _trashOrder: node.order }
      const newPath = state.activePath.includes(id) ? [] : state.activePath
      return {
        nodes: updated,
        trash: state.trash.includes(id) ? state.trash : [id, ...state.trash],
        activePath: newPath,
        editingId: null,
        sidebarNodeId: state.sidebarNodeId === id ? null : state.sidebarNodeId,
      }
    })
  },

  restoreFromTrash: (id) => {
    set((state) => {
      const node = state.nodes[id]
      if (!node) return state
      const origParent = node._trashParentId
      const origOrder = node._trashOrder ?? 0
      // Restore to original parent if it still exists and isn't itself trashed
      const parentValid =
        origParent === ROOT_ID ||
        (origParent != null && state.nodes[origParent] && !state.trash.includes(origParent))
      const targetParent = parentValid ? origParent! : ROOT_ID
      const targetOrder = parentValid
        ? origOrder
        : childrenOf(state.nodes, ROOT_ID).reduce((m, c) => Math.max(m, c.order), -1) + 1
      return {
        nodes: {
          ...state.nodes,
          [id]: { ...node, parentId: targetParent, order: targetOrder, _trashParentId: undefined, _trashOrder: undefined },
        },
        trash: state.trash.filter((t) => t !== id),
      }
    })
  },

  deleteForever: (id) => {
    set((state) => {
      const toRemove = new Set([id, ...descendants(state.nodes, id)])
      const updated: NodeMap = {}
      Object.values(state.nodes).forEach((n) => {
        if (!toRemove.has(n.id)) updated[n.id] = n
      })
      return { nodes: updated, trash: state.trash.filter((t) => t !== id) }
    })
  },

  emptyTrash: () => {
    set((state) => {
      const toRemove = new Set(
        state.trash.flatMap((id) => [id, ...descendants(state.nodes, id)])
      )
      const updated: NodeMap = {}
      Object.values(state.nodes).forEach((n) => {
        if (!toRemove.has(n.id)) updated[n.id] = n
      })
      return { nodes: updated, trash: [] }
    })
  },

  reorderSiblings: (_parentId, orderedIds) => {
    set((state) => {
      const updated: NodeMap = { ...state.nodes }
      orderedIds.forEach((id, i) => {
        if (updated[id]) updated[id] = { ...updated[id], order: i }
      })
      return { nodes: updated }
    })
  },

  moveNode: (id, newParentId, newOrder) => {
    set((state) => {
      const node = state.nodes[id]
      if (!node) return state
      const updated: NodeMap = { ...state.nodes }
      childrenOf(state.nodes, node.parentId)
        .filter((s) => s.id !== id)
        .forEach((s, i) => { updated[s.id] = { ...s, order: i } })
      childrenOf(state.nodes, newParentId)
        .filter((s) => s.id !== id)
        .forEach((s) => {
          if (s.order >= newOrder) updated[s.id] = { ...updated[s.id], order: s.order + 1 }
        })
      updated[id] = { ...node, parentId: newParentId, order: newOrder }
      return { nodes: updated }
    })
  },

  stashNode: (id) => {
    set((state) => {
      const node = state.nodes[id]
      if (!node) return state
      const updated: NodeMap = { ...state.nodes }
      childrenOf(state.nodes, node.parentId)
        .filter((s) => s.id !== id)
        .forEach((s, i) => { updated[s.id] = { ...s, order: i } })
      updated[id] = { ...node, parentId: null, order: 0 }
      const newPath = state.activePath.includes(id) ? [] : state.activePath
      return {
        nodes: updated,
        stash: state.stash.includes(id) ? state.stash : [...state.stash, id],
        activePath: newPath,
        editingId: null,
        sidebarNodeId: state.sidebarNodeId === id ? null : state.sidebarNodeId,
      }
    })
  },

  unstashNode: (id) => {
    set((state) => {
      const node = state.nodes[id]
      if (!node) return state
      const topLevel = childrenOf(state.nodes, ROOT_ID)
      const maxOrder = topLevel.reduce((m, c) => Math.max(m, c.order), -1)
      const updated: NodeMap = {
        ...state.nodes,
        [id]: { ...node, parentId: ROOT_ID, order: maxOrder + 1 },
      }
      return { nodes: updated, stash: state.stash.filter((s) => s !== id) }
    })
  },
    }),
    {
      name: 'branchwriter-store',
      partialize: (state) => ({ nodes: state.nodes, stash: state.stash, trash: state.trash }),
    },
  ),
)
