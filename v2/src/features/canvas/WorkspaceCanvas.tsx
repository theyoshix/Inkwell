import {
  Background,
  BackgroundVariant,
  ConnectionMode,
  MiniMap,
  Panel,
  ReactFlow,
  useEdgesState,
  useNodesState,
  useReactFlow,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useDeferredValue, useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'
import type { CardSide, CodexKind } from '@/domain/types'
import { newId } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { askConfirm, Icon, openContextMenu, openMenuBelow, useCanvasViewStore, useThemeStore, type MenuEntry } from '@/ui'
import { createRelationship, relationshipMenu, renameRelationship } from '@/features/codex/relationshipActions'
import { buildGraph, type CanvasNode } from './buildGraph'
import { CardFocusContext, type FocusLevel } from './cardFocus'
import { cardImageFromFile, cardImageMenu } from './cardImages'
import { findAppearances, focusRings } from './storyMap'
import { ChapterCard, CodexCard } from './cards'
import './canvas.css'

const setCanvasView = useCanvasViewStore.getState().setView

/** A link point's id as a card side (points are named after their side). */
const asSide = (handle: string | null | undefined): CardSide | undefined =>
  handle === 'top' || handle === 'right' || handle === 'bottom' || handle === 'left' ? handle : undefined

const nodeTypes = { chapter: ChapterCard, codex: CodexCard }

/** The skin's canvas pattern, as React Flow's variants. */
const PATTERN_VARIANT = { dots: BackgroundVariant.Dots, lines: BackgroundVariant.Lines, cross: BackgroundVariant.Cross } as const

const NEW_ENTRY_KINDS: CodexKind[] = ['character', 'item', 'location', 'faction', 'lore']
const KIND_LABEL: Record<CodexKind, string> = {
  character: 'Character', item: 'Item', location: 'Location', faction: 'Faction', lore: 'Lore',
}

/**
 * The project workspace. Replaces v1's satellite windows: chapters, the
 * codex and relationships all live on one zoomable board.
 */
export function WorkspaceCanvas() {
  const project = useProjectStore((s) => s.project)
  const setCardPosition = useProjectStore((s) => s.setCardPosition)
  const upsertCodexEntry = useProjectStore((s) => s.upsertCodexEntry)
  const openChapter = useWorkspaceStore((s) => s.openChapter)
  const inspectEntry = useWorkspaceStore((s) => s.inspectEntry)
  const focusCardId = useWorkspaceStore((s) => s.focusCardId)
  const focusCard = useWorkspaceStore((s) => s.focusCard)
  const scheme = useThemeStore((s) => s.theme.scheme)
  const pattern = useThemeStore((s) => s.theme.canvasPattern)
  const relationshipStyle = useThemeStore((s) => s.theme.relationshipStyle)
  const patternLayers = (Array.isArray(pattern) ? pattern : [pattern]).filter((p) => p.variant !== 'none')
  const flow = useReactFlow<CanvasNode>()

  // Who appears where: rebuilt from the prose, off the typing path.
  const deferredProject = useDeferredValue(project)
  const appearances = useMemo(() => findAppearances(deferredProject), [deferredProject])
  // Focus: a clicked card (sticky) or, with nothing clicked, the card under the pointer (a preview).
  const [focusId, setFocusId] = useState<string | null>(null)
  const [hoverId, setHoverId] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  // Hover previews focus after a brief pause (just enough that sweeping the pointer across the board doesn't strobe it).
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const hoverSoon = (id: string | null) => {
    clearTimeout(hoverTimer.current)
    hoverTimer.current = setTimeout(() => setHoverId(id), id ? 45 : 70)
  }
  useEffect(() => () => clearTimeout(hoverTimer.current), [])
  const organized = project.canvas.organized === true

  // Nodes follow the project only. Focus never touches them (see cardFocus.ts):
  // it reaches the cards through context and the lines through `edgeGraph`.
  const graph = useMemo(() => buildGraph(project, { relationshipStyle, appearances }), [project, relationshipStyle, appearances])
  const activeFocus = focusId ?? hoverId
  const edgeGraph = useMemo(
    () => (activeFocus ? buildGraph(project, { relationshipStyle, appearances, focusId: activeFocus }) : graph),
    [graph, project, relationshipStyle, appearances, activeFocus],
  )
  const focusOf = useMemo(() => {
    const rings = activeFocus && (project.chapters[activeFocus] || project.codex[activeFocus]) ? focusRings(activeFocus, project, appearances) : null
    return (id: string): FocusLevel | undefined =>
      !rings ? undefined : id === activeFocus ? 'focus' : rings.primary.has(id) ? 'primary' : rings.secondary.has(id) ? 'secondary' : 'dim'
  }, [activeFocus, project, appearances])
  const [nodes, setNodes, onNodesChange] = useNodesState<CanvasNode>(graph.nodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(edgeGraph.edges)

  // Re-sync nodes when the project changes (edits, new cards), keeping selection state.
  useEffect(() => {
    setNodes((current) => {
      const selected = new Set(current.filter((n) => n.selected).map((n) => n.id))
      return graph.nodes.map((n) => ({ ...n, selected: selected.has(n.id) }))
    })
  }, [graph, setNodes])
  // Lines follow the project and focus (dimmed, plus "appears in" lines while focused).
  useEffect(() => {
    setEdges((current) => {
      const selected = new Set(current.filter((e) => e.selected).map((e) => e.id))
      return edgeGraph.edges.map((e) => ({ ...e, selected: selected.has(e.id) }))
    })
  }, [edgeGraph, setEdges])

  // A different project was opened: frame its cards once they've rendered.
  const projectId = project.id
  useEffect(() => {
    const t = setTimeout(() => void flow.fitView({ duration: 200 }), 50)
    return () => clearTimeout(t)
  }, [projectId, flow])

  // Pan to a card requested from quick-jump.
  useEffect(() => {
    if (!focusCardId) return
    const node = flow.getNode(focusCardId)
    if (node) void flow.fitView({ nodes: [node], duration: 400, maxZoom: 1.2 })
    focusCard(null)
  }, [focusCardId, flow, focusCard])

  /** Add an entry at a screen point (defaults to the middle of the canvas). */
  const addEntry = (kind: CodexKind, at?: { x: number; y: number }) => {
    const id = newId('cx')
    const pane = document.querySelector('.workspace')?.getBoundingClientRect()
    const screen = at ?? (pane
      ? { x: pane.left + pane.width / 2, y: pane.top + pane.height / 2 }
      : { x: window.innerWidth / 2, y: window.innerHeight / 2 })
    upsertCodexEntry({ id, kind, name: `New ${kind}`, aliases: [], summary: '', fields: {} })
    setCardPosition(id, flow.screenToFlowPosition(screen))
    inspectEntry(id)
  }

  // An entry asked for from the Story menu: add it once the canvas is showing.
  const addRequest = useWorkspaceStore((s) => s.addRequest)
  useEffect(() => {
    if (!addRequest) return
    useWorkspaceStore.getState().requestAdd(null)
    addEntry(addRequest)
    // addEntry is rebuilt every render; the request is what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addRequest])

  // Paste an image with one card selected (and nothing being typed in): it becomes that card's picture.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const t = e.target
      if (t instanceof HTMLElement && (t.isContentEditable || t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement)) return
      const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'))
      const selected = flow.getNodes().filter((n) => n.selected)
      if (!file || selected.length !== 1) return
      e.preventDefault()
      void cardImageFromFile(selected[0].id, file)
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [flow])

  /**
   * Save where dragged cards ended up. Every moved card is saved together:
   * saving only the one under the pointer made the canvas re-sync the rest to
   * their old positions mid-move, so a dragged group bounced. Organized, only
   * entries move (chapters are fixed on the spine), within the storyline layout.
   */
  const placeMoved = (moved: CanvasNode[]) => {
    setDragging(false)
    const positions = Object.fromEntries(moved.filter((n) => !organized || n.type === 'codex').map((n) => [n.id, n.position]))
    useProjectStore.getState().placeCards(positions, organized)
  }

  const nodeMenu = (e: ReactMouseEvent, node: CanvasNode) => {
    const { deleteChapter, deleteCodexEntry } = useProjectStore.getState()
    let entries: MenuEntry[]
    if (node.type === 'chapter') {
      const { chapter } = node.data
      entries = [
        { label: 'Write', keys: 'Double-click', onSelect: () => openChapter(chapter.id) },
        { label: 'Zoom to card', onSelect: () => void flow.fitView({ nodes: [node], duration: 300, maxZoom: 1.2 }) },
        { kind: 'separator' },
        ...cardImageMenu(chapter.id),
        { kind: 'separator' },
        {
          label: 'Delete chapter…',
          danger: true,
          onSelect: async () => {
            const ok = await askConfirm({
              title: 'Delete chapter?',
              message: `"${chapter.title}" and its ${chapter.wordCount.toLocaleString()} words will be removed from the project.`,
              confirmLabel: 'Delete',
              danger: true,
            })
            if (ok) deleteChapter(chapter.id)
          },
        },
      ]
    } else {
      const { entry } = node.data
      entries = [
        { label: 'Edit details', onSelect: () => inspectEntry(entry.id) },
        ...cardImageMenu(entry.id),
        {
          label: 'Always give Lunaris this entry',
          checked: !!entry.pinned,
          onSelect: () => upsertCodexEntry({ ...entry, pinned: !entry.pinned }),
        },
        { kind: 'separator' },
        {
          label: `Delete ${entry.kind}…`,
          danger: true,
          onSelect: async () => {
            const ok = await askConfirm({
              title: `Delete ${entry.name}?`,
              message: 'The entry and its relationships will be removed from the codex.',
              confirmLabel: 'Delete',
              danger: true,
            })
            if (ok) deleteCodexEntry(entry.id)
          },
        },
      ]
    }
    openContextMenu(e, entries)
  }

  /** The relationship behind a canvas edge (sequence edges have none). */
  const relationshipOf = (edgeId: string) => useProjectStore.getState().project.relationships.find((r) => r.id === edgeId)

  const paneMenu = (e: ReactMouseEvent | MouseEvent) => {
    const at = { x: e.clientX, y: e.clientY }
    openContextMenu(e, [
      { kind: 'heading', label: 'Add here' },
      ...NEW_ENTRY_KINDS.map((kind) => ({ label: KIND_LABEL[kind], onSelect: () => addEntry(kind, at) })),
      { kind: 'separator' },
      { label: 'Fit everything', onSelect: () => void flow.fitView({ duration: 300 }) },
    ])
  }

  // The minimap gets a themed tooltip and a name instead of React Flow's
  // native SVG <title> (MiniMap doesn't pass extra attributes through).
  useEffect(() => {
    const map = document.querySelector<HTMLElement>('.react-flow__minimap')
    if (!map) return
    map.dataset.tip = 'Overview: drag to move around, scroll to zoom'
    map.setAttribute('aria-label', 'Canvas overview')
  }, [])

  return (
    <CardFocusContext.Provider value={focusOf}>
    <ReactFlow<CanvasNode>
      // Drop an image file on a card: it becomes that card's picture.
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) e.preventDefault()
      }}
      onDrop={(e) => {
        const file = e.dataTransfer.files[0]
        const card = (e.target as Element).closest<HTMLElement>('.react-flow__node')?.dataset.id
        if (!file || !card) return
        e.preventDefault()
        void cardImageFromFile(card, file)
      }}
      nodes={nodes}
      edges={edges}
      onEdgesChange={onEdgesChange}
      nodeTypes={nodeTypes}
      onNodesChange={onNodesChange}
      // Dragging one card, or a whole selection (by one of its cards or by the
      // selection box): save every card that moved, as one change.
      onNodeDragStop={(_, _node, moved) => placeMoved(moved)}
      onSelectionDragStop={(_, moved) => placeMoved(moved)}
      // Hover previews focus, but not while dragging.
      onNodeDragStart={() => setDragging(true)}
      onSelectionDragStart={() => setDragging(true)}
      onNodeMouseEnter={(_, node) => !dragging && hoverSoon(node.id)}
      onNodeMouseLeave={() => !dragging && hoverSoon(null)}
      onNodeDoubleClick={(_, node) => (node.type === 'chapter' ? openChapter(node.id) : inspectEntry(node.id))}
      onNodeClick={(_, node) => {
        setFocusId((f) => (f === node.id ? null : node.id))
        if (node.type === 'codex') inspectEntry(node.id)
      }}
      onNodeContextMenu={nodeMenu}
      // Relationships: drag between codex cards' dots (either direction works).
      connectionMode={ConnectionMode.Loose}
      // Any card to any card, from any point to any point.
      isValidConnection={(c) => c.source !== c.target}
      onConnect={(c) => void createRelationship(c.source, c.target, { fromSide: asSide(c.sourceHandle), toSide: asSide(c.targetHandle) })}
      // Released on a card's body rather than exactly on its dot: link to that card anyway.
      onConnectEnd={(event, state) => {
        if (state.isValid || !state.fromNode) return
        const point = 'changedTouches' in event ? event.changedTouches[0] : event
        const target = document.elementFromPoint(point.clientX, point.clientY)?.closest<HTMLElement>('.react-flow__node')?.dataset.id
        const from = state.fromNode.id
        if (target && target !== from) {
          // Dropped on the card's body rather than a point: keep the side it started from, arrive at the facing side.
          void createRelationship(from, target, { fromSide: asSide(state.fromHandle?.id) })
        }
      }}
      onEdgeContextMenu={(e, edge) => {
        const rel = relationshipOf(edge.id)
        if (rel) openContextMenu(e, relationshipMenu(rel))
        else e.preventDefault()
      }}
      // Delete/Backspace removes a selected relationship. Cards are never deleted
      // by key (that's in their right-click menu, with a confirmation).
      deleteKeyCode={['Delete', 'Backspace']}
      onBeforeDelete={async ({ edges }) => ({ nodes: [], edges: edges.filter((e) => relationshipOf(e.id)) })}
      onEdgesDelete={(edges) => edges.forEach((e) => useProjectStore.getState().deleteRelationship(e.id))}
      onEdgeDoubleClick={(_, edge) => {
        const rel = relationshipOf(edge.id)
        if (rel) void renameRelationship(rel)
      }}
      onPaneContextMenu={paneMenu}
      onPaneClick={() => {
        inspectEntry(null)
        setFocusId(null)
      }}
      zoomOnDoubleClick={false}
      // The sky behind the canvas has depth (Selene's parallax): it follows the view.
      onInit={(instance) => setCanvasView(instance.getViewport())}
      onMove={(_, viewport) => setCanvasView(viewport)}
      fitView
      minZoom={0.2}
      forceColorMode={scheme}
      proOptions={{ hideAttribution: true }}
    >
      {patternLayers.map((p, i) => (
        <Background
          key={i}
          id={`pattern-${i}`}
          variant={PATTERN_VARIANT[p.variant as keyof typeof PATTERN_VARIANT]}
          gap={p.gap}
          size={p.size}
          lineWidth={p.lineWidth}
          style={p.opacity === undefined ? undefined : { opacity: p.opacity }}
          color="var(--canvas-pattern)"
        />
      ))}
      {/* ariaLabel "" drops React Flow's SVG <title>, which shows as a native tooltip; see the effect above for the themed one. */}
      <MiniMap pannable zoomable nodeClassName={(n) => `minimap-${n.type}`} ariaLabel="" />
      {/* One toolbar: add an entry, then zoom. (Right-click the canvas to add at the pointer.) */}
      <Panel position="bottom-left" className="canvas-toolbar">
        <button
          className="canvas-add"
          aria-haspopup="menu"
          data-tip="Add a character, item, place, faction or lore (or right-click the canvas)"
          onClick={(e) =>
            openMenuBelow(
              e.currentTarget,
              NEW_ENTRY_KINDS.map((kind) => ({ label: KIND_LABEL[kind], icon: <span className={`kind-swatch kind-swatch--${kind}`} />, onSelect: () => addEntry(kind) })),
            )
          }
        >
          <Icon name="plus" size={16} />
          Add
        </button>
        <span className="canvas-toolbar-sep" />
        <button
          className={organized ? 'canvas-organize canvas-organize--on' : 'canvas-organize'}
          aria-pressed={organized}
          data-tip={organized ? 'Back to your own layout (kept as you left it)' : 'Storyline: chapters in story order, everyone under the chapter they appear in most'}
          onClick={() => {
            useProjectStore.getState().setOrganized(!organized)
            setTimeout(() => void flow.fitView({ duration: 300 }), 30)
          }}
        >
          <Icon name="timeline" size={16} />
          Storyline
        </button>
        <span className="canvas-toolbar-sep" />
        <button onClick={() => void flow.zoomOut({ duration: 150 })} data-tip="Zoom out" aria-label="Zoom out"><Icon name="minus" size={16} /></button>
        <button onClick={() => void flow.zoomIn({ duration: 150 })} data-tip="Zoom in" aria-label="Zoom in"><Icon name="plus" size={16} /></button>
        <button onClick={() => void flow.fitView({ duration: 300 })} data-tip="Fit everything" aria-label="Fit everything"><Icon name="fit" size={16} /></button>
      </Panel>
    </ReactFlow>
    </CardFocusContext.Provider>
  )
}
