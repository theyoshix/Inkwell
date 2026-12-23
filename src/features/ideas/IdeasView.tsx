import {
  Background,
  BackgroundVariant,
  ConnectionMode,
  ReactFlow,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'
import type { CodexKind, Id, IdeaCard } from '@/domain/types'
import { useFinishOnce, useFocusSoon } from '@/features/canvas/cardEdit'
import { LinkPoints } from '@/features/canvas/cards'
import '@/features/canvas/canvas.css'
import { REGION_COLORS } from '@/features/canvas/regions'
import { STOCK_COMPANIONS } from '@/features/lunaris/companion'
import { useCompanionStore } from '@/features/lunaris/companionStore'
import { useProjectStore } from '@/features/project/projectStore'
import { EmptyState, openContextMenu, openMenuAt, useThemeStore, type MenuEntry } from '@/ui'
import { addIdeas, editIdea, EMPTY_BOARD, linkIdeas, moveIdeas, removeIdeas, unlinkIdeas } from './ideas'
import { promoteToEntry, promoteToNote } from './ideasActions'
import './ideas.css'

type IdeaNode = Node<{ card: IdeaCard; author: string; editing: boolean; onFinish: (text: string | null) => void }, 'idea'>

const KINDS: { kind: CodexKind; label: string }[] = [
  { kind: 'character', label: 'A character' },
  { kind: 'location', label: 'A place' },
  { kind: 'item', label: 'An item' },
  { kind: 'faction', label: 'A faction' },
  { kind: 'lore', label: 'Lore' },
]

const change = (fn: Parameters<ReturnType<typeof useProjectStore.getState>['updateIdeas']>[0], label: string, key?: string) =>
  useProjectStore.getState().updateIdeas(fn, { label, key })

/**
 * One idea: a note-like card, tinted if the writer grouped it, marked when a
 * companion had it. Double-click to write in it; Escape, Ctrl+Enter or
 * clicking away keeps what's written.
 */
function IdeaCardView({ data, selected }: NodeProps<IdeaNode>) {
  const { card, author, editing, onFinish } = data
  return (
    <div className={['card card--note card--idea', card.color && `card--idea-${card.color}`, selected && 'card--selected', editing && 'is-editing'].filter(Boolean).join(' ')}>
      <LinkPoints />
      {editing ? (
        <IdeaField text={card.text} onFinish={onFinish} />
      ) : (
        <p className={card.text ? 'note-text' : 'note-text note-text--empty'}>{card.text || 'Empty idea'}</p>
      )}
      {card.author !== 'writer' && <span className="idea-author">{author}</span>}
    </div>
  )
}

function IdeaField({ text, onFinish }: { text: string; onFinish: (text: string | null) => void }) {
  const field = useRef<HTMLTextAreaElement>(null)
  useFocusSoon(field)
  const end = useFinishOnce(onFinish)
  // Empty, there's no text to select, so dragging the field moves the card.
  const [empty, setEmpty] = useState(!text)
  return (
    <textarea
      className={`note-text note-field nopan nowheel ${empty ? '' : 'nodrag'}`}
      onChange={(e) => setEmpty(!e.currentTarget.value)}
      ref={field}
      defaultValue={text}
      placeholder="Write an idea"
      aria-label="Idea"
      onFocus={(e) => e.currentTarget.setSelectionRange(e.currentTarget.value.length, e.currentTarget.value.length)}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) {
          e.preventDefault()
          end(e.currentTarget.value)
        }
      }}
      onBlur={(e) => end(e.currentTarget.value)}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
    />
  )
}

const nodeTypes = { idea: IdeaCardView }

/**
 * The ideas board: a second canvas for brainstorming, apart from the story
 * map. Double-click to add an idea; drag between cards to link them;
 * right-click a card to tint it, promote it, or bin it (Delete bins the
 * selection). Every change is one undo step.
 */
