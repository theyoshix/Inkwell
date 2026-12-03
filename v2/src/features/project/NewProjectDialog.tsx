import { useEffect, useState } from 'react'
import { isTauri } from '@/lib/platform/env'
import { Dialog, Select } from '@/ui'
import { useProjectStore } from './projectStore'
import { projectRepository } from './repository'
import { createProjectFromTemplate, TEMPLATES, type TemplateId } from './templates'
import { useWorkspaceStore } from './workspaceStore'

/** Title, author, starting template and folder (Documents/Inkwell unless another is chosen) for a new project. */
export function NewProjectDialog() {
  const open = useWorkspaceStore((s) => s.newProjectOpen)
  const setOpen = useWorkspaceStore((s) => s.setNewProjectOpen)
  if (!open) return null
  return <NewProjectForm onClose={() => setOpen(false)} />
}

function NewProjectForm({ onClose }: { onClose: () => void }) {
  const createProject = useProjectStore((s) => s.createProject)
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [template, setTemplate] = useState<TemplateId>('blank')
  const [parent, setParent] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // New projects go in Documents/Inkwell unless the writer picks another folder.
  useEffect(() => {
    if (!isTauri) return
    let live = true
    projectRepository.defaultProjectsFolder().then(
      (dir) => live && setParent((chosen) => chosen ?? dir),
      () => {},
    )
    return () => {
      live = false
    }
  }, [])

  const name = title.trim() || 'Untitled project'
  const location = parent ? projectRepository.childLocation(parent, name) : null

  const chooseFolder = async () => {
    const dir = await projectRepository.pickFolder('Where should the project folder go?')
    if (dir) setParent(dir)
  }

  const create = async () => {
    setBusy(true)
    setError('')
    try {
      const target = isTauri ? location : 'localStorage'
      if (target && (await projectRepository.projectExists(target))) {
        setError('There is already a project in that folder. Pick another location or title.')
        return
      }
      await createProject(createProjectFromTemplate(template, name, author.trim()), target)
      onClose()
    } catch (err) {
      setError(String(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      title="New project"
      onClose={onClose}
      width={460}
      actions={<>
        <button onClick={onClose}>Cancel</button>
        <button className="primary" disabled={busy || (isTauri && !parent)} onClick={() => void create()}>
          Create project
        </button>
      </>}
    >
      <label>
        Title
        <input value={title} placeholder="Untitled project" onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label>
        Author
        <input value={author} placeholder="Optional" onChange={(e) => setAuthor(e.target.value)} />
      </label>
      <label>
        Start from
        <Select
          value={template}
          options={TEMPLATES.map((t) => ({ value: t.id, label: t.label }))}
          onChange={setTemplate}
          ariaLabel="Template"
        />
        <span className="muted">{TEMPLATES.find((t) => t.id === template)?.description}</span>
      </label>
      {isTauri ? (
        <label>
          Location
          <span className="new-project-location">
            <button type="button" onClick={() => void chooseFolder()}>{parent ? 'Choose another folder…' : 'Choose folder…'}</button>
            <span className="muted">{location ?? 'No folder chosen yet'}</span>
          </span>
        </label>
      ) : (
        <p className="muted">Browser preview: the project is kept in this browser's storage.</p>
      )}
      {error && <p className="new-project-error">{error}</p>}
    </Dialog>
  )
}
