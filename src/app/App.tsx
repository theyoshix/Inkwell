import { lazy, Suspense, useEffect } from 'react'
import { ReactFlowProvider } from '@xyflow/react'
import { AiPanel } from '@/features/ai/AiPanel'
import '@/features/ai/menuContributions'
import '@/features/proofread/menuContributions'
import '@/features/spellcheck/menuContributions'
import '@/features/notes/menuContributions'
import '@/features/readAloud/menuContributions'
import '@/features/cuttings/menuContributions'
import '@/features/thesaurus/menuContributions'
import '@/features/languages/menuContributions'
import '@/features/codex/addFromSelection'
import '@/features/lunaris/fieldReactions'
import '@/features/stats/skyFromWriting'
import './saveErrorNotice'
import './saveOnClose'
import '@/features/memory/keptChat'
import { Binder } from '@/features/binder/Binder'
import { WorkspaceCanvas } from '@/features/canvas/WorkspaceCanvas'
import { CodexInspector } from '@/features/codex/CodexInspector'
import { CardTabs } from '@/features/codex/CardTabs'
import { FloatingCards } from '@/features/codex/FloatingCards'
import { ImportDialog } from '@/features/import/ImportDialog'
import { RestoreDialog } from '@/features/project/RestoreDialog'
import { WriteView } from '@/features/editor/WriteView'
import { BookDetailsDialog } from '@/features/bookDetails/BookDetailsDialog'
import { ExportDialog } from '@/features/export/ExportDialog'
import { useGlobalHotkeys } from '@/features/navigation/useGlobalHotkeys'
import { CuttingsPanel } from '@/features/cuttings/CuttingsPanel'
import { useCuttingsStore } from '@/features/cuttings/cuttingsStore'
import { ResearchShelf } from '@/features/research/ResearchShelf'
import { useResearchStore } from '@/features/research/researchStore'
import { CodexPanel } from '@/features/codex/CodexPanel'
import { useCodexPanelStore } from '@/features/codex/codexPanelStore'
import { SearchPanel } from '@/features/search/SearchPanel'
import { useSearchStore } from '@/features/search/searchStore'
import { useWritingModeStore } from '@/features/editor/writingModeStore'
import { OutlineView } from '@/features/outline/OutlineView'
import { PlotGridView } from '@/features/plotGrid/PlotGridView'
import { TimelineView } from '@/features/timeline/TimelineView'
import { IdeasView } from '@/features/ideas/IdeasView'
import { CalendarDialog } from '@/features/calendar/CalendarDialog'
import { LanguagesDialog } from '@/features/languages/LanguagesDialog'
import { NameHelperDialog } from '@/features/names/NameHelperDialog'
import { RevisionDialogs } from '@/features/revision/RevisionDialogs'
import { WhatChangedDialog } from '@/features/snapshots/WhatChangedDialog'
import { SavedPromptsDialog } from '@/features/savedPrompts/SavedPromptsDialog'
import { ThesaurusDialog } from '@/features/thesaurus/ThesaurusDialog'
import { WordWatchDialog } from '@/features/wordwatch/WordWatchDialog'
import { DialogueDialog } from '@/features/dialogue/DialogueDialog'
import { RenameDialog } from '@/features/rename/RenameDialog'
import { SynopsisDialog } from '@/features/synopsis/SynopsisDialog'
import { StructuresDialog } from '@/features/structure/StructuresDialog'
import { KindsDialog } from '@/features/kinds/KindsDialog'
import { KindStyles } from '@/features/kinds/KindStyles'
import { LinkColorDialog } from '@/features/linkKinds/LinkColorDialog'
import { LinkKindsDialog } from '@/features/linkKinds/LinkKindsDialog'
import { SeriesDialog } from '@/features/series/SeriesDialog'
import { MarkdownSyncDialog } from '@/features/markdownSync/MarkdownSyncDialog'
import { BetaReadersDialog } from '@/features/betaReaders/BetaReadersDialog'
import { EditorDialog } from '@/features/editorEdits/EditorDialog'
import { VersionsDialog } from '@/features/versions/VersionsDialog'
import { EncryptionDialog, UnlockDialog } from '@/features/encryption/EncryptionDialog'
import { SkinEditor } from '@/features/skinEditor/SkinEditor'
import { CrashBoundary } from '@/features/crashReports/CrashBoundary'
import { AboutDialog } from '@/features/about/AboutDialog'
import { CrashReportsDialog } from '@/features/crashReports/CrashReportsDialog'
import { UpdateNotice } from '@/features/updates/UpdateNotice'
import { scheduleLaunchCheck } from '@/features/updates/updateStore'
import { useLibraryStore } from '@/features/library/libraryStore'
import { WelcomeScreen } from '@/features/library/WelcomeScreen'
import { startMarkdownSync } from '@/features/markdownSync/markdownSyncStore'
import { HouseStyleDialog } from '@/features/style/HouseStyleDialog'
import { ReadingView } from '@/features/reading/ReadingView'
import { SendReviewDialog } from '@/features/ai/sendReview/SendReviewDialog'
import { NewProjectDialog } from '@/features/project/NewProjectDialog'
import { useWorkspaceStore, type WorkspaceView } from '@/features/project/workspaceStore'
import { StatsDialog } from '@/features/stats/StatsDialog'
import { SnapshotsDialog } from '@/features/snapshots/SnapshotsDialog'
import { BackgroundLayer, UiLayers, usePrefsStore } from '@/ui'
import { appCommands } from './appCommands'
import { CommandPalette } from './palette/CommandPalette'
import { SettingsDialog } from './settings/SettingsDialog'
import { TitleBar } from './TitleBar'
import { Rail } from './Rail'
import { LunarisPeek } from '@/features/ai/LunarisPeek'
import { SmallLunaris } from '@/features/smallLunaris/SmallLunaris'
import { useHush } from '@/features/hush/useHush'
import './app.css'

