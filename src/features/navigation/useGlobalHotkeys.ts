import { useEffect } from 'react'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { useFindBarStore } from '@/features/editor/find/findBarStore'
import { useCodexPanelStore } from '@/features/codex/codexPanelStore'
import { cutPassage } from '@/features/cuttings/cuttingsActions'
import { openThesaurus } from '@/features/thesaurus/thesaurusActions'
import { useReadAloudStore } from '@/features/readAloud/readAloudStore'
import { useProofreadStore } from '@/features/proofread/proofreadStore'
import { useWritingModeStore } from '@/features/editor/writingModeStore'
import { commentOnReadingSelection, stepReading } from '@/features/reading/readingActions'
import { useSearchStore } from '@/features/search/searchStore'
import { renameSelectedCard } from '@/features/canvas/cardEdit'
import { useCanvasFilterStore } from '@/features/canvas/canvasFilter'
import { selectAllCards } from '@/features/canvas/canvasSelection'
import { comboFromEvent, commandForCombo, effectiveBindings, usePrefsStore, type CommandId } from '@/ui'
import { needsModifier } from '@/ui/keys/keymap'
import { moveToArea, trackAreaFocus } from '@/ui/keys/areas'
import { useSettingsStore } from '@/ui/settings/settingsStore'
import { startComment } from '@/features/comments/startComment'
import { editorBridge } from '@/features/editor/editorBridge'
import { insertSceneBreak } from '@/features/editor/sceneBreak'
import { insertNote } from '@/features/notes/noteNode'
import { showChapter, useLayoutStore } from '@/features/layout/layoutStore'
import { useSplitStore } from '@/features/split/splitStore'
import { useTabsStore } from '@/features/tabs/tabsStore'
import { adjacentChapterIds } from './useAdjacentChapters'
import { useHistoryStore } from './historyStore'

/** App-level actions the shortcuts trigger, supplied by the shell. */
export interface HotkeyCommands {
  newProject: () => void
  openProject: () => void
  save: () => void
  exportManuscript: () => void
  commandPalette: () => void
}

/**
 * What each command does from the keyboard. Returns false when it doesn't
 * apply right now (find outside the writing view, no next chapter), so the
 * key press is left alone for anything else that wants it.
 */
function runCommand(id: CommandId, commands: HotkeyCommands): boolean {
  const ws = useWorkspaceStore.getState()
  const writing = ws.view === 'write'
  switch (id) {
    case 'project.new':
      commands.newProject()
      return true
    case 'project.open':
      commands.openProject()
      return true
    case 'project.save':
      commands.save()
      return true
    case 'project.export':
      commands.exportManuscript()
      return true
    case 'view.toggleWrite':
      if (writing) ws.showCanvas()
      else ws.showWrite()
      return true
    case 'view.outline':
      ws.showOutline()
      return true
    case 'view.timeline':
      ws.showTimeline()
      return true
    case 'view.grid':
      ws.showGrid()
      return true
    case 'view.ideas':
      ws.showIdeas()
      return true
    case 'view.layout':
      ws.showLayout()
      return true
    case 'view.read':
      ws.showReading()
      return true
    case 'view.split':
      if (!writing) return false
      useSplitStore.getState().toggle()
      return true
    case 'nav.quickJump':
      useSearchStore.getState().openPanel()
      return true
    case 'panel.toggle':
      ws.setSidePanelOpen(!ws.sidePanelOpen)
      return true
    case 'panel.codex': {
      // Pressed again, back to the chapters.
      const codex = useCodexPanelStore.getState()
      if (codex.open && ws.sidePanelOpen) codex.close()
      else codex.openPanel()
      return true
    }
    case 'nav.prevChapter':
    case 'nav.nextChapter': {
      const order = useProjectStore.getState().project.chapterOrder
      const open = ws.view === 'layout' ? useLayoutStore.getState().chapter : ws.activeChapterId
      const { prev, next } = adjacentChapterIds(order, open)
      const target = id === 'nav.prevChapter' ? prev : (next ?? (open ? undefined : order[0]))
      if (!target) return false
      showChapter(target)
      return true
    }
    case 'nav.back':
      return useHistoryStore.getState().goBack()
    case 'nav.forward':
      return useHistoryStore.getState().goForward()
    case 'tabs.next':
    case 'tabs.prev':
      return writing && usePrefsStore.getState().chapterTabs && useTabsStore.getState().step(id === 'tabs.next' ? 1 : -1)
    case 'tabs.close': {
      // The last tab stays: the page always shows a chapter.
      const tabs = useTabsStore.getState()
      if (!writing || !usePrefsStore.getState().chapterTabs || tabs.tabs.length < 2 || !ws.activeChapterId) return false
      tabs.close(ws.activeChapterId)
      return true
    }
    case 'canvas.rename':
      return ws.view === 'canvas' && renameSelectedCard()
    case 'write.focus':
      if (!writing) return false
      useWritingModeStore.getState().toggleFocus()
      return true
    case 'write.typewriter':
      if (!writing) return false
      useWritingModeStore.getState().toggleTypewriter()
      return true
    case 'write.comment':
      return ws.view === 'read' ? commentOnReadingSelection() : writing && startComment()
    case 'write.sceneBreak': {
      const editor = editorBridge.get()
      return writing && !!editor && insertSceneBreak(editor)
    }
    case 'write.note': {
      const editor = editorBridge.get()
      return writing && !!editor && insertNote(editor)
    }
    case 'write.readAloud':
      if (!writing) return false
      useReadAloudStore.getState().toggle()
      return true
    case 'write.cutPassage':
      return writing && cutPassage()
    case 'write.thesaurus':
      if (!writing) return false
      openThesaurus()
      return true
    case 'search.find':
    case 'search.replace':
      // On the canvas, Find looks for cards; in the writing view both open the find bar.
      if (id === 'search.find' && ws.view === 'canvas') {
        useCanvasFilterStore.getState().openFind()
        return true
      }
      if (!writing) return false
      useFindBarStore.getState().openBar({ replace: id === 'search.replace', seed: ws.selection })
      return true
    case 'search.project':
    case 'search.projectReplace':
      useSearchStore.getState().openPanel({ replace: id === 'search.projectReplace', seed: ws.selection })
      return true
    case 'lunaris.proofread':
      if (!writing) return false
      void useProofreadStore.getState().run(ws.selection ? 'selection' : 'chapter')
      return true
    case 'lunaris.togglePanel':
      ws.toggleAiPanel()
      return true
    case 'app.palette':
      commands.commandPalette()
      return true
    case 'app.settings':
      useSettingsStore.getState().open()
      return true
    case 'app.shortcuts':
      useSettingsStore.getState().open('shortcuts')
      return true
    case 'focus.nextArea':
      return moveToArea(1)
    case 'focus.prevArea':
      return moveToArea(-1)
  }
}

