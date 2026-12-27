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
  useUpdateNodeInternals,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useDeferredValue, useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'
import { kindInfo, kindNoun, kindPlural, kindsOf } from '@/domain/kinds'
import { linkKindsOf, PLAIN_LINK } from '@/domain/linkKinds'
import { linksBetween } from '@/domain/links'
import type { CardSide, CodexKind, Project, Relationship, SavedView } from '@/domain/types'
import { newId } from '@/domain/types'
import { povMenu } from '@/features/pov/povActions'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { useNameHelperStore } from '@/features/names/nameHelperStore'
import { askDelete, askText, EmptyState, showMessage, Icon, keysFor, systemReducesMotion, useKeys, usePrefsStore, openContextMenu, openMenuAt, openMenuBelow, useCanvasViewStore, useThemeStore, type MenuEntry } from '@/ui'
import { deleteEntry } from '@/features/codex/entryActions'
import { cardName, relationshipMenu, removeRelationship } from '@/features/codex/relationshipActions'
import { useStoryTime } from '@/features/codex/storyTimeStore'
import { editorBridge } from '@/features/editor/editorBridge'
import { useCompanionStore } from '@/features/lunaris/companionStore'
import { buildGraph, type CanvasNode } from './buildGraph'
import { cardClick } from './cardClick'
import { cardKeysHint, LINK_KEYS_HINT } from './cardLabels'
import { CardEditContext, typedName, setRenameHandler, type CardEditState } from './cardEdit'
import { CardFocusContext, type FocusLevel } from './cardFocus'
import { CanvasFind } from './CanvasFind'
import { cardTypes, filterGraph, findCards, useCanvasFilterStore, type CardType } from './canvasFilter'
import { cardImageFromFile, cardImageMenu } from './cardImages'
import { regionMapFromFile, regionMapMenu } from './regionMaps'
import { fanEdges } from './linkFan'
import { LinkPairList } from './LinkPairList'
import { LinkTimeBar } from './LinkTimeBar'
import { useLinkPairStore, type PairLine } from './linkPairStore'
import { linesAt } from './linesAt'
import { litEdges } from './litEdges'
import { useLitPairStore } from './litPairStore'
import { moveFans, useLinkFanStore } from './linkFanStore'
import { findAppearances, focusRings } from './storyMap'
import { ChapterCard, CodexCard, NoteCard, RegionCard } from './cards'
import { membersOf, REGION_COLORS, REGION_DEFAULT, regionAround, type Box } from './regions'
import { tidy, type TidyAction } from './tidy'
import { treeLayout, type TreeMode } from './treeLayout'
import { LineSwatch } from './LineSwatch'
import { LinkEdge } from './LinkEdge'
import { SnapGuides } from './SnapGuides'
import { useSnapping } from './useSnapping'
import { addView, newView, removeView, renameView, showsAsView, updateView, viewNameProblem, type ViewState } from './savedViews'
import { MIN_ZOOM, useCameraKeys } from './useCameraKeys'
import { framing, useRevealCard } from './useRevealCard'
import { carryOver } from './nodeSync'
import { useFloatingCards } from '@/features/codex/pinnedCards'
import { useRenameStore } from '@/features/rename/renameStore'
import { setSelectAllHandler } from './canvasSelection'
import './canvas.css'

const setCanvasView = useCanvasViewStore.getState().setView

/** A link point's id as a card side (points are named after their side). */
const asSide = (handle: string | null | undefined): CardSide | undefined =>
  handle === 'top' || handle === 'right' || handle === 'bottom' || handle === 'left' ? handle : undefined

const nodeTypes = { chapter: ChapterCard, codex: CodexCard, note: NoteCard, region: RegionCard }
const edgeTypes = { link: LinkEdge }