// The page engine and its fonts: loaded when first asked for.
const LayoutView = lazy(() => import('@/features/layout/LayoutView').then((m) => ({ default: m.LayoutView })))

/** Each view's name, for the message shown if it fails. */
const VIEW_NAMES: Record<WorkspaceView, string> = {
  canvas: 'the canvas',
  outline: 'the outline',
  timeline: 'the timeline',
  grid: 'the plot grid',
  ideas: 'the ideas board',
  write: 'the writing view',
  layout: 'the layout view',
  read: 'reading mode',
}

/**
 * One frameless window: the rail | the left panel (chapters, the codex or Find, collapsible)
 * | the workspace | Lunaris (or, while she's hidden, her ears peeking in at the
 * right edge). The workspace switches between the canvas, the outline, the
 * timeline, the plot grid, the writing view and the finished book's pages.
 */
export function App() {
  useGlobalHotkeys(appCommands)
  // The Markdown folder, kept in step after saves (when a project has it on).
  useEffect(() => startMarkdownSync(), [])
  // A quiet look for a newer version, right at startup (if allowed).
  useEffect(() => scheduleLaunchCheck(), [])
  const view = useWorkspaceStore((s) => s.view)
  const aiPanelOpen = useWorkspaceStore((s) => s.aiPanelOpen)
  const searchOpen = useSearchStore((s) => s.open)
  const researchOpen = useResearchStore((s) => s.open)
  const codexOpen = useCodexPanelStore((s) => s.open)
  const cuttingsOpen = useCuttingsStore((s) => s.open)
  const sidePanelOpen = useWorkspaceStore((s) => s.sidePanelOpen)
  const railNames = usePrefsStore((s) => s.railLabels)
  // Focus mode: only the writing view, no binder or Lunaris.
  const focus = useWritingModeStore((s) => s.focus) && view === 'write'
  // The welcome screen and project library: at every launch, and from File → Project library….
  const welcome = useLibraryStore((s) => s.showing)
  // While typing, everything but the page can step back (opt-in).
  const hush = useHush(view === 'write' && !welcome && !focus)

  return (
    <ReactFlowProvider>
      <BackgroundLayer />
      <div
        className={
          welcome
            ? 'shell shell--welcome'
            : ['shell', !(aiPanelOpen && !focus) && 'shell--no-ai', !sidePanelOpen && 'shell--no-side', focus && 'shell--focus', railNames && 'shell--rail-names', hush].filter(Boolean).join(' ')
        }
      >
        <TitleBar />
        {welcome && (
          <CrashBoundary area="the welcome screen" scope="part">
            <WelcomeScreen />
          </CrashBoundary>
        )}
        {!welcome && !focus && <Rail />}
        {!welcome && !focus && sidePanelOpen && (
          <CrashBoundary area="the side panel" scope="part" resetKey={codexOpen ? 'codex' : cuttingsOpen ? 'cuttings' : researchOpen ? 'research' : searchOpen ? 'search' : 'binder'}>
            {codexOpen ? <CodexPanel /> : cuttingsOpen ? <CuttingsPanel /> : researchOpen ? <ResearchShelf /> : searchOpen ? <SearchPanel /> : <Binder />}
          </CrashBoundary>
        )}
        {!welcome && (
        <main className="workspace" data-area="workspace">
          {/* First, so what follows can keep clear of them (cardTabs.css). */}
          {!focus && <CardTabs />}
          <CrashBoundary area={VIEW_NAMES[view]} scope="part" resetKey={view}>
            {view === 'canvas' && (
              <>
                <WorkspaceCanvas />
                <CodexInspector />
              </>
            )}
            {view === 'outline' && <OutlineView />}
            {view === 'timeline' && <TimelineView />}
            {view === 'grid' && <PlotGridView />}
            {view === 'ideas' && <IdeasView />}
            {view === 'write' && <WriteView />}
            {view === 'layout' && (
              <Suspense>
                <LayoutView />
              </Suspense>
            )}
            {view === 'read' && <ReadingView />}
          </CrashBoundary>
        </main>
        )}
        {!welcome && !focus && (
          <CrashBoundary area="the companion" scope="part" resetKey={aiPanelOpen ? 'open' : 'peek'}>
            {aiPanelOpen ? <AiPanel /> : <LunarisPeek />}
          </CrashBoundary>
        )}
      </div>
      {/* Pinned cards float over every view; focus mode keeps the page alone. */}
      {!welcome && !focus && <FloatingCards />}
      {!welcome && !focus && <SmallLunaris chapters={sidePanelOpen && !codexOpen && !cuttingsOpen && !researchOpen && !searchOpen} />}
      <NewProjectDialog />
      <SnapshotsDialog />
      <ExportDialog />
      <BookDetailsDialog />
      <StatsDialog />
      <ImportDialog />
      <RestoreDialog />
      <SettingsDialog />
      <CommandPalette />
      <NameHelperDialog />
      <CalendarDialog />
      <LanguagesDialog />
      <RevisionDialogs />
      <WhatChangedDialog />
      <WordWatchDialog />
      <ThesaurusDialog />
      <SavedPromptsDialog />
      <DialogueDialog />
      <RenameDialog />
      <KindsDialog />
      <StructuresDialog />
      <SynopsisDialog />
      <KindStyles />
      <LinkKindsDialog />
      <LinkColorDialog />
      <SeriesDialog />
      <MarkdownSyncDialog />
      <BetaReadersDialog />
      <EditorDialog />
      <VersionsDialog />
      <EncryptionDialog />
      <UnlockDialog />
      <SkinEditor />
      <CrashReportsDialog />
      <AboutDialog />
      <UpdateNotice />
      <HouseStyleDialog />
      <SendReviewDialog />
      <UiLayers />
    </ReactFlowProvider>
  )
}
