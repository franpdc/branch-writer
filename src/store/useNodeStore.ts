import { create } from 'zustand'
import { nanoid } from '../utils/nanoid'

export type NodeId = string

export interface BranchNode {
  id: NodeId
  content: string
  parentId: NodeId | null
  order: number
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
  activePath: NodeId[]
  editingId: NodeId | null

  getChildren: (parentId: NodeId | null) => BranchNode[]

  setActive: (id: NodeId | null) => void
  setEditing: (id: NodeId | null) => void

  addRootCard: () => void
  addSiblingBelow: (id: NodeId) => void
  addSiblingAbove: (id: NodeId) => void
  addFirstChild: (id: NodeId) => void

  updateContent: (id: NodeId, content: string) => void
  removeNode: (id: NodeId) => void
  reorderSiblings: (parentId: NodeId | null, orderedIds: NodeId[]) => void
  moveNode: (id: NodeId, newParentId: NodeId | null, newOrder: number) => void

  stashNode: (id: NodeId) => void
  unstashNode: (id: NodeId) => void
}

export const useNodeStore = create<NodeStore>((set, get) => ({
  nodes: {},
  stash: [],
  activePath: [],
  editingId: null,

  getChildren: (parentId) => childrenOf(get().nodes, parentId),

  setActive: (id) => {
    if (!id) { set({ activePath: [], editingId: null }); return }
    const path = buildPath(get().nodes, id)
    set({ activePath: path, editingId: null })
  },

  setEditing: (id) => set({ editingId: id }),

  addRootCard: () => {
    const { nodes } = get()
    const newId = nanoid()
    const topLevel = childrenOf(nodes, ROOT_ID)
    const maxOrder = topLevel.reduce((m, c) => Math.max(m, c.order), -1)
    const updated: NodeMap = {
      ...nodes,
      [newId]: { id: newId, content: '', parentId: ROOT_ID, order: maxOrder + 1 },
    }
    set({ nodes: updated, activePath: [newId], editingId: newId })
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
    updated[newId] = { id: newId, content: '', parentId: node.parentId, order: node.order + 1 }
    const path = buildPath(updated, newId)
    set({ nodes: updated, activePath: path, editingId: newId })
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
    updated[newId] = { id: newId, content: '', parentId: node.parentId, order: node.order }
    const path = buildPath(updated, newId)
    set({ nodes: updated, activePath: path, editingId: newId })
  },

  addFirstChild: (id) => {
    const { nodes } = get()
    const newId = nanoid()
    const children = childrenOf(nodes, id)
    const maxOrder = children.reduce((m, c) => Math.max(m, c.order), -1)
    const updated: NodeMap = {
      ...nodes,
      [newId]: { id: newId, content: '', parentId: id, order: maxOrder + 1 },
    }
    const path = buildPath(updated, newId)
    set({ nodes: updated, activePath: path, editingId: newId })
  },

  updateContent: (id, content) =>
    set((state) => ({
      nodes: { ...state.nodes, [id]: { ...state.nodes[id], content } },
    })),

  removeNode: (id) => {
    set((state) => {
      const node = state.nodes[id]
      if (!node) return state
      const toRemove = new Set([id, ...descendants(state.nodes, id)])
      const updated: NodeMap = {}
      Object.values(state.nodes).forEach((n) => {
        if (!toRemove.has(n.id)) updated[n.id] = n
      })
      const newPath = state.activePath.some((pid) => toRemove.has(pid)) ? [] : state.activePath
      return { nodes: updated, activePath: newPath, editingId: null }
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
}))
