import { useAiStore } from '@/features/ai/aiStore'
import { showHelp } from '@/features/ai/askRequest'
import { kindNoun, kindsOf } from '@/domain/kinds'
import { editorBridge } from '@/features/editor/editorBridge'
import { choosePicture } from '@/features/layout/addPicture'
import { useLayoutStore } from '@/features/layout/layoutStore'
import { insertPageBreak, insertPicture } from '@/features/editor/pictures'
import { insertSceneBreak } from '@/features/editor/sceneBreak'
import { insertNote } from '@/features/notes/noteNode'
import { useSplitStore } from '@/features/split/splitStore'
import { useHistoryStore } from '@/features/navigation/historyStore'
import { useRevisionStore } from '@/features/revision/revisionStore'
import { useWhatChangedStore } from '@/features/snapshots/whatChangedStore'
import { useWordWatchStore } from '@/features/wordwatch/wordWatchStore'
import { useDialogueStore } from '@/features/dialogue/dialogueStore'
import { useRenameStore } from '@/features/rename/renameStore'
import { useKindsStore } from '@/features/kinds/kindsStore'
import { useLinkKindsStore } from '@/features/linkKinds/linkKindsStore'
import { useSeriesStore } from '@/features/series/seriesStore'
import { useMarkdownSyncStore } from '@/features/markdownSync/markdownSyncStore'
import { useBetaReadersStore } from '@/features/betaReaders/betaReadersStore'
import { useReviewStore } from '@/features/editorEdits/reviewStore'
import { useVersionsStore } from '@/features/versions/versionsStore'
import { openSkinEditor } from '@/features/skinEditor/skinEditorStore'
import { useAboutStore } from '@/features/about/aboutStore'
import { useCrashStore } from '@/features/crashReports/crashStore'
import { checkForUpdates } from '@/features/updates/updateStore'
import { replayFirstRun, showLibrary } from '@/features/library/libraryStore'
import { useEncryptionStore } from '@/features/encryption/encryptionStore'
import { useHouseStyleStore } from '@/features/style/houseStyleStore'
import { canStepReading, stepReading } from '@/features/reading/readingActions'
import { useBookDetailsStore } from '@/features/bookDetails/bookDetailsStore'
import { useSynopsisStore } from '@/features/synopsis/synopsisStore'
import { useStructureStore } from '@/features/structure/structureStore'
import { useFindBarStore } from '@/features/editor/find/findBarStore'
import { useCanvasFilterStore } from '@/features/canvas/canvasFilter'
import { useWritingModeStore } from '@/features/editor/writingModeStore'
import { useProjectStore } from '@/features/project/projectStore'
import { useRestoreStore } from '@/features/project/restoreStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { useCompanionStore } from '@/features/lunaris/companionStore'
import { cutPassage } from '@/features/cuttings/cuttingsActions'
import { useCodexPanelStore } from '@/features/codex/codexPanelStore'
import { newFromCodex } from '@/features/codex/entryCommands'
import { useCuttingsStore } from '@/features/cuttings/cuttingsStore'
import { useReadAloudStore } from '@/features/readAloud/readAloudStore'
import { useProofreadStore } from '@/features/proofread/proofreadStore'
import { useSearchStore } from '@/features/search/searchStore'
import { startComment } from '@/features/comments/startComment'
import { useSnapshotStore } from '@/features/snapshots/snapshotStore'
import { useStatsStore } from '@/features/stats/statsStore'
import { useReadThroughStore } from '@/features/readThrough/readThroughStore'
import { useCalendarStore } from '@/features/calendar/calendarStore'
import { useLanguagesStore } from '@/features/languages/languagesStore'
import { useNameHelperStore } from '@/features/names/nameHelperStore'
import { askNewPart } from '@/features/parts/partActions'
import { useSavedPromptsStore } from '@/features/savedPrompts/savedPromptsStore'
import { openThesaurus } from '@/features/thesaurus/thesaurusActions'
import { appWindow } from '@/lib/platform/window'
import { keysFor, usePrefsStore, useSettingsStore, type MenuEntry } from '@/ui'
import { appCommands } from './appCommands'

/** A menu on the title bar: its name, its Alt+letter, and entries built when it opens. */
export interface BarMenu {
  label: string
  /** The letter that opens it with Alt (shown underlined while Alt is held). */
  mnemonic: string
  entries: () => MenuEntry[]
}


/**
 * Undo and redo for the Edit menu: a focused text field's own, or, with no
 * field focused, the project's, named after what they'd undo ("Undo delete
 * chapter").
 */