export function IdeasView() {
  const board = useProjectStore((s) => s.project.ideas) ?? EMPTY_BOARD
  // `all()` builds a new list on each read, so select the writer's own and add the stock ones here.
  const customCompanions = useCompanionStore((s) => s.custom)
  const companions = useMemo(() => [...STOCK_COMPANIONS, ...customCompanions], [customCompanions])
  const scheme = useThemeStore((s) => s.theme.scheme)
  const flow = useReactFlow<IdeaNode>()
  const [editing, setEditing] = useState<Id | null>(null)

  const finish = useMemo(
    () => (id: Id) => (typed: string | null) => {
      setEditing(null)
      const card = useProjectStore.getState().project.ideas?.cards[id]
      if (!card || typed === null) return
      // An idea left empty stays on the board: only binning it removes it.
      const text = typed.trim() ? typed : ''
      if (text !== card.text) change((b) => editIdea(b, id, { text }), 'edit an idea', `idea:${id}`)
    },
    [],
  )

  const built = useMemo<IdeaNode[]>(
    () =>
      Object.values(board.cards).map((card) => ({
        id: card.id,
        type: 'idea',
        position: board.positions[card.id] ?? { x: 0, y: 0 },
        data: {
          card,
          author: companions.find((c) => c.id === card.author)?.name ?? 'Companion',
          editing: editing === card.id,
          onFinish: finish(card.id),
        },
      })),
    [board, companions, editing, finish],
  )
  const builtEdges = useMemo<Edge[]>(() => board.links.map((l) => ({ id: l.id, source: l.from, target: l.to, type: 'straight' })), [board.links])

  const [nodes, setNodes, onNodesChange] = useNodesState<IdeaNode>(built)
  const [edges, setEdges, onEdgesChange] = useEdgesState(builtEdges)
  // Follow the board, keeping each card's size and selection so nothing blinks.
  useEffect(() => {
    setNodes((current) => {
      const before = new Map(current.map((n) => [n.id, n]))
      return built.map((n) => {
        const old = before.get(n.id)
        return old ? { ...n, selected: old.selected, ...(old.measured && { measured: old.measured }) } : n
      })
    })
  }, [built, setNodes])
  // Ideas that arrive from elsewhere (the companion) are brought into view once drawn.
  const seen = useRef<Set<Id> | null>(null)
  useEffect(() => {
    const ids = Object.keys(board.cards)
    const before = seen.current
    seen.current = new Set(ids)
    const arrived = before ? ids.filter((id) => !before.has(id) && id !== editing) : []
    if (!arrived.length) return
    // Not cancelled by the next change (a tint or link right after): the fit still applies.
    setTimeout(() => {
      if (arrived.some((id) => flow.getNode(id))) void flow.fitView({ nodes: arrived.map((id) => ({ id })), duration: 300, maxZoom: 1, padding: 0.3 })
    }, 200)
  }, [board.cards, editing, flow])
  useEffect(() => {
    setEdges((current) => {
      const selected = new Set(current.filter((e) => e.selected).map((e) => e.id))
      return builtEdges.map((e) => ({ ...e, selected: selected.has(e.id) }))
    })
  }, [builtEdges, setEdges])

  /** Add an idea at a screen point and start writing in it. */
  const addAt = (x: number, y: number) => {
    let id = ''
    change((b) => {
      const added = addIdeas(b, [''], 'writer', flow.screenToFlowPosition({ x, y }))
      id = added.ids[0]
      return added.board
    }, 'add an idea')
    if (id) setEditing(id)
  }

  const cardMenu = (e: ReactMouseEvent, node: IdeaNode) => {
    const picked = flow.getNodes().filter((n) => n.selected).map((n) => n.id)
    const ids = picked.includes(node.id) ? picked : [node.id]
    const entries: MenuEntry[] = [
      ...(ids.length === 1
        ? ([
            { label: 'Edit', onSelect: () => setEditing(node.id) },
            { kind: 'heading', label: 'Make it' },
            ...KINDS.map((k): MenuEntry => ({ label: k.label, disabled: !board.cards[node.id]?.text.trim(), icon: <span className={`kind-swatch kind-swatch--${k.kind}`} />, onSelect: () => void promoteToEntry(node.id, k.kind) })),
            { label: 'A note on the story map', onSelect: () => void promoteToNote(node.id) },
          ] as MenuEntry[])
        : []),
      { kind: 'heading', label: 'Tint' },
      ...REGION_COLORS.map((c): MenuEntry => ({
        label: c.label,
        icon: <span className={`idea-swatch idea-swatch--${c.id}`} />,
        checked: ids.every((id) => (board.cards[id]?.color ?? 'plain') === c.id),
        onSelect: () => change((b) => ids.reduce((acc, id) => editIdea(acc, id, { color: c.id }), b), 'tint ideas'),
      })),
      { kind: 'separator' },
      { label: ids.length === 1 ? 'Bin' : `Bin ${ids.length} ideas`, keys: 'Delete', danger: true, onSelect: () => change((b) => removeIdeas(b, ids), ids.length === 1 ? 'bin an idea' : 'bin ideas') },
    ]
    openContextMenu(e, entries)
  }

  const empty = nodes.length === 0

  return (
    <div className="ideas-view">
      <ReactFlow<IdeaNode>
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onDoubleClick={(e) => {
          if ((e.target as Element).classList.contains('react-flow__pane')) addAt(e.clientX, e.clientY)
        }}
        onNodeDoubleClick={(_, node) => setEditing(node.id)}
        onNodeDragStop={(_, _node, moved) => change((b) => moveIdeas(b, Object.fromEntries(moved.map((n) => [n.id, n.position]))), 'move ideas')}
        onSelectionDragStop={(_, moved) => change((b) => moveIdeas(b, Object.fromEntries(moved.map((n) => [n.id, n.position]))), 'move ideas')}
        onNodeContextMenu={cardMenu}
        onPaneContextMenu={(e) => {
          e.preventDefault()
          const { clientX: x, clientY: y } = e
          openMenuAt(x, y, [
            { label: 'New idea here', onSelect: () => addAt(x, y) },
            { label: 'Fit everything', onSelect: () => void flow.fitView({ duration: 300 }) },
          ])
        }}
        onEdgeContextMenu={(e, edge) =>
          openContextMenu(e, [{ label: 'Remove link', danger: true, onSelect: () => change((b) => unlinkIdeas(b, [edge.id]), 'unlink ideas') }])
        }
        connectionMode={ConnectionMode.Loose}
        isValidConnection={(c) => c.source !== c.target}
        onConnect={(c) => change((b) => linkIdeas(b, c.source, c.target), 'link ideas')}
        // Delete/Backspace bins the selected ideas and links, as one step.
        deleteKeyCode={['Delete', 'Backspace']}
        onDelete={({ nodes: gone, edges: cut }) =>
          change((b) => unlinkIdeas(removeIdeas(b, gone.map((n) => n.id)), cut.map((e) => e.id)), gone.length ? 'bin ideas' : 'unlink ideas')
        }
        zoomOnDoubleClick={false}
        fitView
        minZoom={0.2}
        forceColorMode={scheme}
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={24} size={1} color="var(--canvas-pattern)" />
      </ReactFlow>
      {empty && (
        <div className="ideas-empty">
          <EmptyState title="Ideas board" action={{ label: 'Add an idea', onClick: () => { const r = document.querySelector('.ideas-view')!.getBoundingClientRect(); addAt(r.left + r.width / 2 - 110, r.top + r.height / 2 - 40) } }}>
            Loose thoughts, what-ifs and names, kept off the story map. Double-click anywhere to add one; ideas your companion suggests land here too.
          </EmptyState>
        </div>
      )}
    </div>
  )
}
