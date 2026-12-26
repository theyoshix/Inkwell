// @vitest-environment happy-dom
import { strToU8, zipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { docToText } from '@/lib/text/words'
import { parseScrivener, sketchKindOf, sketchOf, statusFromName, zippedProject, type ScrivenerReader } from './scrivener'

const rtf = (...paragraphs: string[]) => `{\\rtf1\\ansi{\\fonttbl\\f0 Palatino;}\\f0 ${paragraphs.join('\\par ')}\\par}`

/** A Scrivener 3 project: a part holding a chapter folder of scenes, a lone chapter, research, sketches, notes. */
const SCRIVX3 = `<?xml version="1.0" encoding="UTF-8"?>
<ScrivenerProject Version="2.0">
  <Binder>
    <BinderItem UUID="D" Type="DraftFolder"><Title>Manuscript</Title><Children>
      <BinderItem UUID="P1" Type="Folder"><Title>Part One</Title><Children>
        <BinderItem UUID="C1" Type="Folder"><Title>Hollowmere</Title>
          <MetaData><StatusID>2</StatusID></MetaData>
          <Keywords><KeywordID>0</KeywordID></Keywords>
          <Children>
            <BinderItem UUID="S1" Type="Text"><Title>Scene 1</Title></BinderItem>
            <BinderItem UUID="S2" Type="Text"><Title>Mira at the gate</Title><Keywords><KeywordID>1</KeywordID></Keywords></BinderItem>
            <BinderItem UUID="S3" Type="Text"><Title>Empty</Title></BinderItem>
          </Children>
        </BinderItem>
      </Children></BinderItem>
      <BinderItem UUID="C2" Type="Text"><Title>Ashfall</Title><MetaData><StatusID>3</StatusID></MetaData></BinderItem>
    </Children></BinderItem>
    <BinderItem UUID="R" Type="ResearchFolder"><Title>Research</Title><Children>
      <BinderItem UUID="Q" Type="Text"><Title>On salt</Title></BinderItem>
      <BinderItem UUID="IMG" Type="Image"><Title>Map</Title></BinderItem>
      <BinderItem UUID="PDF" Type="PDF"><Title>Old atlas</Title></BinderItem>
      <BinderItem UUID="CH" Type="Folder"><Title>Characters</Title><Children>
        <BinderItem UUID="M" Type="Text"><Title>Mira</Title></BinderItem>
      </Children></BinderItem>
    </Children></BinderItem>
    <BinderItem UUID="T" Type="TrashFolder"><Title>Trash</Title><Children><BinderItem UUID="X" Type="Text"><Title>Cut</Title></BinderItem></Children></BinderItem>
    <BinderItem UUID="FM" Type="Folder"><Title>Front Matter</Title></BinderItem>
    <BinderItem UUID="PL" Type="Folder"><Title>Places</Title><Children><BinderItem UUID="H" Type="Text"><Title>Hollowmere</Title></BinderItem></Children></BinderItem>
    <BinderItem UUID="N" Type="Folder"><Title>Notes</Title><Children><BinderItem UUID="N1" Type="Text"><Title>Ending</Title></BinderItem></Children></BinderItem>
  </Binder>
  <Keywords><Keyword ID="0" Color="0.5 0.5 0.5"><Title>The feud</Title></Keyword><Keyword ID="1"><Title>Mira</Title></Keyword></Keywords>
  <StatusSettings><StatusItems><Status ID="1">To Do</Status><Status ID="2">Revised Draft</Status><Status ID="3">Done</Status></StatusItems></StatusSettings>
</ScrivenerProject>`

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47])

