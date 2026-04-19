# BranchWriter

A hierarchical writing tool inspired by [Gingko Writer](https://gingkowriter.com). Write in branches — each card can have children, forming a tree you navigate column by column.

![BranchWriter](https://img.shields.io/badge/stack-Vite_+_React_+_TypeScript-38bdf8?style=flat-square)

---

## Features

- **Column-based navigation** — cards expand into child columns as you drill deeper
- **Rich text editor** — sidebar editor with formatting (bold, italic, lists, checkboxes) powered by TipTap
- **Drag & drop** — reorder cards within a column or move them across columns
- **Stash** — temporarily park cards without deleting them
- **Trash** — soft-delete with restore and permanent delete options
- **Dark / light theme** — toggle in the header, persisted across sessions
- **Compiled view** — flatten the full tree into a linear document
- **Keyboard-first** — navigate, create, and delete without touching the mouse
- **Persistent storage** — all data saved to `localStorage`

---

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `↑ ↓` | Navigate between sibling cards |
| `← →` | Navigate between columns (parent / child) |
| `Enter` | Open sidebar editor for selected card |
| `⌘ Enter` | Edit card title inline |
| `⌘ ↓` | Add sibling below |
| `⌘ ↑` | Add sibling above |
| `⌘ →` | Add child card |
| `Backspace / Delete` | Move card to trash |
| `Escape` | Close sidebar / deselect |
| `Shift + Tab` | Go to parent card (while editing title) |

---

## Tech Stack

| Layer | Library |
|-------|---------|
| Build | [Vite](https://vitejs.dev) |
| UI | [React 18](https://react.dev) + TypeScript |
| State | [Zustand](https://zustand-demo.pmnd.rs) + `persist` middleware |
| Rich text | [TipTap](https://tiptap.dev) |
| Drag & drop | [@dnd-kit](https://dndkit.com) |
| Icons | [Lucide React](https://lucide.dev) |

---

## Getting Started

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build
```

---

## Project Structure

```
src/
├── components/
│   ├── Card.tsx          # Individual card with inline title editing
│   ├── Column.tsx        # Column of cards for a given parent
│   ├── EditorSidebar.tsx # TipTap rich text editor panel
│   ├── StashPanel.tsx    # Stashed cards panel
│   ├── TrashPanel.tsx    # Trashed cards panel with restore/delete
│   └── LinearView.tsx    # Full document compiled view
├── store/
│   └── useNodeStore.ts   # Zustand store — all nodes, actions, persistence
├── utils/
│   └── nanoid.ts         # ID generation
├── App.tsx               # Root layout, DnD context, keyboard handler
└── index.css             # Theme variables, card styles
```

---

## Data Model

Every piece of content is a **node**:

```ts
interface BranchNode {
  id: string
  content: string   // card title (plain text)
  body: string      // sidebar content (HTML from TipTap)
  parentId: string | null
  order: number
}
```

Nodes form a tree rooted at an invisible `ROOT_ID` node. The active path through the tree determines which columns are visible.

---

## License

MIT