/**
 * Install the app-wide keyboard shortcuts: each press is matched against the
 * writer's current bindings (ui/keys/keymap.ts lists the commands and their
 * defaults). Escape also leaves focus mode when nothing else used it.
 *
 * While a modal dialog is open it owns the keyboard: only Save still works.
 * App-level commands are passed in, so this feature doesn't depend on the shell.
 * The mouse's back and forward buttons go back and forward (historyStore.ts).
 */
export function useGlobalHotkeys(commands: HotkeyCommands) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const combo = comboFromEvent(e)
      if (!combo) return
      // Never take a plain key from someone typing (older saved bindings could have one).
      const t = e.target
      const typing = t instanceof HTMLElement && (t.isContentEditable || t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement)
      if (typing && needsModifier(combo)) return
      // Ctrl+A outside a text field would select every bit of text in the window
      // (panels, menus, the companion's bubbles). Select cards on the canvas instead; elsewhere, nothing.
      if (combo === 'Ctrl+A' && !typing && !(t instanceof HTMLSelectElement)) {
        e.preventDefault()
        // Not with a dialog open: the cards behind it aren't what you're working with.
        const dialogOpen = !!document.querySelector('[role="dialog"][aria-modal="true"]')
        if (!dialogOpen && useWorkspaceStore.getState().view === 'canvas') selectAllCards()
        return
      }
      const id = commandForCombo(combo, effectiveBindings(usePrefsStore.getState().keybindings))

      if (document.querySelector('[role="dialog"][aria-modal="true"]') && id !== 'project.save') return

      // Undo and redo outside a text field are the project's (cards, links, notes, regions,
      // chapter details); in a field or the editor, the field's own undo runs instead.
      if (!typing && (combo === 'Ctrl+Z' || combo === 'Ctrl+Y' || combo === 'Ctrl+Shift+Z')) {
        e.preventDefault()
        // Reading mode: comments made while reading come first (their chapter's own undo).
        if (useWorkspaceStore.getState().view === 'read' && stepReading(combo === 'Ctrl+Z' ? 'undo' : 'redo')) return
        // Layout: its pictures and new pages come first.
        if (useWorkspaceStore.getState().view === 'layout' && useLayoutStore.getState().step(combo === 'Ctrl+Z' ? 'undo' : 'redo')) return
        const store = useProjectStore.getState()
        if (combo === 'Ctrl+Z') store.undo()
        else store.redo()
        return
      }

      if (e.key === 'Escape' && !e.defaultPrevented && useWritingModeStore.getState().focus) {
        // Escape that nothing else used (find bar, menus and dialogs handle their own).
        useWritingModeStore.getState().setFocus(false)
        return
      }
      if (id && runCommand(id, commands)) e.preventDefault()
    }
    // The mouse's back and forward buttons go back and forward too (not while a dialog is open).
    const onMouse = (e: MouseEvent) => {
      if ((e.button !== 3 && e.button !== 4) || document.querySelector('[role="dialog"][aria-modal="true"]')) return
      e.preventDefault()
      if (e.button === 3) useHistoryStore.getState().goBack()
      else useHistoryStore.getState().goForward()
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('mouseup', onMouse)
    // F6 returns to where the keyboard last was in each area.
    const stopTracking = trackAreaFocus()
    return () => {
      stopTracking()
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('mouseup', onMouse)
    }
  }, [commands])
}