const FILES3: Record<string, string | Uint8Array> = {
  'Files/Data/S1/content.rtf': rtf('Rain fell.', '#', 'Later.'),
  'Files/Data/S1/synopsis.txt': 'Arrival',
  'Files/Data/S2/content.rtf': rtf('Mira {\\i waited}.'),
  'Files/Data/S2/notes.rtf': rtf('Check the gate’s name.'),
  'Files/Data/C1/synopsis.txt': '﻿Mira comes home.\n',
  'Files/Data/C2/content.rtf': rtf('Ash fell.'),
  'Files/Data/C2/synopsis.txt': 'The fire.',
  'Files/Data/X/content.rtf': rtf('Thrown away.'),
  'Files/Data/Q/content.rtf': rtf('Salt keeps.', 'So they say.'),
  'Files/Data/IMG/content.png': PNG,
  'Files/Data/M/content.rtf': rtf('Quick and wary.', 'Role: Courier', 'Age:', 'Nineteen'),
  'Files/Data/H/synopsis.txt': 'A marsh town.',
  'Files/Data/N1/content.rtf': rtf('Make it bitter.'),
}

const readerOf =
  (files: Record<string, string | Uint8Array>): ScrivenerReader =>
  async (path) => {
    const f = files[path]
    return f === undefined ? null : typeof f === 'string' ? strToU8(f) : f
  }

describe('a Scrivener 3 project', () => {
  it('makes chapters of the draft: a folder of scenes, and a lone document', async () => {
    const { manuscript } = await parseScrivener(SCRIVX3, readerOf(FILES3), 'Novel.scrivx')
    expect(manuscript.chapters.map((c) => c.title)).toEqual(['Hollowmere', 'Ashfall'])
    expect(manuscript.chapters[0].part).toBe('Part One')
    expect(manuscript.splitBy).toBe('the binder')
    expect(manuscript.wordCount).toBe(7)

    const [hollow, ash] = manuscript.chapters
    const blocks = hollow.content.content!
    expect(blocks.map((b) => b.type)).toEqual(['paragraph', 'horizontalRule', 'paragraph', 'horizontalRule', 'paragraph'])
    expect(docToText(hollow.content)).toContain('Mira waited.')
    expect(blocks[4].content).toContainEqual({ type: 'text', text: 'waited', marks: [{ type: 'italic' }] })
    const sceneKey = blocks[3].attrs!.id as string
    expect(hollow).toMatchObject({
      synopsis: 'Mira comes home.',
      status: 'revising',
      keywords: ['The feud'],
      sceneSummaries: { opening: 'Arrival', [sceneKey]: 'Mira at the gate' },
      sceneKeywords: { [sceneKey]: ['Mira'] },
      notes: ['Mira at the gate\nCheck the gate’s name.'],
    })
    expect(ash).toMatchObject({ title: 'Ashfall', synopsis: 'The fire.', status: 'done', wordCount: 2 })
    expect(ash).not.toHaveProperty('sceneSummaries')
  })

  it('brings keywords, sketches, research and notes, and says what it leaves out', async () => {
    const { extras } = await parseScrivener(SCRIVX3, readerOf(FILES3), 'Novel.scrivx')
    expect(extras.keywords).toEqual([
      { name: 'The feud', count: 1 },
      { name: 'Mira', count: 1 },
    ])
    expect(extras.sketches).toEqual([
      { kind: 'character', name: 'Mira', summary: 'Quick and wary.', fields: { Role: 'Courier', Age: 'Nineteen' } },
      { kind: 'location', name: 'Hollowmere', summary: 'A marsh town.', fields: {} },
    ])
    expect(extras.research).toEqual([
      { kind: 'quote', title: 'On salt', text: 'Salt keeps.\n\nSo they say.' },
      { kind: 'image', title: 'Map', text: '', image: 'data:image/png;base64,iVBORw==' },
    ])
    expect(extras.notes).toEqual(['Ending\nMake it bitter.'])
    expect(extras.leftOut).toEqual(['Old atlas', 'Front Matter'])
  })
})