/** The skin's canvas pattern, as React Flow's variants. */
const PATTERN_VARIANT = { dots: BackgroundVariant.Dots, lines: BackgroundVariant.Lines, cross: BackgroundVariant.Cross } as const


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
  // W A S D / arrows to move, Shift for speed, Q / E to zoom (a preference; never while typing).
  useCameraKeys(flow)
  const reveal = useRevealCard()
  /** Open an entry's panel from its card, keeping the card in sight beside it. */
  const inspectCard = (id: string) => {
    inspectEntry(id)
    reveal(id)
  }

  // Who appears where: rebuilt from the prose, off the typing path.
  const deferredProject = useDeferredValue(project)
  const appearances = useMemo(() => findAppearances(deferredProject), [deferredProject])
  // Focus: a clicked card (sticky) or, with nothing clicked, the card under the pointer (a preview).
  const [focusId, setFocusId] = useState<string | null>(null)
  const [hoverId, setHoverId] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  // Another entry in the panel (a link followed there): the light moves to its card, so the two agree.
  const inspectedId = useWorkspaceStore((s) => s.inspectedEntryId)
  const [litFor, setLitFor] = useState(inspectedId)
  if (inspectedId !== litFor) {
    setLitFor(inspectedId)
    if (inspectedId && focusId) setFocusId(inspectedId)
  }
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
  // Filter: kinds of card the writer has hidden (a view only; see canvasFilter.ts).
  const hiddenTypes = useCanvasFilterStore((s) => s.hidden)
  const hidden = useMemo(() => new Set(hiddenTypes), [hiddenTypes])
  // Counted against the book's kinds now (a hidden kind that's since been removed doesn't count).
  const typeList = cardTypes(project)
  const typeCount = typeList.length
  const hiddenCount = typeList.filter((t) => hidden.has(t)).length
  const hiddenLinkKinds = useCanvasFilterStore((s) => s.hiddenLinks)
  const hiddenLinks = useMemo(() => new Set(hiddenLinkKinds), [hiddenLinkKinds])
  // Likewise counted against the book's kinds of link now.
  const linkKindCount = linkKindsOf(project).length
  const hiddenLinkCount = linkKindsOf(project).filter((k) => hiddenLinks.has(k.id)).length
  // Links that change over the story show as they stand at one chapter.
  const asOf = useStoryTime()
  const graph = useMemo(
    () => filterGraph(buildGraph(project, { relationshipStyle, asOf, appearances }), hidden, hiddenLinks),
    [project, relationshipStyle, asOf, appearances, hidden, hiddenLinks],
  )
  const activeFocus = focusId ?? hoverId
  const edgeGraph = useMemo(
    () => (activeFocus ? filterGraph(buildGraph(project, { relationshipStyle, asOf, appearances, focusId: activeFocus }), hidden, hiddenLinks) : graph),
    [graph, project, relationshipStyle, asOf, appearances, activeFocus, hidden, hiddenLinks],
  )

  // Several links between two cards: only the top one, or all of them fanned out around it (a preference).
  const linkFans = usePrefsStore((s) => s.canvasLinkFans)
  useEffect(() => moveFans(linkFans, !systemReducesMotion() || usePrefsStore.getState().animateAnyway), [linkFans])
  // Closing, the others are drawn until they've folded back in.
  const fansDrawn = useLinkFanStore((s) => s.open > 0) || linkFans
  // Pointed at in an entry's links: that pair's line lights up.
  const litPair = useLitPairStore((s) => s.pair)
  const drawnEdges = useMemo(() => litEdges(fanEdges(edgeGraph.edges, fansDrawn), litPair), [edgeGraph, fansDrawn, litPair])

  // Find: matching cards light up, the rest dim, and Enter frames each match in turn.
  const findOpen = useCanvasFilterStore((s) => s.findOpen)
  const [findQuery, setFindQuery] = useState('')
  const [findIndex, setFindIndex] = useState(0)
  const finding = findOpen && findQuery.trim() !== ''
  const { matches, hiddenMatches } = useMemo(() => {
    if (!finding) return { matches: [] as string[], hiddenMatches: 0 }
    const shown = new Set(graph.nodes.map((n) => n.id))
    const all = findCards(project, findQuery)
    return { matches: all.filter((id) => shown.has(id)), hiddenMatches: all.filter((id) => !shown.has(id)).length }
  }, [finding, findQuery, project, graph])
  const currentMatch = matches.length ? matches[Math.min(findIndex, matches.length - 1)] : undefined
  useEffect(() => {
    if (!currentMatch) return
    const node = flow.getNode(currentMatch)
    if (node) void flow.fitView({ nodes: [node], duration: 300, maxZoom: 1.1, ...framing() })
  }, [currentMatch, flow])

  const focusOf = useMemo(() => {
    if (finding) {
      const hits = new Set(matches)
      return (id: string): FocusLevel | undefined => (id === currentMatch ? 'focus' : hits.has(id) ? 'primary' : 'dim')
    }
    const rings = activeFocus && (project.chapters[activeFocus] || project.codex[activeFocus]) ? focusRings(activeFocus, project, appearances) : null
    return (id: string): FocusLevel | undefined =>
      !rings ? undefined : id === activeFocus ? 'focus' : rings.primary.has(id) ? 'primary' : rings.secondary.has(id) ? 'secondary' : 'dim'
  }, [finding, matches, currentMatch, activeFocus, project, appearances])
  const [nodes, setNodes, onNodesChange] = useNodesState<CanvasNode>(graph.nodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(drawnEdges)

  // Re-sync nodes when the project changes (edits, new cards), keeping each
  // card's size and selection so nothing blinks while you type (see nodeSync.ts).
  const updateNodeInternals = useUpdateNodeInternals()
  useEffect(() => {
    const { nodes: next, changed } = carryOver(flow.getNodes(), graph.nodes)
    setNodes(next)
    // A card whose content changed may have changed size: measure its link points again.
    if (changed.length) requestAnimationFrame(() => updateNodeInternals(changed))
  }, [graph, setNodes, flow, updateNodeInternals])
  // Lines follow the project and focus (dimmed, plus "appears in" lines while focused).
  useEffect(() => {
    setEdges((current) => {
      const selected = new Set(current.filter((e) => e.selected).map((e) => e.id))
      return drawnEdges.map((e) => ({ ...e, selected: selected.has(e.id) }))
    })
  }, [drawnEdges, setEdges])
  // The line whose list is open is the selected one: it's the one Delete removes, even with another painted over it.
  const listedLine = useLinkPairStore((s) => s.pair?.line)
  useEffect(() => {
    if (listedLine) setEdges((current) => current.map((e) => (!!e.selected === (e.id === listedLine) ? e : { ...e, selected: e.id === listedLine })))
  }, [listedLine, setEdges])

  // Coming back to a canvas spot (Back): start there instead of framing every card.
  const [startView] = useState(() => useWorkspaceStore.getState().viewportRequest)
  const viewportRequest = useWorkspaceStore((s) => s.viewportRequest)
  const [startProject] = useState(project.id)
  useEffect(() => {
    if (!viewportRequest) return
    if (viewportRequest !== startView) void flow.setViewport(viewportRequest, { duration: 300 })
    useWorkspaceStore.getState().requestViewport(null)
  }, [viewportRequest, startView, flow])

  // A different project was opened: frame its cards once they've rendered.
  const projectId = project.id
  useEffect(() => {
    if (startView && projectId === startProject) return
    const t = setTimeout(() => void flow.fitView({ duration: 200 }), 50)
    return () => clearTimeout(t)
  }, [projectId, flow, startView, startProject])

  // Pan to a card requested from quick-jump.
  useEffect(() => {
    if (!focusCardId) return
    const node = flow.getNode(focusCardId)
    if (node) void flow.fitView({ nodes: [node], duration: 400, maxZoom: 1.2, ...framing() })
    focusCard(null)
  }, [focusCardId, flow, focusCard])

  // The card whose name is open for typing on the card.
  const [editing, setEditing] = useState<string | null>(null)
  const cardEdit = useMemo<CardEditState>(
    () => ({
      editingId: editing,
      finish: (id, typed) => {
        if (editing !== id) return
        setEditing(null)
        const store = useProjectStore.getState()
        const { codex, notes, regions, chapters } = store.project
        // Left without a name, a new chapter gets the usual one: titles show in the binder, the outline and exports.
        const name = typedName(typed) ?? (chapters[id] && !chapters[id].title.trim() ? 'Untitled chapter' : null)
        // Nothing typed: the card stays as it is (only deleting it removes it), and its step is done, so the next change starts its own.
        if (name === null) store.settleStep()
        else if (regions?.[id]) store.updateRegion(id, { label: name })
        else if (codex[id]) store.upsertCodexEntry({ ...codex[id], name })
        else if (notes?.[id]) store.updateNote(id, name)
        else if (chapters[id]) store.updateChapter(id, { title: name })
      },
    }),
    [editing],
  )

  // Ctrl+A with no text field focused: select every card (regions are backdrops, so they're left out).
  useEffect(() => {
    setSelectAllHandler(() => setNodes((ns) => ns.map((n) => ({ ...n, selected: n.type !== 'region' }))))
    return () => setSelectAllHandler(null)
  }, [setNodes])

  // F2 (rebindable): rename the one selected card.
  useEffect(() => {
    setRenameHandler(() => {
      const selected = flow.getNodes().filter((n) => n.selected)
      if (selected.length !== 1) return false
      setEditing(selected[0].id)
      return true
    })
    return () => setRenameHandler(null)
  }, [flow])

  /** Where a new card goes: centred on a screen point (defaults to the middle of the canvas). */
  const newCardSpot = (size: { w: number; h: number }, at?: { x: number; y: number }) => {
    const pane = document.querySelector('.workspace')?.getBoundingClientRect()
    const screen = at ?? (pane
      ? { x: pane.left + pane.width / 2, y: pane.top + pane.height / 2 }
      : { x: window.innerWidth / 2, y: window.innerHeight / 2 })
    const p = flow.screenToFlowPosition(screen)
    return { x: p.x - size.w / 2, y: p.y - size.h / 2 }
  }

  /** Add an entry at a screen point and open its name for typing on the card. */
  const addEntry = (kind: CodexKind, at?: { x: number; y: number }) => {
    const id = newId('cx')
    const spot = newCardSpot({ w: 180, h: 54 }, at)
    upsertCodexEntry({ id, kind, name: '', aliases: [], summary: '', fields: {} })
    // In Storyline the card goes where it was asked for there; the free layout gets the same spot.
    setCardPosition(id, spot)
    if (organized) useProjectStore.getState().placeCards({ [id]: spot }, true)
    setEditing(id)
    // Making it and naming it are one undo step, however long the naming takes.
    useProjectStore.getState().carryOnStep()
  }

  // Nothing written or in the codex yet: the canvas shows an invitation.
  const bookIsEmpty = useProjectStore((s) => s.project.chapterOrder.length === 0 && Object.keys(s.project.codex).length === 0)
  /** Add a chapter (at the end of the story) and open its title for typing. In Storyline it joins the spine. */
  const addChapterCard = (at?: { x: number; y: number }) => {
    const store = useProjectStore.getState()
    const id = store.addChapter('')
    if (!organized) store.setCardPosition(id, newCardSpot({ w: 240, h: 120 }, at))
    setEditing(id)
    // Making it and naming it are one undo step, however long the naming takes.
    useProjectStore.getState().carryOnStep()
  }

  /**
   * Where a node sits and how big it's drawn, in canvas units. Sizes come from
   * the card on screen (offsetWidth ignores the zoom): the nodes are rebuilt
   * from the project, which drops React Flow's own measurements.
   */
  const boxOf = (n: CanvasNode): Box => {
    const el = document.querySelector<HTMLElement>(`.react-flow__node[data-id="${CSS.escape(n.id)}"]`)
    return { x: n.position.x, y: n.position.y, w: el?.offsetWidth || n.width || 200, h: el?.offsetHeight || n.height || 60 }
  }

  // Snapping (a preference): a dragged card's centre or edge catches on the other cards'.
  const snapOn = usePrefsStore((s) => s.canvasSnap)
  const snapping = useSnapping(flow, snapOn, boxOf)

  /** Add a region at a screen point (or around the given cards) and open its name for typing. */
  const addRegionAt = (at?: { x: number; y: number }, around?: CanvasNode[]) => {
    const cards = around?.filter((n) => n.type !== 'region') ?? []
    const box = cards.length ? regionAround(cards.map(boxOf)) : { ...newCardSpot(REGION_DEFAULT, at), ...REGION_DEFAULT }
    const id = useProjectStore.getState().addRegion(box)
    setEditing(id)
    // Making it and naming it are one undo step, however long the naming takes.
    useProjectStore.getState().carryOnStep()
  }

  /**
   * What a selection of cards offers: a region around them (free layout), and
   * tidying (two or more cards that can move; in Storyline chapters stay on
   * the spine). Each tidy is one change, saved in the layout being shown.
   */
  const selectionEntries = (cards: CanvasNode[]): MenuEntry[] => {
    if (cards.length === 0) return []
    const movable = cards.filter((n) => !organized || n.type !== 'chapter')
    const run = (action: TidyAction) => () =>
      useProjectStore.getState().placeCards(tidy(movable.map((n) => ({ id: n.id, ...boxOf(n) })), action), organized)
    return [
      ...(organized ? [] : [{ label: `Put ${cards.length === 1 ? 'this card' : `${cards.length} cards`} in a region`, onSelect: () => addRegionAt(undefined, cards) } satisfies MenuEntry]),
      ...(movable.length < 2
        ? []
        : ([
            { kind: 'separator' },
            { kind: 'heading', label: 'Tidy' },
            { label: 'In a row', onSelect: run('row') },
            { label: 'In a column', onSelect: run('column') },
            { label: 'In a grid', onSelect: run('grid') },
            { kind: 'separator' },
            { label: 'Align left edges', onSelect: run('align-left') },
            { label: 'Align top edges', onSelect: run('align-top') },
            { label: 'Centre on one vertical line', onSelect: run('align-center-x') },
            { label: 'Centre on one horizontal line', onSelect: run('align-center-y') },
            { kind: 'separator' },
            { label: 'Spread out evenly across', onSelect: run('spread-x') },
            { label: 'Spread out evenly down', onSelect: run('spread-y') },
          ] satisfies MenuEntry[])),
    ]
  }

  /**
   * A family tree or org chart from an entry's card, if other shown cards are
   * linked to it that way (see treeLayout.ts): one change, saved in the layout
   * being shown, then the tree is framed.
   */
  const treeEntries = (rootId: string, name: string): MenuEntry[] => {
    const { project } = useProjectStore.getState()
    const cards = flow
      .getNodes()
      .filter((n) => n.type === 'codex')
      .map((n) => ({ id: n.id, ...boxOf(n), faction: project.codex[n.id]?.kind === 'faction' }))
    const item = (mode: TreeMode, title: string): MenuEntry[] => {
      const positions = treeLayout(rootId, cards, project.relationships, mode)
      const count = Object.keys(positions).length
      if (count < 2) return []
      return [
        {
          label: `${title} from ${name || 'here'} (${count} cards)`,
          onSelect: () => {
            useProjectStore.getState().placeCards(positions, organized)
            // The cards are rebuilt from the project first.
            setTimeout(() => void flow.fitView({ nodes: Object.keys(positions).map((id) => ({ id })), duration: 300, maxZoom: 1.1 }), 50)
          },
        },
      ]
    }
    const items = [...item('family', 'Family tree'), ...item('org', 'Org chart')]
    return items.length ? [{ kind: 'separator' }, ...items] : []
  }

  // Dragging a region by its label carries the cards inside it (decided when the drag starts).
  const regionDrag = useRef<{ id: string; start: { x: number; y: number }; members: Map<string, { x: number; y: number }> } | null>(null)
  const startRegionDrag = (node: CanvasNode) => {
    if (node.type !== 'region') return
    const all = flow.getNodes()
    // Cards already selected move with the selection by themselves.
    const cards = all.filter((n) => n.type !== 'region' && !n.selected).map((n) => ({ id: n.id, ...boxOf(n) }))
    const members = membersOf(boxOf(node), cards)
    regionDrag.current = { id: node.id, start: node.position, members: new Map(members.map((m) => [m, flow.getNode(m)!.position])) }
  }
  const followRegion = (node: CanvasNode) => {
    const drag = regionDrag.current
    if (!drag || node.id !== drag.id || drag.members.size === 0) return
    const nudge = snapping.nudge()
    const dx = node.position.x + nudge.x - drag.start.x
    const dy = node.position.y + nudge.y - drag.start.y
    setNodes((ns) => ns.map((n) => {
      const from = drag.members.get(n.id)
      return from ? { ...n, position: { x: from.x + dx, y: from.y + dy } } : n
    }))
  }

  /** Add a note at a screen point and open it for writing. */
  const addNoteCard = (at?: { x: number; y: number }) => {
    const store = useProjectStore.getState()
    const id = store.addNote()
    const spot = newCardSpot({ w: 220, h: 64 }, at)
    store.setCardPosition(id, spot)
    if (organized) store.placeCards({ [id]: spot }, true)
    setEditing(id)
    // Making it and naming it are one undo step, however long the naming takes.
    useProjectStore.getState().carryOnStep()
  }

  /** The filter menu: each kind of card, then each kind of link (its line beside it: a legend too), with a check while it's shown. */
  /** The linked pairs whose lines are under a point on the screen, the nearest first; `hit` is the line the browser said was clicked. */
  const pairsAt = (at: { x: number; y: number }, hit: string): PairLine[] => {
    const found = linesAt(at)
    const pairs = new Map<string, PairLine>()
    for (const id of found.includes(hit) ? found : [hit, ...found]) {
      const rel = relationshipOf(id)
      const key = rel && [rel.from, rel.to].sort().join('|')
      if (key && !pairs.has(key)) pairs.set(key, { from: rel.from, to: rel.to, line: id })
    }
    return [...pairs.values()]
  }

  const filterMenu = (): MenuEntry[] => {
    const { hidden: off, toggle, hiddenLinks: linksOff, toggleLink, showAll } = useCanvasFilterStore.getState()
    return [
      { kind: 'heading', label: 'Show' },
      ...cardTypes(useProjectStore.getState().project).map((type): MenuEntry => ({
        label: type === 'chapter' ? 'Chapters' : type === 'note' ? 'Notes' : kindPlural(kindInfo(useProjectStore.getState().project, type)),
        icon: type === 'chapter' ? <Icon name="write" size={14} /> : <span className={`kind-swatch kind-swatch--${type}`} />,
        checked: !off.includes(type),
        onSelect: () => toggle(type),
      })),
      { kind: 'heading', label: 'Links' },
      ...linkKindsOf(useProjectStore.getState().project).map((k): MenuEntry => ({
        label: k.id === PLAIN_LINK ? 'Plain links' : k.label,
        icon: <LineSwatch info={k} />,
        checked: !linksOff.includes(k.id),
        onSelect: () => toggleLink(k.id),
      })),
      { kind: 'heading', label: 'On the cards' },
      { label: 'Art', checked: usePrefsStore.getState().canvasArt, onSelect: () => usePrefsStore.getState().set({ canvasArt: !usePrefsStore.getState().canvasArt }) },
      { kind: 'separator' },
      { label: 'Show everything', disabled: off.length === 0 && linksOff.length === 0, onSelect: showAll },
    ]
  }
  /** What's showing now, as a view would save it: the canvas point in the middle of `pane`, the zoom, the filter and the layout. */
  const viewNow = (pane: Element): ViewState => {
    const rect = pane.getBoundingClientRect()
    const middle = flow.screenToFlowPosition({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
    const { hidden: cards, hiddenLinks: links } = useCanvasFilterStore.getState()
    return {
      center: { x: Math.round(middle.x), y: Math.round(middle.y), zoom: Math.round(flow.getZoom() * 1000) / 1000 },
      hidden: cards,
      hiddenLinks: links,
      storyline: organized,
    }
  }

  /** Go to a saved view: its layout, its filter, then its place. */
  const goToView = (view: SavedView) => {
    if (view.storyline !== organized) useProjectStore.getState().setOrganized(view.storyline)
    useCanvasFilterStore.getState().setFilter(view.hidden as CardType[], view.hiddenLinks)
    useCanvasFilterStore.setState({ viewId: view.id })
    // After the layout and filter have redrawn the cards.
    setTimeout(() => void flow.setCenter(view.center.x, view.center.y, { zoom: view.center.zoom, duration: 300 }), 30)
  }

  /** The views menu: each saved view (checked while its filter and layout still show), saving this one, and changing the last one used. */
  const viewsMenu = (button: HTMLElement): MenuEntry[] => {
    const pane = button.closest('.react-flow') ?? button
    const views = useProjectStore.getState().project.views ?? []
    const { viewId, hidden: cards, hiddenLinks: links } = useCanvasFilterStore.getState()
    const last = views.find((v) => v.id === viewId)
    const change = (fn: (p: Project) => Project, label: string) => useProjectStore.getState().change(fn, { label })
    const save = async () => {
      const project = useProjectStore.getState().project
      const name = await askText({ title: 'Save this view', label: 'Name', placeholder: 'e.g. The court, Mira’s family, Rivals only', confirmLabel: 'Save' })
      if (!name) return
      const problem = viewNameProblem(project, name)
      if (problem) return void showMessage({ title: 'View not saved', message: problem })
      const view = newView(name, viewNow(pane))
      change((p) => addView(p, view), 'save a view')
      useCanvasFilterStore.setState({ viewId: view.id })
    }
    return [
      ...(views.length
        ? [
            { kind: 'heading', label: 'Saved views' } satisfies MenuEntry,
            ...views.map(
              (v): MenuEntry => ({
                label: v.name,
                checked: v.id === viewId && showsAsView(v, { hidden: cards, hiddenLinks: links, storyline: organized }),
                onSelect: () => goToView(v),
              }),
            ),
            { kind: 'separator' } satisfies MenuEntry,
          ]
        : []),
      { label: 'Save this view…', onSelect: () => void save() },
      ...(last
        ? ([
            { label: `Update “${last.name}” to this view`, onSelect: () => change((p) => updateView(p, last.id, viewNow(pane)), 'update a view') },
            {
              label: `Rename “${last.name}”…`,
              onSelect: async () => {
                const project = useProjectStore.getState().project
                const name = await askText({ title: 'Rename view', label: 'Name', initial: last.name, confirmLabel: 'Rename' })
                if (!name || name.trim() === last.name) return
                const problem = viewNameProblem(project, name, last.id)
                if (problem) return void showMessage({ title: 'View not renamed', message: problem })
                change((p) => renameView(p, last.id, name), 'rename a view')
              },
            },
            { label: `Delete “${last.name}”`, danger: true, onSelect: () => change((p) => removeView(p, last.id), 'delete a view') },
          ] satisfies MenuEntry[])
        : []),
    ]
  }

  const findKeys = useKeys('search.find')

  /** The new-card menu: a chapter or any kind of entry. */
  const newCardEntries = (at?: { x: number; y: number }): MenuEntry[] => [
    { label: 'Chapter', icon: <Icon name="write" size={14} />, onSelect: () => addChapterCard(at) },
    { label: 'Note', icon: <span className="kind-swatch kind-swatch--note" />, onSelect: () => addNoteCard(at) },
    ...(organized ? [] : [{ label: 'Region', icon: <span className="kind-swatch kind-swatch--region" />, onSelect: () => addRegionAt(at) } satisfies MenuEntry]),
    { kind: 'separator' },
    ...kindsOf(useProjectStore.getState().project).map((k): MenuEntry => ({ label: k.label, icon: <span className={`kind-swatch kind-swatch--${k.id}`} />, onSelect: () => addEntry(k.id, at) })),
  ]

  // An entry asked for from the Story menu: add it once the canvas is showing.
  const addRequest = useWorkspaceStore((s) => s.addRequest)
  useEffect(() => {
    if (!addRequest) return
    useWorkspaceStore.getState().requestAdd(null)
    // Next frame: the canvas has just appeared and needs its size before a spot on it can be found.
    const frame = requestAnimationFrame(() => addEntry(addRequest))
    return () => cancelAnimationFrame(frame)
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
      // A region takes it as its map.
      void (selected[0].type === 'region' ? regionMapFromFile(selected[0].id, file) : cardImageFromFile(selected[0].id, file))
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
    const nudge = snapping.stop()
    moved = moved.map((n) => ({ ...n, position: { x: n.position.x + nudge.x, y: n.position.y + nudge.y } }) as CanvasNode)
    // A region's cards moved with it: save them too.
    const drag = regionDrag.current
    regionDrag.current = null
    if (drag) moved = [...moved, ...flow.getNodes().filter((n) => drag.members.has(n.id))]
    const positions = Object.fromEntries(moved.filter((n) => !organized || n.type !== 'chapter').map((n) => [n.id, n.position]))
    useProjectStore.getState().placeCards(positions, organized)
  }

  const nodeMenu = (e: ReactMouseEvent, node: CanvasNode) => {
    const { deleteChapter } = useProjectStore.getState()
    let entries: MenuEntry[]
    // Right-clicking one of several selected cards: offer to put them all in a region.
    const selected = flow.getNodes().filter((n) => n.selected && n.type !== 'region')
    const grouping: MenuEntry[] = node.selected && selected.length > 1 ? [...selectionEntries(selected), { kind: 'separator' }] : []
    if (node.type === 'region') {
      const { region } = node.data
      entries = [
        { label: 'Rename', keys: keysFor('canvas.rename'), onSelect: () => setEditing(region.id) },
        { kind: 'heading', label: 'Color' },
        ...REGION_COLORS.map((c): MenuEntry => ({
          label: c.label,
          icon: <span className="kind-swatch" style={{ background: `var(${c.token})` }} />,
          checked: region.color === c.id,
          onSelect: () => useProjectStore.getState().updateRegion(region.id, { color: c.id }),
        })),
        { kind: 'separator' },
        ...regionMapMenu(region),
        { kind: 'separator' },
        { label: 'Delete region', danger: true, onSelect: () => useProjectStore.getState().deleteRegion(region.id) },
      ]
      openContextMenu(e, entries)
      return
    }
    if (node.type === 'chapter') {
      const { chapter } = node.data
      entries = [
        { label: 'Write', keys: 'Double-click', onSelect: () => openChapter(chapter.id) },
        { label: 'Rename', keys: keysFor('canvas.rename'), onSelect: () => setEditing(chapter.id) },
        { label: 'Point of view…', onSelect: () => openContextMenu(e, povMenu(chapter.id)) },
        { label: 'Zoom to card', onSelect: () => void flow.fitView({ nodes: [node], duration: 300, maxZoom: 1.2 }) },
        { kind: 'separator' },
        ...cardImageMenu(chapter.id),
        { kind: 'separator' },
        {
          label: 'Delete chapter…',
          danger: true,
          onSelect: async () => {
            const ok = await askDelete({
              title: 'Delete chapter?',
              message: `"${chapter.title}" and its ${chapter.wordCount.toLocaleString()} words will be removed from the project.`,
              confirmLabel: 'Delete',
              danger: true,
            })
            if (ok) deleteChapter(chapter.id)
          },
        },
      ]
    } else if (node.type === 'note') {
      const { note } = node.data
      entries = [
        { label: 'Edit note', keys: 'Double-click', onSelect: () => setEditing(note.id) },
        { label: 'Zoom to card', onSelect: () => void flow.fitView({ nodes: [node], duration: 300, maxZoom: 1.2 }) },
        { kind: 'separator' },
        {
          label: note.text.trim() ? 'Delete note…' : 'Delete note',
          danger: true,
          onSelect: async () => {
            const ok = !note.text.trim() || (await askDelete({
              title: 'Delete note?',
              message: 'The note and its links will be removed from the canvas.',
              confirmLabel: 'Delete',
              danger: true,
            }))
            if (ok) useProjectStore.getState().deleteNote(note.id)
          },
        },
      ]
    } else {
      const { entry } = node.data
      entries = [
        { label: 'Edit details', keys: 'Double-click', onSelect: () => inspectCard(entry.id) },
        { label: 'Pin card', onSelect: () => useFloatingCards.getState().pin(entry.id) },
        { label: 'Rename', keys: keysFor('canvas.rename'), onSelect: () => setEditing(entry.id) },
        // Renaming here changes only the card; this follows the name into the prose and the codex.
        { label: 'Rename everywhere…', disabled: !entry.name.trim(), onSelect: () => useRenameStore.getState().show(entry.id) },
        ...cardImageMenu(entry.id),
        {
          label: `Always share with ${useCompanionStore.getState().active().name}`,
          checked: !!entry.pinned,
          onSelect: () => upsertCodexEntry({ ...entry, pinned: !entry.pinned }),
        },
        // Places and peoples shape names: ask for some that fit.
        ...(entry.kind === 'location' || entry.kind === 'faction'
          ? [{ label: 'Names that fit here…', onSelect: () => useNameHelperStore.getState().show(entry.name) }]
          : []),
        ...treeEntries(entry.id, entry.name.trim()),
        { kind: 'separator' },
        {
          label: `Delete ${kindNoun(kindInfo(useProjectStore.getState().project, entry.kind))}…`,
          danger: true,
          onSelect: () => void deleteEntry(entry.id),
        },
      ]
    }
    openContextMenu(e, [...grouping, ...entries])
  }

  /** The relationship behind a canvas edge (sequence edges have none). */
  const relationshipOf = (edgeId: string) => useProjectStore.getState().project.relationships.find((r) => r.id === edgeId)

  /**
   * Link two cards from a line drawn between them. Cards linked already get
   * the list of their links, between them, to say what else does.
   */
  const link = (from: string, to: string, sides: Pick<Relationship, 'fromSide' | 'toSide'>) => {
    const store = useProjectStore.getState()
    if (linksBetween(store.project, from, to).length === 0) return void store.addRelationship(from, to, '', sides)
    const [a, b] = [flow.getNode(from), flow.getNode(to)]
    if (!a || !b) return
    const [p, q] = [boxOf(a), boxOf(b)]
    const at = flow.flowToScreenPosition({ x: (p.x + p.w / 2 + q.x + q.w / 2) / 2, y: (p.y + p.h / 2 + q.y + q.h / 2) / 2 })
    useLinkPairStore.getState().show({ from, to, ...at, adding: true, sides })
  }

  const paneMenu = (e: ReactMouseEvent | MouseEvent) => {
    const at = { x: e.clientX, y: e.clientY }
    openContextMenu(e, [
      { kind: 'heading', label: 'Add here' },
      ...newCardEntries(at),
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

  /** Open a card: a chapter to write, a codex entry to inspect, a note or region to edit in place. */
  const openCard = (node: CanvasNode) => {
    if (node.type === 'chapter') openChapter(node.id)
    else if (node.type === 'codex') {
      setFocusId(node.id)
      inspectCard(node.id)
    } else setEditing(node.id)
  }
  const renameKeys = useKeys('canvas.rename')
  // React Flow reads both node keys (it shows one when keyboard use is on and the other when it's off).
  const cardHint = cardKeysHint(renameKeys)
  const ariaLabels = {
    'node.a11yDescription.default': cardHint,
    'node.a11yDescription.keyboardDisabled': cardHint,
    'edge.a11yDescription.default': LINK_KEYS_HINT,
    'handle.ariaLabel': 'Link point',
  }

  return (
    <CardFocusContext.Provider value={focusOf}>
    <CardEditContext.Provider value={cardEdit}>
    <ReactFlow<CanvasNode>
      // Double-click empty canvas: pick what to make, then name it right there.
      onDoubleClick={(e) => {
        if (!(e.target as Element).classList.contains('react-flow__pane')) return
        const at = { x: e.clientX, y: e.clientY }
        openMenuAt(at.x, at.y, [{ kind: 'heading', label: 'New card' }, ...newCardEntries(at)])
      }}
      // Drop an image file on a card: it becomes that card's picture (a region's map).
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) e.preventDefault()
      }}
      onDrop={(e) => {
        const file = e.dataTransfer.files[0]
        if (!file) return
        const node = (e.target as Element).closest<HTMLElement>('.react-flow__node')
        if (node?.dataset.id && !node.classList.contains('react-flow__node-region')) {
          e.preventDefault()
          return void cardImageFromFile(node.dataset.id, file)
        }
        // A region lets the pointer through to the canvas but its label: find the one under the drop, topmost first.
        const at = flow.screenToFlowPosition({ x: e.clientX, y: e.clientY })
        const region = flow
          .getNodes()
          .filter((n) => n.type === 'region')
          .reverse()
          .find((n) => {
            const b = boxOf(n)
            return at.x >= b.x && at.x <= b.x + b.w && at.y >= b.y && at.y <= b.y + b.h
          })
        if (!region) return
        e.preventDefault()
        void regionMapFromFile(region.id, file)
      }}
      nodes={nodes}
      edges={edges}
      onEdgesChange={onEdgesChange}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      onNodesChange={(changes) => onNodesChange(snapping.adjust(changes))}
      // Dragging one card, or a whole selection (by one of its cards or by the
      // selection box): save every card that moved, as one change.
      onNodeDragStop={(_, _node, moved) => placeMoved(moved)}
      onSelectionDragStop={(_, moved) => placeMoved(moved)}
      // Hover previews focus, but not while dragging.
      onNodeDragStart={(_, node) => {
        setDragging(true)
        startRegionDrag(node)
        snapping.start(regionDrag.current?.members.keys())
      }}
      onNodeDrag={(_, node) => followRegion(node)}
      onSelectionDragStart={() => {
        setDragging(true)
        snapping.start()
      }}
      onNodeMouseEnter={(_, node) => !dragging && node.type !== 'region' && hoverSoon(node.id)}
      onNodeMouseLeave={() => !dragging && hoverSoon(null)}
      onNodeDoubleClick={(_, node) => openCard(node)}
      // Enter on a focused card opens it, like double-clicking (React Flow's own keys select and move it).
      onKeyDown={(e) => {
        const el = e.target as HTMLElement
        if (e.key !== 'Enter' || e.repeat) return
        const rel = el.classList.contains('react-flow__edge') ? relationshipOf(el.dataset.id ?? '') : undefined
        if (rel) {
          e.preventDefault()
          const box = el.getBoundingClientRect()
          return useLinkPairStore.getState().show({ from: rel.from, to: rel.to, line: rel.id, x: box.x + box.width / 2, y: box.y + box.height / 2 })
        }
        if (!el.classList.contains('react-flow__node')) return
        const node = flow.getNode(el.dataset.id ?? '')
        if (!node) return
        e.preventDefault()
        // A chapter replaces the canvas: the keyboard goes on to its page rather than being lost with the card.
        if (node.type === 'chapter') editorBridge.focusNext()
        openCard(node)
      }}
      // The arrows moved the selected cards (React Flow's keyboard move): save where they are now, as one change.
      onKeyUp={(e) => {
        const el = e.target as HTMLElement
        if (!e.key.startsWith('Arrow') || !el.matches('.react-flow__node.selected')) return
        // React Flow's own lookup has the moved place at once; its node list catches up a render later.
        const moved = flow
          .getNodes()
          .filter((n) => n.selected && n.draggable !== false)
          .map((n) => ({ ...n, position: flow.getInternalNode(n.id)?.internals.positionAbsolute ?? n.position }))
        if (moved.length) placeMoved(moved)
      }}
      // What a focused card or link says it can do (cards aren't deleted by key, so React Flow's hint is replaced).
      ariaLabelConfig={ariaLabels}
      // Selects the card and lights up its links; its details wait for a double-click.
      onNodeClick={(e, node) => {
        if (node.type === 'region') return
        const adding = e.ctrlKey || e.metaKey || e.shiftKey
        const { focus, inspect } = cardClick({ id: node.id, isEntry: node.type === 'codex' }, { focus: focusId, inspected: inspectedId }, { clicks: e.detail, adding })
        setFocusId(focus)
        if (inspect) inspectCard(inspect)
      }}
      onNodeContextMenu={nodeMenu}
      // Relationships: drag between codex cards' dots (either direction works).
      connectionMode={ConnectionMode.Loose}
      // Any card to any card, from any point to any point.
      isValidConnection={(c) => c.source !== c.target}
      onConnect={(c) => link(c.source, c.target, { fromSide: asSide(c.sourceHandle), toSide: asSide(c.targetHandle) })}
      // Released on a card's body rather than exactly on its dot: link to that card anyway.
      onConnectEnd={(event, state) => {
        if (state.isValid || !state.fromNode) return
        const point = 'changedTouches' in event ? event.changedTouches[0] : event
        const target = document.elementFromPoint(point.clientX, point.clientY)?.closest<HTMLElement>('.react-flow__node')?.dataset.id
        const from = state.fromNode.id
        if (target && target !== from) {
          // Dropped on the card's body rather than a point: keep the side it started from, arrive at the facing side.
          link(from, target, { fromSide: asSide(state.fromHandle?.id) })
        }
      }}
      onEdgeContextMenu={(e, edge) => {
        const at = { x: e.clientX, y: e.clientY }
        const [line, ...also] = pairsAt(at, edge.id)
        const rel = line && relationshipOf(line.line)
        if (!rel) return e.preventDefault()
        const { show } = useLinkPairStore.getState()
        openContextMenu(e, [
          ...relationshipMenu(rel, { another: () => show({ ...line, ...at, adding: true }), change: () => show({ ...line, ...at, changing: rel.id }), asOf }),
          // Other lines run here too: theirs open in the list.
          ...(also.length ? [{ kind: 'separator' as const }, { kind: 'heading' as const, label: 'Also here' }] : []),
          ...also.map((o) => ({ label: `${cardName(o.from)} and ${cardName(o.to)}`, onSelect: () => show({ ...o, ...at, also: [line, ...also.filter((x) => x !== o)] }) })),
        ])
      }}
      // Delete/Backspace removes a selected relationship. Cards are never deleted
      // by key (that's in their right-click menu, with a confirmation).
      deleteKeyCode={['Delete', 'Backspace']}
      // The project removes it (asking first if a note goes with it), and the canvas follows.
      onBeforeDelete={async ({ edges }) => {
        for (const e of edges) {
          const rel = relationshipOf(e.id)
          if (rel) await removeRelationship(rel)
        }
        return false
      }}
      // A line's links, beside it: what they say, their order, another one. Where lines run together, the nearest one's, with the others offered.
      onEdgeClick={(e, edge) => {
        const at = { x: e.clientX, y: e.clientY }
        const [line, ...also] = pairsAt(at, edge.id)
        if (!line) return
        // Picking several with Ctrl: the selection is theirs.
        const several = e.ctrlKey || e.metaKey
        useLinkPairStore.getState().show({ ...line, ...at, also, ...(several && { line: undefined }) })
      }}
      onPaneContextMenu={paneMenu}
      // Right-click a box selection: put what's in it in a region.
      onSelectionContextMenu={(e, picked) => {
        const entries = selectionEntries(picked.filter((n) => n.type !== 'region'))
        if (entries.length === 0) return e.preventDefault()
        openContextMenu(e, entries)
      }}
      // Regions stay beneath the cards even while selected.
      elevateNodesOnSelect={false}
      onPaneClick={() => {
        inspectEntry(null)
        setFocusId(null)
      }}
      zoomOnDoubleClick={false}
      // The sky behind the canvas has depth (Selene's parallax): it follows the view.
      onInit={(instance) => setCanvasView(instance.getViewport())}
      onMove={(e, viewport) => {
        setCanvasView(viewport)
        // Panned or zoomed by hand: the list would be left behind.
        if (e) useLinkPairStore.getState().close()
      }}
      fitView={!startView}
      defaultViewport={startView ?? undefined}
      minZoom={MIN_ZOOM}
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
      {nodes.length > 0 && <MiniMap pannable zoomable nodeClassName={(n) => `minimap-${n.type}`} ariaLabel="" />}
      <LinkPairList />
      <SnapGuides guides={snapping.guides} zoom={flow.getZoom()} />
      {/* One toolbar: add an entry, then zoom. (Right-click the canvas to add at the pointer.) */}
      {nodes.length === 0 && bookIsEmpty && (
        <div className="canvas-empty">
          <EmptyState title="An empty canvas" action={{ label: 'Add a chapter', onClick: () => addChapterCard() }}>
            Chapters, codex entries and notes live here as cards. Double-click anywhere to add one where you click.
          </EmptyState>
        </div>
      )}
      {findOpen && (
        <Panel position="top-left">
          <CanvasFind
            query={findQuery}
            onQuery={(q) => {
              setFindQuery(q)
              setFindIndex(0)
            }}
            count={matches.length}
            index={Math.min(findIndex, Math.max(0, matches.length - 1))}
            hiddenMatches={hiddenMatches}
            onStep={(by) => matches.length && setFindIndex((i) => (Math.min(i, matches.length - 1) + by + matches.length) % matches.length)}
          />
        </Panel>
      )}
      <Panel position="bottom-left" className="canvas-bottom">
      <LinkTimeBar />
      <div className="canvas-toolbar">
        <button
          className="canvas-add"
          aria-haspopup="menu"
          data-tip="Add a chapter, character, item, place, faction or lore (or double-click the canvas)"
          onClick={(e) => openMenuBelow(e.currentTarget, newCardEntries())}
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
        <button
          className={snapOn ? 'canvas-snap canvas-snap--on' : 'canvas-snap'}
          aria-pressed={snapOn}
          data-tip={snapOn ? 'Snapping is on: dragged cards line up with the others' : 'Snap: line cards up as you drag them, so links run straight'}
          onClick={() => usePrefsStore.getState().set({ canvasSnap: !snapOn })}
        >
          <Icon name="magnet" size={16} />
          Snap
        </button>
        <button
          className={linkFans ? 'canvas-links canvas-links--on' : 'canvas-links'}
          aria-pressed={linkFans}
          data-tip={linkFans ? 'Showing every link: fold them back into the top one' : 'Fan out every link between two cards, not just the top one'}
          onClick={() => usePrefsStore.getState().set({ canvasLinkFans: !linkFans })}
        >
          <Icon name="fan" size={16} />
          Links
        </button>
        <button
          className={hiddenCount || hiddenLinkCount ? 'canvas-filter canvas-filter--on' : 'canvas-filter'}
          aria-haspopup="menu"
          data-tip={
            hiddenCount || hiddenLinkCount
              ? `Showing ${[hiddenCount && `${typeCount - hiddenCount} of ${typeCount} kinds of card`, hiddenLinkCount && `${linkKindCount - hiddenLinkCount} of ${linkKindCount} kinds of link`]
                  .filter(Boolean)
                  .join(' and ')}`
              : 'Choose which kinds of card and link to show'
          }
          onClick={(e) => openMenuBelow(e.currentTarget, filterMenu())}
        >
          <Icon name="filter" size={16} />
          {hiddenCount ? `${typeCount - hiddenCount}/${typeCount}` : 'Show'}
        </button>
        <button
          className="canvas-views"
          aria-haspopup="menu"
          data-tip="Saved views: a place on the canvas and what's shown there"
          onClick={(e) => openMenuBelow(e.currentTarget, viewsMenu(e.currentTarget))}
        >
          <Icon name="bookmark" size={16} />
          Views
        </button>
        <button onClick={() => useCanvasFilterStore.getState().openFind()} data-tip="Find cards" data-tip-keys={findKeys} aria-label="Find cards">
          <Icon name="search" size={16} />
        </button>
        <span className="canvas-toolbar-sep" />
        <button onClick={() => void flow.zoomOut({ duration: 150 })} data-tip="Zoom out" aria-label="Zoom out"><Icon name="minus" size={16} /></button>
        <button onClick={() => void flow.zoomIn({ duration: 150 })} data-tip="Zoom in" aria-label="Zoom in"><Icon name="plus" size={16} /></button>
        <button onClick={() => void flow.fitView({ duration: 300 })} data-tip="Fit everything" aria-label="Fit everything"><Icon name="fit" size={16} /></button>
      </div>
      </Panel>
    </ReactFlow>
    </CardEditContext.Provider>
    </CardFocusContext.Provider>
  )
}
