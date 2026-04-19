import { useEffect, useRef, useState } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import Placeholder from '@tiptap/extension-placeholder'
import { X, Bold, Italic, Heading2, List, ListOrdered, CheckSquare, ChevronRight } from 'lucide-react'
import { useNodeStore, type NodeId } from '../store/useNodeStore'

interface EditorSidebarProps {
  nodeId: NodeId
  onClose: () => void
}

function ToolbarBtn({
  active, onClick, children, title,
}: {
  active?: boolean
  onClick: () => void
  children: React.ReactNode
  title: string
}) {
  return (
    <button
      onMouseDown={(e) => { e.preventDefault(); onClick() }}
      title={title}
      style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        width: '28px', height: '28px', borderRadius: '6px', border: 'none',
        background: active ? 'var(--accent-subtle)' : 'transparent',
        color: active ? 'var(--accent)' : 'var(--text-muted)',
        cursor: 'pointer', transition: 'background 120ms, color 120ms',
        flexShrink: 0,
      }}
      onMouseEnter={(e) => {
        if (!active) {
          e.currentTarget.style.background = 'var(--border-divider)'
          e.currentTarget.style.color = 'var(--text-secondary)'
        }
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = active ? 'var(--accent-subtle)' : 'transparent'
        e.currentTarget.style.color = active ? 'var(--accent)' : 'var(--text-muted)'
      }}
    >
      {children}
    </button>
  )
}

export function EditorSidebar({ nodeId, onClose }: EditorSidebarProps) {
  const node = useNodeStore((s) => s.nodes[nodeId])
  const updateContent = useNodeStore((s) => s.updateContent)
  const updateBody = useNodeStore((s) => s.updateBody)
  const titleRef = useRef<HTMLInputElement>(null)
  const [titleFocused, setTitleFocused] = useState(false)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        bulletList: {},
        orderedList: {},
      }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Placeholder.configure({ placeholder: 'Write something…' }),
    ],
    content: node?.body || '',
    onUpdate: ({ editor }) => {
      if (node) updateBody(nodeId, editor.getHTML())
    },
    editorProps: {
      attributes: { class: 'tiptap-editor' },
    },
  })

  // Sync external body changes (e.g. if node changes)
  useEffect(() => {
    if (!editor || !node) return
    const current = editor.getHTML()
    if (current !== node.body && node.body !== undefined) {
      editor.commands.setContent(node.body || '')
    }
  }, [nodeId]) // only on node switch

  // Focus title on open if content is empty
  useEffect(() => {
    if (titleRef.current && !node?.content) {
      titleRef.current.focus()
    }
  }, [nodeId])

  if (!node) return null

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      data-no-deselect="true"
      style={{
        width: '380px',
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        borderLeft: '1px solid var(--border-divider)',
        background: 'var(--bg-header)',
        height: '100%',
        overflow: 'hidden',
        transition: 'width 240ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      {/* Sidebar header */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: '8px',
        padding: '10px 14px',
        borderBottom: '1px solid var(--border-divider)',
        flexShrink: 0,
      }}>
        <ChevronRight size={12} style={{ color: 'var(--accent)', flexShrink: 0 }} />
        <span style={{ fontSize: '10px', color: 'var(--text-muted)', letterSpacing: '0.15em', textTransform: 'uppercase', fontWeight: 500 }}>
          Note
        </span>
        <button
          onClick={onClose}
          style={{
            marginLeft: 'auto', padding: '4px', background: 'transparent', border: 'none',
            color: 'var(--text-muted)', cursor: 'pointer', lineHeight: 0, borderRadius: '4px',
          }}
          title="Close"
        >
          <X size={14} />
        </button>
      </div>

      {/* Title field */}
      <div style={{ padding: '20px 20px 0', flexShrink: 0 }}>
        <input
          ref={titleRef}
          value={node.content}
          onChange={(e) => updateContent(nodeId, e.target.value)}
          onFocus={() => setTitleFocused(true)}
          onBlur={() => setTitleFocused(false)}
          placeholder="Note title…"
          style={{
            width: '100%',
            background: 'transparent',
            border: 'none',
            outline: 'none',
            fontSize: '18px',
            fontWeight: 500,
            letterSpacing: '-0.03em',
            color: 'var(--text-primary)',
            fontFamily: 'inherit',
            padding: 0,
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              editor?.commands.focus()
            }
          }}
        />
        <div style={{
          height: '1px',
          background: titleFocused ? 'var(--accent)' : 'var(--border-divider)',
          marginTop: '10px',
          transition: 'background 180ms',
        }} />
      </div>

      {/* Formatting toolbar */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: '2px',
        padding: '8px 16px',
        flexShrink: 0,
      }}>
        <ToolbarBtn
          active={editor?.isActive('bold')}
          onClick={() => editor?.chain().focus().toggleBold().run()}
          title="Bold (⌘B)"
        >
          <Bold size={13} />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor?.isActive('italic')}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
          title="Italic (⌘I)"
        >
          <Italic size={13} />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor?.isActive('heading', { level: 2 })}
          onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
          title="Heading"
        >
          <Heading2 size={13} />
        </ToolbarBtn>
        <div style={{ width: '1px', height: '16px', background: 'var(--border-divider)', margin: '0 4px', flexShrink: 0 }} />
        <ToolbarBtn
          active={editor?.isActive('bulletList')}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
          title="Bullet list"
        >
          <List size={13} />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor?.isActive('orderedList')}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          title="Numbered list"
        >
          <ListOrdered size={13} />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor?.isActive('taskList')}
          onClick={() => editor?.chain().focus().toggleTaskList().run()}
          title="Checklist"
        >
          <CheckSquare size={13} />
        </ToolbarBtn>
      </div>

      {/* Editor area */}
      <div
        style={{ flex: 1, overflowY: 'auto', padding: '0 20px 40px' }}
        onClick={() => editor?.commands.focus()}
      >
        <EditorContent editor={editor} />
      </div>
    </div>
  )
}