function projectUndoEntries(field: HTMLElement | null, run: (command: 'undo' | 'redo') => () => void): MenuEntry[] {
  if (field) {
    return [
      { label: 'Undo', keys: 'Ctrl+Z', onSelect: run('undo') },
      { label: 'Redo', keys: 'Ctrl+Y', onSelect: run('redo') },
    ]
  }
  // Reading mode: comments made while reading come first (see features/reading/readingActions.ts).
  if (useWorkspaceStore.getState().view === 'read' && (canStepReading('undo') || canStepReading('redo'))) {
    return [
      { label: 'Undo comment', keys: 'Ctrl+Z', disabled: !canStepReading('undo'), onSelect: () => void stepReading('undo') },
      { label: 'Redo comment', keys: 'Ctrl+Y', disabled: !canStepReading('redo'), onSelect: () => void stepReading('redo') },
    ]
  }
  // Layout: what was placed there comes first, by the same rule.
  const layout = useLayoutStore.getState()
  if (useWorkspaceStore.getState().view === 'layout' && (layout.past.length || layout.future.length)) {
    const [last, next] = [layout.past.at(-1), layout.future.at(-1)]
    return [
      { label: last ? `Undo ${last.label}` : 'Undo', keys: 'Ctrl+Z', disabled: !last, onSelect: () => void layout.step('undo') },
      { label: next ? `Redo ${next.label}` : 'Redo', keys: 'Ctrl+Y', disabled: !next, onSelect: () => void layout.step('redo') },
    ]
  }
  const { history, undo, redo } = useProjectStore.getState()
  const next = history.past.at(-1)
  const back = history.future.at(-1)
  return [
    { label: next ? `Undo ${next.label}` : 'Undo', keys: 'Ctrl+Z', disabled: !next, onSelect: () => void undo() },
    { label: back ? `Redo ${back.label}` : 'Redo', keys: 'Ctrl+Y', disabled: !back, onSelect: () => void redo() },
  ]
}

/**
 * Edit commands act on the field that had focus before the menu opened (the
 * menu bar keeps focus where it was): the manuscript through its editor,
 * other text fields through the browser's own editing commands.
 */
function editEntries(): MenuEntry[] {
  const target = document.activeElement
  const field = target instanceof HTMLElement && (target.isContentEditable || target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) ? target : null
  const editor = editorBridge.get()
  const inManuscript = !!editor && !!field && editor.view.dom.contains(field)
  const run = (command: 'undo' | 'redo' | 'cut' | 'copy' | 'selectAll') => () => {
    field?.focus()
    if (inManuscript && (command === 'undo' || command === 'redo')) editor.chain().focus()[command]().run()
    else document.execCommand(command)
  }
  const ws = useWorkspaceStore.getState()
  const writing = ws.view === 'write'
  return [
    ...projectUndoEntries(field, run),
    { kind: 'separator' },
    { label: 'Cut', keys: 'Ctrl+X', disabled: !field, onSelect: run('cut') },
    { label: 'Copy', keys: 'Ctrl+C', disabled: !field, onSelect: run('copy') },
    { label: 'Select all', keys: 'Ctrl+A', disabled: !field, onSelect: run('selectAll') },
    { kind: 'separator' },
    ws.view === 'canvas'
      ? { label: 'Find cards', keys: keysFor('search.find'), onSelect: () => useCanvasFilterStore.getState().openFind() }
      : { label: 'Find in chapter', keys: keysFor('search.find'), disabled: !writing, onSelect: () => useFindBarStore.getState().openBar({ seed: ws.selection }) },
    { label: 'Replace in chapter', keys: keysFor('search.replace'), disabled: !writing, onSelect: () => useFindBarStore.getState().openBar({ replace: true, seed: ws.selection }) },
    { label: 'Find in project', keys: keysFor('search.project'), onSelect: () => useSearchStore.getState().openPanel({ seed: ws.selection }) },
    { label: 'Replace in project', keys: keysFor('search.projectReplace'), onSelect: () => useSearchStore.getState().openPanel({ replace: true, seed: ws.selection }) },
  ]
}