describe('a Scrivener 2 project', () => {
  const SCRIVX2 = `<?xml version="1.0" encoding="UTF-8"?>
<ScrivenerProject Version="1.0">
  <Binder>
    <BinderItem ID="0" Type="DraftFolder"><Title>Draft</Title><Children>
      <BinderItem ID="7" Type="Text"><Title>Chapter One</Title>
        <MetaData><StatusID>0</StatusID><Keywords><KeywordRef ID="4"/></Keywords></MetaData>
      </BinderItem>
      <BinderItem ID="8" Type="Text"><Title>Untitled</Title><Synopsis>Only planned.</Synopsis></BinderItem>
      <BinderItem ID="9" Type="Text"><Title>Nothing yet</Title></BinderItem>
    </Children></BinderItem>
  </Binder>
  <Keywords><Keyword ID="4">Storm</Keyword></Keywords>
  <StatusSettings><StatusItems><Status ID="0">First Draft</Status></StatusItems></StatusSettings>
</ScrivenerProject>`

  it('reads Files/Docs, keyword references, and a synopsis kept in the binder', async () => {
    const files = { 'Files/Docs/7.rtf': rtf('It began.'), 'Files/Docs/7_synopsis.txt': 'The start.', 'Files/Docs/7_notes.rtf': rtf('Too slow?') }
    const { manuscript, extras } = await parseScrivener(SCRIVX2, readerOf(files), 'Old.scrivx')
    expect(manuscript.chapters).toHaveLength(2)
    expect(manuscript.chapters[0]).toMatchObject({ title: 'Chapter One', synopsis: 'The start.', status: 'draft', keywords: ['Storm'], notes: ['Chapter One\nToo slow?'] })
    expect(manuscript.chapters[1]).toMatchObject({ title: 'Untitled', synopsis: 'Only planned.', wordCount: 0 })
    expect(extras.keywords).toEqual([{ name: 'Storm', count: 1 }])
  })
})

describe('reading errors', () => {
  it('says when the file isn’t a Scrivener project, or has no draft', async () => {
    await expect(parseScrivener('not xml at all', readerOf({}), 'X.scrivx')).rejects.toThrow("isn't a Scrivener project")
    await expect(parseScrivener('<ScrivenerProject><Binder/></ScrivenerProject>', readerOf({}), 'X.scrivx')).rejects.toThrow('has no Draft folder')
  })
})

describe('zippedProject', () => {
  it('finds the project in a backup zip, and reads beside it', async () => {
    const zip = zipSync({
      '__MACOSX/Novel.scriv/._Novel.scrivx': strToU8('junk'),
      'Novel.scriv/Novel.scrivx': strToU8(SCRIVX3),
      'Novel.scriv/Files/Data/C2/content.rtf': strToU8(rtf('Ash fell.')),
      'Novel.scriv/Files/Data/Q/content.pdf': strToU8('not wanted'),
    })
    const project = zippedProject(zip, 'Novel.zip')
    expect(project.scrivxName).toBe('Novel.scrivx')
    expect(project.scrivx).toContain('<ScrivenerProject')
    expect(await project.read('Files/Data/C2/content.rtf')).not.toBeNull()
    expect(await project.read('Files/Data/Q/content.pdf')).toBeNull()
  })

  it('says when a zip has no project, or isn’t a zip', () => {
    expect(() => zippedProject(zipSync({ 'a.txt': strToU8('a') }), 'Other.zip')).toThrow('no Scrivener project')
    expect(() => zippedProject(strToU8('plain text'), 'Fake.zip')).toThrow("isn't a zip")
  })
})

describe('the pieces', () => {
  it('maps statuses', () => {
    expect(statusFromName('No Status')).toBeUndefined()
    expect(statusFromName('First Draft')).toBe('draft')
    expect(statusFromName('Revised Draft')).toBe('revising')
    expect(statusFromName('Final Draft')).toBe('done')
    expect(statusFromName('To Do')).toBe('draft')
  })

  it('tells sketch folders by name', () => {
    expect(sketchKindOf('Characters')).toBe('character')
    expect(sketchKindOf('Cast')).toBe('character')
    expect(sketchKindOf('Settings & Places')).toBe('location')
    expect(sketchKindOf('Factions')).toBe('faction')
    expect(sketchKindOf('Front Matter')).toBeNull()
  })

  it('reads a sketch’s labelled lines as details', () => {
    expect(sketchOf('character', 'Voss', ['Wants: the throne', 'Fears:', 'Water', 'Drowning', 'A cold man.'], 'Villain.')).toEqual({
      kind: 'character',
      name: 'Voss',
      summary: 'Villain.',
      fields: { Wants: 'the throne', Fears: 'Water\nDrowning\nA cold man.' },
    })
  })
})
