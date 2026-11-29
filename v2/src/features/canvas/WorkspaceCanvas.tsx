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
import { useEffect, useMemo, type MouseEvent as ReactMouseEvent } from 'react'
import type { CodexKind } from '@/domain/types'
import { newId } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { askConfirm, openContextMenu, useCanvasViewStore, useThemeStore, type MenuEntry } from '@/ui'
import { createRelationship, relationshipMenu, renameRelationship } from '@/features/codex/relationshipActions'
import { buildGraph, type CanvasNode } from './buildGraph'
import { ChapterCard, CodexCard } from './cards'
import './canvas.css'

const setCanvasView = useCanvasViewStore.getState().setView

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

  const graph = useMemo(() => buildGraph(project, { relationshipStyle }), [project, relationshipStyle])
  const [nodes, setNodes, onNodesChange] = useNodesState<CanvasNode>(graph.nodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(graph.edges)

  // Re-sync when the project changes (edits, new cards), keeping selection state.
  useEffect(() => {
    setNodes((current) => {
      const selected = new Set(current.filter((n) => n.selected).map((n) => n.id))
      return graph.nodes.map((n) => ({ ...n, selected: selected.has(n.id) }))
    })
    // Edges too, so a relationship can be selected (and deleted with the Delete key).
    setEdges((current) => {
      const selected = new Set(current.filter((e) => e.selected).map((e) => e.id))
      return graph.edges.map((e) => ({ ...e, selected: selected.has(e.id) }))
    })
  }, [graph, setNodes, setEdges])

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

  const nodeMenu = (e: ReactMouseEvent, node: CanvasNode) => {
    const { deleteChapter, deleteCodexEntry } = useProjectStore.getState()
    let entries: MenuEntry[]
    if (node.type === 'chapter') {
      const { chapter } = node.data
      entries = [
        { label: 'Write', keys: 'Double-click', onSelect: () => openChapter(chapter.id) },
        { label: 'Zoom to card', onSelect: () => void flow.fitView({ nodes: [node], duration: 300, maxZoom: 1.2 }) },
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

  return (
    <ReactFlow<CanvasNode>
      nodes={nodes}
      edges={edges}
      onEdgesChange={onEdgesChange}
      nodeTypes={nodeTypes}
      onNodesChange={onNodesChange}
      onNodeDragStop={(_, node) => setCardPosition(node.id, node.position)}
      onNodeDoubleClick={(_, node) => (node.type === 'chapter' ? openChapter(node.id) : inspectEntry(node.id))}
      onNodeClick={(_, node) => node.type === 'codex' && inspectEntry(node.id)}
      onNodeContextMenu={nodeMenu}
      // Relationships: drag between codex cards' dots (either direction works).
      connectionMode={ConnectionMode.Loose}
      isValidConnection={(c) => c.source !== c.target && !!project.codex[c.source] && !!project.codex[c.target]}
      onConnect={(c) => void createRelationship(c.source, c.target)}
      // Released on a card's body rather than exactly on its dot: link to that card anyway.
      onConnectEnd={(event, state) => {
        if (state.isValid || !state.fromNode) return
        const point = 'changedTouches' in event ? event.changedTouches[0] : event
        const target = document.elementFromPoint(point.clientX, point.clientY)?.closest<HTMLElement>('.react-flow__node')?.dataset.id
        if (target && target !== state.fromNode.id && project.codex[target] && project.codex[state.fromNode.id]) {
          void createRelationship(state.fromNode.id, target)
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
      onPaneClick={() => inspectEntry(null)}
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
      <MiniMap pannable zoomable nodeClassName={(n) => `minimap-${n.type}`} />
      <Panel position="bottom-left" className="canvas-zoom">
        <button onClick={() => void flow.zoomIn({ duration: 150 })} data-tip="Zoom in" aria-label="Zoom in">+</button>
        <button onClick={() => void flow.zoomOut({ duration: 150 })} data-tip="Zoom out" aria-label="Zoom out">−</button>
        <button onClick={() => void flow.fitView({ duration: 300 })} data-tip="Fit everything" aria-label="Fit everything">⤢</button>
      </Panel>
      <Panel position="top-left" className="canvas-toolbar">
        {NEW_ENTRY_KINDS.map((kind) => (
          <button key={kind} onClick={() => addEntry(kind)} data-tip={`Add a ${kind} card (or right-click the canvas)`}>
            + {KIND_LABEL[kind]}
          </button>
        ))}
      </Panel>
    </ReactFlow>
  )
}