/** The title bar's menus, in order. */
export const BAR_MENUS: BarMenu[] = [
  {
    label: 'File',
    mnemonic: 'F',
    entries: () => {
      const hasLocation = useProjectStore.getState().location !== null
      const chapterId = useWorkspaceStore.getState().activeChapterId
      const series = useProjectStore.getState().project.series
      const changedInMarkdown = useProjectStore.getState().project.markdownSync ? useMarkdownSyncStore.getState().changed.length : 0
      return [
        { label: 'New project…', keys: keysFor('project.new'), onSelect: appCommands.newProject },
        { label: 'Open project…', keys: keysFor('project.open'), onSelect: () => void appCommands.openProject() },
        { label: 'Project library…', onSelect: () => void showLibrary() },
        { kind: 'separator' },
        { label: 'Save', keys: keysFor('project.save'), disabled: !hasLocation, onSelect: () => void appCommands.save() },
        { label: 'Save as…', onSelect: () => void appCommands.saveAs() },
        { label: series ? `Series: ${series.title}…` : 'Make a series…', onSelect: useSeriesStore.getState().show },
        { label: 'Book details…', onSelect: useBookDetailsStore.getState().show },
        { label: 'Versions…', onSelect: useVersionsStore.getState().show },
        { label: 'Snapshots of this chapter…', disabled: !chapterId, onSelect: () => chapterId && useSnapshotStore.getState().openPanel(chapterId) },
        { label: changedInMarkdown ? `Markdown folder (${changedInMarkdown} changed)…` : 'Markdown folder…', onSelect: useMarkdownSyncStore.getState().show },
        { label: 'Import manuscript…', onSelect: appCommands.importManuscript },
        { label: 'Restore a backup…', disabled: !hasLocation, onSelect: () => useRestoreStore.getState().setOpen(true) },
        { label: 'Encryption…', onSelect: useEncryptionStore.getState().show },
        { label: 'Export…', keys: keysFor('project.export'), onSelect: appCommands.exportManuscript },
        { label: 'Beta readers…', onSelect: useBetaReadersStore.getState().show },
        { label: 'Your editor…', onSelect: useReviewStore.getState().show },
        { kind: 'separator' },
        { label: 'Settings…', keys: keysFor('app.settings'), onSelect: () => useSettingsStore.getState().open() },
        { label: 'Skin editor…', onSelect: () => openSkinEditor() },
        ...(appWindow.available ? [{ kind: 'separator' } as const, { label: 'Exit', keys: 'Alt+F4', onSelect: () => void appWindow.close() }] : []),
      ]
    },
  },
  { label: 'Edit', mnemonic: 'E', entries: editEntries },
  {
    label: 'View',
    mnemonic: 'V',
    entries: () => {
      const ws = useWorkspaceStore.getState()
      const mode = useWritingModeStore.getState()
      const hasChapters = useProjectStore.getState().project.chapterOrder.length > 0
      const writing = ws.view === 'write'
      const split = useSplitStore.getState()
      const otherChapters = useProjectStore.getState().project.chapterOrder.length > 1
      const history = useHistoryStore.getState()
      return [
        { label: 'Command palette…', keys: keysFor('app.palette'), onSelect: appCommands.commandPalette },
        { kind: 'separator' },
        { label: 'Back', keys: keysFor('nav.back'), disabled: history.back.length === 0, onSelect: history.goBack },
        { label: 'Forward', keys: keysFor('nav.forward'), disabled: history.forward.length === 0, onSelect: history.goForward },
        { kind: 'separator' },
        { label: 'Canvas', checked: ws.view === 'canvas', onSelect: ws.showCanvas },
        { label: 'Outline', keys: keysFor('view.outline'), checked: ws.view === 'outline', onSelect: ws.showOutline },
        { label: 'Timeline', keys: keysFor('view.timeline'), checked: ws.view === 'timeline', onSelect: ws.showTimeline },
        { label: 'Plot grid', keys: keysFor('view.grid'), checked: ws.view === 'grid', onSelect: ws.showGrid },
        { label: 'Ideas board', keys: keysFor('view.ideas'), checked: ws.view === 'ideas', onSelect: ws.showIdeas },
        { label: 'Write', keys: keysFor('view.toggleWrite'), checked: writing, disabled: !hasChapters, onSelect: ws.showWrite },
        { label: 'Layout', keys: keysFor('view.layout'), checked: ws.view === 'layout', disabled: !hasChapters, onSelect: ws.showLayout },
        { label: 'Read the manuscript', keys: keysFor('view.read'), checked: ws.view === 'read', disabled: !hasChapters, onSelect: ws.showReading },
        { kind: 'separator' },
        { label: 'Left panel', keys: keysFor('panel.toggle'), checked: ws.sidePanelOpen, onSelect: () => ws.setSidePanelOpen(!ws.sidePanelOpen) },
        { label: useCompanionStore.getState().active().name, keys: keysFor('lunaris.togglePanel'), checked: ws.aiPanelOpen, onSelect: ws.toggleAiPanel },
        { kind: 'separator' },
        {
          kind: 'submenu',
          label: 'Show and snap',
          entries: [
            { label: 'Snap cards into line', checked: usePrefsStore.getState().canvasSnap, onSelect: () => usePrefsStore.getState().set({ canvasSnap: !usePrefsStore.getState().canvasSnap }) },
            { label: 'Fan out links', checked: usePrefsStore.getState().canvasLinkFans, onSelect: () => usePrefsStore.getState().set({ canvasLinkFans: !usePrefsStore.getState().canvasLinkFans }) },
            { label: 'Art on cards', checked: usePrefsStore.getState().canvasArt, onSelect: () => usePrefsStore.getState().set({ canvasArt: !usePrefsStore.getState().canvasArt }) },
            { label: 'Chapter tabs', checked: usePrefsStore.getState().chapterTabs, onSelect: () => usePrefsStore.getState().set({ chapterTabs: !usePrefsStore.getState().chapterTabs }) },
            { label: 'Sentence lengths', checked: usePrefsStore.getState().sentenceRhythm, onSelect: () => usePrefsStore.getState().set({ sentenceRhythm: !usePrefsStore.getState().sentenceRhythm }) },
            { label: 'Chapter overview bar', checked: usePrefsStore.getState().overviewBar, onSelect: () => usePrefsStore.getState().set({ overviewBar: !usePrefsStore.getState().overviewBar }) },
          ],
        },
        { kind: 'separator' },
        { label: 'Focus mode', keys: keysFor('write.focus'), checked: mode.focus, disabled: !writing, onSelect: mode.toggleFocus },
        { label: 'Typewriter mode', keys: keysFor('write.typewriter'), checked: mode.typewriter, disabled: !writing, onSelect: mode.toggleTypewriter },
        { label: 'Dim while typing', checked: usePrefsStore.getState().hushWhileTyping, onSelect: () => usePrefsStore.getState().set({ hushWhileTyping: !usePrefsStore.getState().hushWhileTyping }) },
        { kind: 'separator' },
        {
          label: 'Another chapter beside the page',
          keys: split.side?.kind === 'chapter' || !split.side ? keysFor('view.split') : undefined,
          checked: split.side?.kind === 'chapter',
          disabled: !writing || !otherChapters,
          onSelect: () => (split.side?.kind === 'chapter' ? split.close() : split.openChapter()),
        },
        {
          label: 'This chapter’s notes beside the page',
          checked: split.side?.kind === 'notes',
          disabled: !writing,
          onSelect: () => (split.side?.kind === 'notes' ? split.close() : split.openNotes()),
        },
      ]
    },
  },
  {
    label: 'Story',
    mnemonic: 'S',
    entries: () => {
      const ws = useWorkspaceStore.getState()
      const writing = ws.view === 'write'
      const entry = ws.inspectedEntryId ? useProjectStore.getState().project.codex[ws.inspectedEntryId] : undefined
      const inspected = entry?.name.trim() ? entry : undefined
      const companion = useCompanionStore.getState().active().name
      const selected = writing && !!ws.selection.trim()
      return [
        { label: 'New chapter', onSelect: () => ws.openChapter(useProjectStore.getState().addChapter()) },
        { label: 'New part…', onSelect: () => void askNewPart() },
        { kind: 'submenu', label: 'New codex entry', entries: kindsOf(useProjectStore.getState().project).map((k) => ({ label: `New ${kindNoun(k)}`, onSelect: () => void newFromCodex(k.id) })) },
        { kind: 'separator' },
        {
          kind: 'submenu',
          label: 'At the cursor',
          entries: [
            { label: 'Comment on the selection', keys: keysFor('write.comment'), disabled: !selected, onSelect: () => void startComment() },
            {
              label: 'Insert a scene break',
              keys: keysFor('write.sceneBreak'),
              disabled: !writing,
              onSelect: () => {
                const editor = editorBridge.get()
                if (editor) insertSceneBreak(editor)
              },
            },
            {
              label: 'Add a note',
              keys: keysFor('write.note'),
              disabled: !writing,
              onSelect: () => {
                const editor = editorBridge.get()
                if (editor) insertNote(editor)
              },
            },
            {
              label: 'Insert a picture…',
              disabled: !writing,
              onSelect: () => {
                const editor = editorBridge.get()
                if (editor) void choosePicture().then((picture) => picture && !editor.isDestroyed && insertPicture(editor, picture))
              },
            },
            {
              label: 'Start a new page',
              disabled: !writing,
              onSelect: () => {
                const editor = editorBridge.get()
                if (editor) insertPageBreak(editor)
              },
            },
            { label: 'Move the selection to the cuttings', keys: keysFor('write.cutPassage'), disabled: !selected, onSelect: () => void cutPassage() },
            { label: 'Thesaurus…', keys: keysFor('write.thesaurus'), onSelect: openThesaurus },
          ],
        },
        {
          kind: 'submenu',
          label: 'World',
          entries: [
            { label: 'Name helper…', onSelect: () => useNameHelperStore.getState().show() },
            { label: 'Calendar…', onSelect: () => useCalendarStore.getState().show() },
            { label: 'Languages…', onSelect: () => useLanguagesStore.getState().show() },
            { kind: 'separator' },
            { label: 'Codex kinds…', onSelect: () => useKindsStore.getState().show() },
            { label: 'Link kinds…', onSelect: () => useLinkKindsStore.getState().show() },
            // Follows the entry open in the details panel (on the canvas).
            {
              label: inspected ? `Rename “${inspected.name.trim()}” everywhere…` : 'Rename an entry everywhere…',
              disabled: !inspected,
              onSelect: () => inspected && useRenameStore.getState().show(inspected.id),
            },
          ],
        },
        {
          kind: 'submenu',
          label: 'Revise',
          entries: [
            { label: 'Synopsis…', onSelect: () => useSynopsisStore.getState().show() },
            { label: 'Story structures…', onSelect: () => useStructureStore.getState().show() },
            { label: 'Revision passes…', onSelect: () => useRevisionStore.getState().showPasses() },
            { label: 'What changed…', onSelect: () => useWhatChangedStore.getState().show() },
          ],
        },
        {
          kind: 'submenu',
          label: 'Check',
          entries: [
            {
              label: `Proofread with ${companion}`,
              keys: keysFor('lunaris.proofread'),
              disabled: !writing || useProofreadStore.getState().status === 'running',
              onSelect: () => void useProofreadStore.getState().run(ws.selection ? 'selection' : 'chapter'),
            },
            {
              label: `Read-through notes from ${companion}`,
              disabled: !ws.activeChapterId || useReadThroughStore.getState().status === 'running',
              onSelect: () => void useReadThroughStore.getState().run(),
            },
            { kind: 'separator' },
            { label: 'Word watch…', onSelect: () => useWordWatchStore.getState().show() },
            { label: 'Dialogue by character…', onSelect: () => useDialogueStore.getState().show() },
            { label: 'House style…', onSelect: () => useHouseStyleStore.getState().show() },
          ],
        },
        { kind: 'separator' },
        { label: 'Codex', keys: keysFor('panel.codex'), onSelect: () => useCodexPanelStore.getState().openPanel() },
        { label: 'Cuttings', onSelect: () => useCuttingsStore.getState().openPanel() },
        { label: { idle: 'Read aloud', playing: 'Pause reading aloud', paused: 'Carry on reading aloud' }[useReadAloudStore.getState().status], keys: keysFor('write.readAloud'), disabled: !writing, onSelect: () => useReadAloudStore.getState().toggle() },
        { label: 'Saved prompts…', onSelect: () => useSavedPromptsStore.getState().show() },
        { label: 'Writing stats and goals…', onSelect: () => useStatsStore.getState().setDialogOpen(true) },
      ]
    },
  },
  {
    label: 'Help',
    mnemonic: 'H',
    entries: () => [
      { label: 'Keyboard shortcuts', keys: keysFor('app.shortcuts'), onSelect: () => useSettingsStore.getState().open('shortcuts') },
      { label: `What can I ask ${useCompanionStore.getState().active().name}?`, disabled: useAiStore.getState().busy, onSelect: () => showHelp() },
      { label: 'Welcome tour', onSelect: replayFirstRun },
      { label: 'Check for updates…', onSelect: () => void checkForUpdates({ quiet: false }) },
      {
        label: useCrashStore.getState().reports.length ? `Crash reports (${useCrashStore.getState().reports.length})…` : 'Crash reports…',
        onSelect: () => useCrashStore.setState({ open: true }),
      },
      { kind: 'separator' },
      {
        label: 'About Inkwell',
        onSelect: () => useAboutStore.setState({ open: true }),
      },
    ],
  },
]
