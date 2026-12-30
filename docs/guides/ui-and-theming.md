# UI primitives and theming

Code: [`src/ui/`](../../src/ui/), [`src/app/theme.css`](../../src/app/theme.css).

## The rule: no native chrome

Inkwell's look is maximalist and skinnable, so nothing may fall back to
browser or OS defaults. Use these instead:

| Never | Use |
|---|---|
| `title="…"` | `data-tip="…"` (+ optional `data-tip-keys={useKeys('nav.quickJump')}`, never a literal shortcut) on any element |
| `<select>` | `<Select value options onChange />` |
| `<input type="date">` | `<DatePicker value onChange min? />` (`YYYY-MM-DD` strings) |
| `prompt()` / `confirm()` / `alert()` | `await askText({...})` / `await askConfirm({...})` / `await showMessage({...})` |
| `<datalist>`, or a select too long to scan | `<SearchPick label find open onOpenChange … />`: a button that becomes a search field, for lists that are long or can grow (offer making what isn't there as an option) |
| Native context menu | `onContextMenu={(e) => openContextMenu(e, entries)}` |
| Custom modal markup | `<Dialog title onClose actions>`; tall bodies scroll; `initialFocus="action"` for read-mostly dialogs |

All of these are exported from `@/ui`. Inputs, textareas, checkboxes and
scrollbars stay native elements but are fully restyled in `theme.css`.

Files and folders go through Inkwell's own browser (`browseForFile`,
`browseForFolder`, `browseForSave`; see [import.md](import.md#choosing-the-file-the-themed-file-browser)),
with the system dialog as its fallback. Still native: the webview's spellcheck
squiggles in small inputs; the manuscript uses our own ([spellcheck.md](spellcheck.md)).

## How the layers work

`<UiLayers />` (mounted once in App) renders the open menu, the pending ask
dialog and the active tooltip, and owns the global `contextmenu` listener:

- If a component already handled the right-click (`openContextMenu` calls
  `preventDefault`), it does nothing.
- Otherwise, on a text field or selected text it opens the themed
  Cut/Copy/Paste menu. Anywhere else it just blocks the native menu.
- In dev builds, **Shift+right-click** shows the native menu so Inspect still works.

Tooltips use one delegated listener: hovering or keyboard-focusing anything
with `data-tip` shows it after 450 ms. Moving between tipped elements quickly
skips the delay. There are no wrapper components.

A `{ kind: 'submenu', label, entries }` line opens more lines beside it, on hover
or with →; ← or Escape goes back. Submenus are for the menu bar's longer menus:
right-click menus stay flat.

Menus support arrow keys, Home/End, Enter, Escape and type-ahead. Choosing an
item returns focus to where it was *before* running the action, which is what
makes Cut/Paste work in the editor.

## Menus from other features

A feature can add entries to another feature's menu without importing it:

```ts
contributeToMenu<EditorMenuContext>('editor', ({ selection }) => [
  { kind: 'heading', label: 'Lunaris' },
  { label: 'Rephrase', disabled: !selection, onSelect: () => … },
])
```

Builders may be async (spelling suggestions are). Pass `'top'` as the third
argument to place the group above the owner's entries. The owner calls
`await collectMenuContributions(slot, ctx)`, gets `{ top, bottom }`, and opens
the menu with `openMenuAt(x, y, [...top, ...own, ...bottom])`. A contributor that
throws or takes longer than 800 ms is skipped, so it can't hold the menu up.

Give every module-level contribution a **key** (fourth argument, e.g.
`'lunaris-actions'`). Registering the same key again replaces the section in
place, so a module that runs twice (hot reload in `npm run dev`/`tauri dev`)
can't show its section twice.

## Focus

Three kinds, all in `theme.css`, colored by the `focus-ring` and `focus-glow` tokens:

- **Controls** (buttons, selects, checkboxes): a ring, only when reached by keyboard (`:focus-visible`).
- **Text fields**: an accent border and soft glow while active. Chromium counts
  a clicked text field as keyboard-focused, so they opt out of the ring.
- **Containers** that hold focus only for key handling (`tabIndex={-1}`: menus,
  dialogs): nothing; their contents show focus.

Borderless fields that look like page text (the chapter title and synopsis)
use a quieter underline. The manuscript itself shows only the caret.

## Screen readers and the keyboard

Everything the mouse does has a keyboard way, and everything a screen reader
lands on has a name of its own rather than its run-together text.

- **Areas** ([areas.ts](../../src/ui/keys/areas.ts)): the window's big parts
  carry `data-area` (menus, rail, chapters or Find, the workspace, the entry
  details, split view, comments, the structure beside the outline, the
  companion). **F6** and **Shift+F6** (rebindable: `focus.nextArea`,
  `focus.prevArea`) move between them, wrapping round. Entering an area puts
  the keyboard back where it last was there (`trackAreaFocus`); the first
  time, on its starting point: an element marked `data-area-start` (the open
  chapter in the binder, the message box in the companion's panel), else the
  page, else the first canvas card, else its first control. An area inside
  another is a stop of its own. Give a new panel `data-area` and, if its first
  control isn't the right landing place, mark one `data-area-start`.
- **Names**: every control gets a name a person would say. Icon buttons have
  `aria-label` (with `data-tip` for the eye); rows that pack several facts
  get one name that reads them in order: a chapter is "Chapter 2: Ashfall,
  draft, 1,240 words" in the binder and on its card (`chapterName`); canvas
  cards and links are named by `cardLabel` and their ends
  ([cardLabels.ts](../../src/features/canvas/cardLabels.ts)), set as React
  Flow's `ariaLabel` in `buildGraph`. Decorative parts (status dots, faces)
  are `aria-hidden`.
- **Lists of things you open** keep list semantics: the `<li>` holds the
  drag and context menu, and a `role="button"` row inside it takes Tab, Enter
  and Space (a list item can't be a button itself). The binder's open chapter
  is `aria-current="page"`.
- **Context menus from the keyboard** (the context menu key or Shift+F10):
  `openContextMenu` opens under the focused element when the event's point
  isn't over its target (`contextMenuAnchor`; a right-click always is). The
  editor's menu opens at the caret. Focus goes back where it was when a menu
  closes.
- **The canvas**: Tab reaches each card; each reads its name, then what it can
  do (`cardKeysHint`, given to React Flow's `ariaLabelConfig` in place of its
  own, which offers Delete; cards are only deleted from their menu, with a
  confirmation). Enter opens a card like a double-click (a chapter's page then
  takes the keyboard, `editorBridge.focusNext`); Space selects it; on a
  selected card the arrow keys move it (Shift for bigger steps), saved as one
  change on key-up, with React Flow announcing the new place; elsewhere the
  arrows move the camera. F2 renames.
- **Check a view**: paste [a11y-audit.js](../../scripts/a11y-audit.js) into the browser console (it lists
  unnamed controls, placeholder-only fields, clickable things Tab can't reach
  and images without `alt`) in each view, the inspector and each dialog. All
  were empty when this section was written.

## Skins and tokens

A skin is a `ThemeDefinition` in [themes.ts](../../src/ui/theme/themes.ts):

- `id`, `name`, `scheme: 'dark' | 'light'`;
- a value for every `TokenName`;
- `canvasPattern`: the canvas board's background, one layer or several drawn
  on top of each other (`dots`, `lines`, `cross` or `none`, with spacing, line
  width and opacity), colored by the `canvas-pattern` token. Selene: a star
  chart (faint coordinate grid over star dust); Hexshield: a blueprint grid;
  the flat skins: dots;
- `relationshipStyle`: `curve` (default) or `constellation` (links glow like
  a star chart's lines between the cards' link points, which Selene draws as
  stars). Both curve, with no arrowheads;
- `fonts`: the default font id for each role (interface, headings, manuscript);
- optionally `background: { kind }`, the animated field: `hexfield`,
  `moonfield`, `sunfield`, `tracefield`, `inkfield`, `orrery`, `rainfield`, or
  one of the gentle rains on trial, `windowrain` or `streetrain` (see
  Background field).

The gentle rains are two trial skins sharing one palette and one chrome file
(`skins/gentle-rain.css`); the rain on glass is in `fields/glass.glsl`, apart from Shigure's city, for later window views: **Shigure**, rain beading and running on a window
with a city out of focus beyond (each bead a little lens showing the lights
flipped); **Yudachi**, a street at dusk, rain catching the
lamps and landing on the wet road. They follow the clock (`u_day`,
`u_twilight`), and the rain eases while Lunaris thinks (`u_hush`). Rain
doesn't react to typing. Whichever survives gets its own name and file.

`applyTheme` writes the tokens as CSS custom properties (`accent` → `--accent`)
on `<html>` and sets `data-skin`, `data-background` and `color-scheme`.
`theme.css` repeats the default skin's values for the first paint; a test
(`theme.test.ts`) fails if they drift apart.

The skins: **Selene** (default), a lunar observatory: true black, moonlight
hairlines, smoked-glass side panels around a clear workspace (a window onto the
sky: frosting it blurred the stars into smudges), Marcellus headings, moonlit panel edges
(brighter on the side facing the moon, stronger near full moon; see
[moonlight.ts](../../src/ui/sky/moonlight.ts)), moon-phase status dots (draft = new, revising = half, done = full), a star-chart
canvas with constellation relationships ([skins/selene.css](../../src/ui/theme/skins/selene.css)).
**Solaris**, Selene's daytime counterpart and a light skin: parchment-white
glass in warm light, the real sun on its arc across a clear workspace,
sunlit panel edges (a gold hairline on the side facing the sun, from
`--sun-angle`; faint while it's down), gold primary buttons with dark text,
status dots that end as a small sun, and blue search marks apart from the
gold ([skins/solaris.css](../../src/ui/theme/skins/solaris.css)).
**Hexshield**, cyan hardlight over a hex lattice. **Hardlight**, Hexshield
refined: true black and teal, HUD corner brackets on every panel (longer on
the one holding focus), telemetry-style labels (spaced capitals with a lit
tick), square LEDs for status dots, a reticle-grid canvas, and wider gutters
where the field's circuit traces run ([skins/hardlight.css](../../src/ui/theme/skins/hardlight.css)).
**Ink & Void**, ink in dark water: soft frosted panels whose edges carry an
oil-slick sheen (accent, `field-bright` and `field-heat` in one masked
gradient, brighter on focus), EB Garamond headings, the title in the
sheen's colors, status dots as drops of ink ([skins/ink-void.css](../../src/ui/theme/skins/ink-void.css)).
**Astrolabe**, engraved brass on midnight blue: a double hairline on every
panel, an engraved tick scale along the title bar, Marcellus small capitals,
polished-brass primary buttons, status dots as planets on their orbits, and
blue search marks so they stay apart from the brass ([skins/astrolabe.css](../../src/ui/theme/skins/astrolabe.css)).
**Neon Rain**, a city at night in the rain: violet-black glass around a
clear workspace (frosting it blurred the rain away), hot magenta with cyan
and amber among it, panel edges as neon tubes (dim at rest; the
panel in use lights up and flickers on once, only with motion allowed and
effects on), the brand lit as a sign, Orbitron headings, tube status dots,
and cyan search marks apart from the magenta ([skins/neon-rain.css](../../src/ui/theme/skins/neon-rain.css)).
**Midnight** and
**Parchment**, flat and calm. **High contrast** (`contrast`), for low
vision and bright rooms: white on black, yellow for what's active and
focused, every edge drawn (grey hairlines, white around menus and dialogs),
nothing translucent and no background field; search hits are blue so white
text stays readable on them. [skins/contrast.css](../../src/ui/theme/skins/contrast.css)
thickens the focus ring and the spelling and proofreading lines, and selects
text in yellow. `contrast.test.ts` holds it to AAA (7:1) for body and muted
text and 4.5:1 for the accent, edges and focus ring; every skin is held to
AA.

Token groups worth knowing:

| Group | Tokens | Flat skins |
|---|---|---|
| Glass | `glass-chrome`, `glass-panel`, `glass-page`, `glass-blur` | opaque surface colors, `0px` blur |
| Light | `glow`, `glow-strong`, `border-bright`, `text-glow` | `transparent` / `none` |
| Shape | `radius`, `radius-sm`, `chamfer` | `chamfer: 0px` |
| Companion | `bubble-radius`, `bubble-tail` (the corner nearest the speaker), `bubble-them-bg`, `bubble-them-tint` (how much of their color warms their bubble, a %), `bubble-them-edge` (the same for its hairline), `bubble-you-bg`, `bubble-you-edge`, `bubble-sheen` (top highlight, an alpha), `bubble-shadow`, `portrait-radius`, `companion-halo` (their glow, an alpha) | sheen `0`, shadow `none` |
| Field | `field-dim`, `field-bright`, `field-heat`, `field-lunaris` (Lunaris's light: her halo, her tint), `field-twilight` (the dawn/dusk sky), `scanline` | unused |

**Lunaris's red** (`field-lunaris`) is tuned per skin: Selene garnet, Solaris oxblood, Hexshield
and Hardlight lit red, Ink & Void deep rose, Astrolabe garnet, Neon Rain a red sign, Midnight
crimson, Parchment oxblood. It leans cool (toward wine) so it
never reads as `danger`, which leans warm; contrast.test.ts holds every skin to
3:1 against the panel glass and a clear difference from `danger` (ΔE ≥ 23).
Hexshield's and Neon Rain's danger is orange for that reason.

The companion window's tokens say how much and what shape, never which color:
each companion has its own color (`--companion`, set on their window), and a
root-level token can't refer to it, so `ai.css` mixes it in by the amounts the
skin gives. That keeps writers' own companions right in every skin. Selene
adds two signatures in its skin file: her bubbles' hairline runs from her color
to moonlight on the side facing the moon (like the panels), and her portrait
wears a crescent ring lit on that side.

Panels use the glass tokens (binder, Lunaris, cards: `glass-panel`; writing
view, outline, timeline, the entry panel and floating cards: `glass-page`,
near opaque so text stays readable over the field, or over the canvas). Flat
skins give them their old surface colors, so nothing changes there.

**Skin-specific shapes** live in one CSS file per skin, scoped by
`[data-skin='<id>']` and still using only tokens:
[skins/hexshield.css](../../src/ui/theme/skins/hexshield.css) draws the
chamfered plates, the title-bar rail, glowing controls, LED status dots, thin
scrollbars and scanlines. Two rules learned from Notepad Omega:

- `clip-path` cuts off outer `box-shadow`, so chamfered shapes draw their edge
  as inset shadows and their halo with `filter: drop-shadow`.
- Never put `!important` on an animated property: it beats the animation.

**Contrast** is tested, not eyeballed: `contrast.test.ts` checks body and muted
text (4.5:1) and the accent (3:1) on each skin's glass over its background.

### Background field

[BackgroundLayer](../../src/ui/background/BackgroundLayer.tsx) mounts one
fixed canvas behind the shell (shell `z-index: 1`) when the skin has a
`background`. The **hexfield** is a port of Notepad Omega's HexShield shader
([hexfield.frag.glsl](../../src/ui/background/hexfield/hexfield.frag.glsl),
raw WebGL2 in [renderer.ts](../../src/ui/background/hexfield/renderer.ts)):

- **Colors** come from the `field-*` tokens (`readFieldColors`), so a new
  variant is a new token set, not a copied shader.
- **Legibility**: the field frames the work instead of sitting under it.
  Behind the workspace the ambient lattice fades to `quiet` (20% on Full),
  ramping in over 70px so the workspace's edges stay lit; reactions still show
  there. Cells are larger and fainter than Omega's (r 32 vs 22), and panels are
  smoked glass (78% opaque, 12px blur), so no hex line crosses text.
- **Reacts to** panel positions and focus (calmer inside the focused panel,
  halo around it), the pointer, typing (a cell flickers at the caret), and
  `emitFieldEvent` from features. Lunaris uses that
  ([fieldReactions.ts](../../src/features/lunaris/fieldReactions.ts)): wave
  fronts while thinking, ripples while talking, a hot flash when concerned.
  Her panel's area takes the `field-lunaris` hue.
- **Levels** (preference `effects`): Full, Calm (slower, no random events),
  Still (one frame), Off (no canvas; a CSS glow instead). **Off is the
  default**: Hexshield reads best without the moving field, so it's opt-in.
  The OS "reduce motion" setting (Windows: Animation effects off) turns
  Full/Calm into Still unless the writer sets **animate anyway**
  (`animateAnyway`); Settings says when the system is holding the field
  still. `<html data-effects>` lets CSS follow (scanlines and the rail's
  breathing stop when Off/Still).
- **Cost control**: 30 fps cap (24 on Calm), pauses while the window is
  hidden, render scale drops to 75% then 50% if frames keep running late,
  device pixel ratio 1. No WebGL2 or a shader error → the CSS fallback.
- `background.test.ts` checks the shader and renderer agree on every uniform,
  since a mismatch fails silently on the GPU.

### The sky (moon, time of day)

[sky.ts](../../src/ui/sky/sky.ts) holds the sky: the real moon's phase, its
place and tilt over the writer's location, the light of the time of day, and
how full the sky is with today's writing.

- **The real sky** ([astronomy.ts](../../src/ui/sky/astronomy.ts)) comes from
  [suncalc](https://github.com/mourner/suncalc) 1.9.0 (BSD-2, offline
  formulas, pinned exactly). The screen is a window facing the equator: south
  from the northern hemisphere (east on the left), north from the southern
  (east on the right), spanning about 270° so a moon rising far to the
  north-east still comes up at the left edge. Height: the horizon is 0, 60°
  up and higher is the top.
- **Phase and tilt**: suncalc's phase, and the bright limb's real angle
  (`limb`: its limb angle minus the parallactic angle), so a crescent at dusk
  is lit from below and the southern hemisphere sees the moon mirrored. The
  shader lights the sphere from that direction; the title-bar sigil turns the
  same way (`limbRotation`).
- **Location** ([location.ts](../../src/ui/sky/location.ts), preference
  `skyLocation`): by default the system time zone's principal city, from a
  bundled table of every IANA zone's coordinates
  ([places.ts](../../src/ui/sky/places.ts), generated from the tz database's
  `zone.tab` and `backward`, public domain), which places sunrise and moonrise
  to within about half an hour. **Settings → Sky** picks one of those cities or takes typed coordinates, and shows the
  day's sunrise, sunset, moonrise and moonset in that place's local time.
  Nothing is looked up or sent: no location services, no network.
- **Light** (`lightFor`): twilight while the sun is between 8° above and 16°
  below the horizon (strongest from 2° to -6°), glowing along the bottom edge
  and brightest on the sun's side (`sunX`: east at dawn, west at dusk); daytime
  as the sun climbs its first 10°; night is true black.
- `moonVisibility` fades the moon at the horizon; while it's down the moonlit
  edges keep a quarter of their light (starlight) and Lunaris's halo still
  shows.
- **Stars from writing**: your daily goal (or 1,000 words without one) fills
  the sky ([skyFromWriting.ts](../../src/features/stats/skyFromWriting.ts),
  which also writes the tooltip; the clock owns the phase).

`startSkyClock` updates the sky once a minute and whenever the location
changes; renderers glide between ticks but jump on bigger changes (a new
place, phase or previewed time), so the moon never flies across the screen.
`startMoonlight` runs the clock and mirrors the sky into CSS variables
(`--moon-x/y`, `--moon-up`, `--moonlight`, `--twilight`, `--daylight`). The
moon's screen position (`moonPlacement` in
[placement.ts](../../src/ui/sky/placement.ts)) is shared by the shader and the
moonlit edges. With effects Off there is no moon (a glow without its moon read
as a smudge), only the twilight and daylight tints. The title bar's sigil is a
live `MoonPhase` in every skin, with the meaning in its tooltip.

**Moonfield** ([moonfield.frag.glsl](../../src/ui/background/moonfield/moonfield.frag.glsl)),
Selene's background when effects are on: three depths of slowly drifting,
sharp stars (a light hush behind the workspace), plus a fourth layer that
fills in with today's writing; the moon on its arc across the workspace, lit
as a sphere at the sky's phase, with its real face (below); a new star
born at the caret as you type; stars brightening near the pointer; rare
meteors (Full only). Lunaris: her halo rises around the moon in her lavender
while she thinks, and her replies glint across it.

**The moon's face** is the real near side, from NASA's CGI Moon Kit
([public domain](https://svs.gsfc.nasa.gov/4720/)).
[moon-face.py](../../scripts/moon-face.py) bakes the color and height maps
into one gray picture, `src/assets/sky/moon-face.webp`: three squares holding
the ground's brightness and its slope to the east and north, seen straight on.
There are no shadows in it, so it serves every phase: the shader tilts the
sphere's surface by the slopes and lights it from the sun's direction, and
craters stand out along the shadow line and flatten toward full moon.

- The light is part Lommel-Seeliger (moon dust), so a full moon is evenly
  bright to its edge instead of shaded like a ball. `RELIEF` draws the slopes
  steeper than they are. Mountains shade but don't cast long shadows.
- Earthshine on the dark side is strongest beside a thin crescent and nearly
  gone by half moon.
- The face leans as it crosses the sky (`north` in astronomy.ts: the moon's
  axis minus the parallactic angle) and hangs upside down in the south.
- It keeps the skin's `field-bright` and `field-dim` colors. Until the picture
  loads, or if it can't, the shader draws a made-up face of noise.
- `FACE_DISC`, `FACE_SLOPE` and `FACE_SIZE` in the shader must match the
  script (a test checks).

**Depth (parallax)**: the canvas reports its viewport
([canvasView.ts](../../src/ui/sky/canvasView.ts), apart from the sky store so
pans don't wake its other readers). Each star layer follows the pan by its
depth (2%, 3%, 4%, 8%) and scales a little with zoom about the screen's
middle; the pointer tilts the layers a few pixels; the moon follows 1% (at
most 24px). Values ease, so distant stars drift on after the canvas stops.
Off in Still, so a reduced-motion sky never shifts.

**No bands in the dark**: the sky's glows (daylight, dusk, the moon's halo) are
so faint that a screen has only a handful of shades for them, and each one
showed as a wide flat band. The shader's last step adds a still grain finer
than one shade (`fineNoise`), so neighboring pixels mix the two nearest shades;
with effects Off the browser does the same for CSS gradients. A
`backdrop-filter: blur()` rounds the result back to whole shades and the bands
return, so Selene's side panels are clear smoked glass, and the shader puts out
the stars and meteors behind them, which is what the blur was for. Judge this
from lossless captures: JPEG makes blocks and bands of its own.

**The moon veil**: frosted glass (the canvas toolbars) blurs the
moon into a bright smear under text, and its glow reaches the side panels. Selene's
`--moon-veil` is a radial darkening fixed to the screen at the moon
(`--moon-x`, `--moon-y`, `--moon-r` from moonlight.ts, faded by `--moon-up`),
layered first in those surfaces' backgrounds with `background-attachment:
fixed`; the glass stays light everywhere else. Surfaces that carry reading
text (cards, the outline, the timeline, the entry panel, floating cards) use
the near-opaque `glass-page` instead.

Renderers share
[field.ts](../../src/ui/background/field.ts) (`FieldRenderer`, `createProgram`);
BackgroundLayer picks one by the skin's `background.kind`.

### Fields on the shared loop

Hexfield and Moonfield each run their own frame loop. Newer fields use one
shared loop, [shaderField.ts](../../src/ui/background/shaderField.ts)
(`createShaderField`), so a field is just a shader and its looks
([fields/fields.ts](../../src/ui/background/fields/fields.ts)):

- **One set of uniforms** for every field (`SHADER_FIELD_UNIFORMS`): size,
  time, strength, the quiet zone, render scale, panels and focus, pointer,
  the five field colors and Lunaris's tint, and the events: typing flares
  (5), rings (4: Lunaris's ripples and heat, and the field's own), pulses
  (3: wave fronts). Positions are DOM px × render scale, y down.
- **A shared prelude**, [fields/common.glsl](../../src/ui/background/fields/common.glsl),
  declares them and gives helpers: `fieldPos`, `panelDist`, `quietMask`
  (full in the gutters, `quiet` deep in the workspace), `lunarisNear`, noise
  and `fbm`, `ringEdge`, `pulseFront`, `flareGlow`, `out4` for
  premultiplied output, and `over` to paint one layer over another. Each field's file is only its `main`.
- **Looks** per level (`FieldLooks`: strength, quiet, time scale, events,
  fps); `STANDARD_LOOKS` is Full 30 fps, Calm slower and eventless at 24,
  Still one frame. The loop keeps the same rules as the others: fps cap,
  render scale drops when frames run late, start/stop, Still never starts.
- **Uniforms of its own** (`extras`): names the shader declares beyond the
  shared ones, and a `set` called before every draw with a `FieldFrame`
  (time step, size and scale, the panels in CSS px, the sky, the field
  colors, and seconds since the newest pulse). `FIELD_EXTRA_UNIFORMS` lists
  each field's, and the uniform test includes them.

The fields:

- **Tracefield** (Hardlight): circuit traces on a 24px grid, pads at their
  ends, a faint dot at every crossing; now and then a packet of light runs a
  trace. Full strength only in the gutters between panels (and calm when
  there are no panels, as on the welcome screen). Typing lights traces near
  the caret; rings are square HUD fronts; Lunaris's heat turns one amber.
- **Inkfield** (Ink & Void): domain-warped noise as ink clouds drifting very
  slowly, with a thin-film sheen along their edges. Typing drops ink at the
  caret that blooms and thins; rings push the ink outward; pulses sweep the
  sheen across it. Calm slows the ink further rather than dimming it.
- **Sunfield** (Solaris): the real sun (`sun` in the sky store: suncalc's
  position as an arc across the window, like the moon's) placed by the
  moon's rules (`moonPlacement`) on its own arc over the workspace. A ball
  turning on a tilted axis, once round in about 15 minutes, drawn all in code
  (unlike the Moon's face, the Sun's never stays the same). Its surface boils
  (granulation) and deepens to orange at the rim. Groups of sunspots form in
  the two bands where real ones do, drift across and fade over five minutes or
  so, with bright patches round them. Small arcs of fire (prominences) rise and
  fall at the edge, inside a soft corona with streamers. A warm haze by day; a
  rose band along the bottom at dawn and dusk. Below the horizon it fades out.
  **Eclipse**: while Lunaris thinks (her pulses come every 1.8 s), the moon
  slides in from the upper left, slowing as it settles, and holds
  (`ECLIPSE_HOLD`). The sky round the sun dims a little so the corona can open
  out, the arcs turn rose, and her color catches the moon's rim. Just before
  the sun is covered, and again as it comes back, light bursts from its edge
  (the diamond ring). At first the moon shows only where it covers the sun, as
  against a real daylight sky, and whole once the light has dimmed; a deep
  warm brown, not black.
  Typing sends up a small spark of sunlight; rings pass as heat shimmer. No
  random events of its own.
- **Orrery** (Astrolabe): nine engraved rings around the workspace's center,
  each with a tick scale turning at its own pace and direction, planets with
  fading trails on every other ring, and faint rete lines. Typing strikes a
  four-pointed glint; rings and pulses brighten the brass as they pass.
- **Rainfield** (Neon Rain): out-of-focus signs on two jittered grids (the
  far one drifting), fewer toward the top, breathing slowly; with events on,
  one now and then buzzes off and on. A purple smog thickens toward the
  bottom, where a wet street mirrors the lowest signs, stretched and
  wavering. Rain falls in slanted streaks at two depths, catching the color
  of the signs near it and the pointer's light. Typing lands a raindrop that
  ripples out; rings light like a sign switching on (amber when strong);
  Lunaris's thinking sweeps her red through the rain. Its own uniform:
  `u_colSign`, the third sign color, from `field-twilight`.

Each has a still CSS fallback for Off (background.css): the traces' dot grid,
two clouds of ink, evenly spaced rings, a few still signs over the smog, and a glow where the sun is
(moonlight.ts also keeps `--sun-x`, `--sun-y`, `--sun-r` and `--sun-up`
current, and `--sun-angle` on each panel).

`fields.test.ts` checks each full shader declares exactly the loop's
uniforms, that braces and parentheses balance, and that no variable is named
after a GLSL reserved word (`active` once compiled in tests and failed on the
GPU); it also runs the loop against a stand-in WebGL context (Still draws
once and never starts, events land in canvas pixels, typing reuses the
oldest slot). Shaders still need a look on a real GPU: the browser preview's
console shows compile errors.

### Preferences and fonts

[prefsStore.ts](../../src/ui/prefs/prefsStore.ts) holds appearance choices
per machine (localStorage `inkwell:prefs`): skin, effects level, Lunaris
reactions, animate anyway, font overrides, the writer's own skins, sky
location and shortcut changes. A skin chosen before preferences existed (`inkwell:theme`) is
carried over. `prefsToSave` is typed as a whole `Prefs`, so a new field can't
be left out of what's saved.

**Icons**: `Icon` ([icons/Icon.tsx](../../src/ui/icons/Icon.tsx)) draws
Inkwell's own line icons (rail, toolbars) in the text color, so every skin
themes them.

**Lunaris's look** is her character's, not the skin's: a Miqo'te with long
brown hair, cat ears, red eyes, tan skin and clan marks. `LunarisHead` is
her face from the title art, used by her avatar and
by `LunarisPeek`, her head peeking in at the right edge while her panel is
hidden (see the companions section of lunaris-and-ai.md). Her red is `--lunaris-eye` in `features/lunaris/lunaris.css` and
doesn't change with the skin. Every skin's `field-lunaris` is her red (tuned per skin, to be refined).

**Settings** (File menu, Ctrl+,) edits them: Appearance (each skin as a small
picture of the app drawn with its own tokens and fonts, the writer's own
skins too, background effects, fonts), Sky (location), Writing (spellcheck) and Shortcuts. Toggles are the
themed `Switch`, choices a `.segmented` row: no native checkboxes or radios.

[fonts.ts](../../src/ui/fonts/fonts.ts) lists the fonts on offer: system sans
and book serif, plus bundled @fontsource fonts (all SIL OFL, offline): Inter,
Marcellus, Chakra Petch, Rajdhani, Orbitron, Literata, EB Garamond, JetBrains Mono,
and two made to be easy to read (`readable`): Atkinson Hyperlegible
(the Braille Institute's, for low vision) and OpenDyslexic (for readers with
dyslexia). Each role
writes a CSS variable (`--font-ui`, `--font-display`, `--font-serif` for the
manuscript); a font's files load only when something uses it.

### Interface size and small text

Settings → Appearance opens with **Interface size**
([InterfaceSize.tsx](../../src/ui/comfort/InterfaceSize.tsx)), which the first
run shows too. No interface text is set below 11px at the normal size
(`0.79rem`), in any skin: `smallText.test.ts` reads every stylesheet and names
the ones that are. Size text in `rem`, or it won't follow the setting.

### Reading comfort

Settings → Appearance → **Reading comfort**
([ComfortPanel.tsx](../../src/ui/comfort/ComfortPanel.tsx), preference
`comfort`, rules in [comfort.ts](../../src/ui/comfort/comfort.ts)), each a
short list of steps rather than a slider:

| Setting | Steps | Normal | Sets |
|---|---|---|---|
| Interface size (its own group) | 90% to 140% | 100% | `<html>`'s font size (14px at 100%), so everything sized in `rem` grows |
| Page text size | 90% to 175% | 100% | `--page-scale`, on top of the interface size |
| Line spacing | Close, Normal, Relaxed, Loose | 1.75 | `--page-line-height` |
| Letter spacing | Normal to Widest (0 to 0.1em) | 0 | `--page-letter-spacing`, and `--page-word-spacing` at three times it |
| Page width | Narrow (600px) to Widest (1000px) | 720px | `--page-width` |

The writing view, reading mode, split view, the notes under a chapter and the
comment margin's layout read these variables, so they follow at once. A
sample paragraph in the panel is set the same way; **Back to normal** resets
them (not the interface size). Saved values that aren't one of the steps fall back to normal
(`readComfort`); tested in `comfort.test.ts`.

### Skin editor

Writers make their own skins without code: Settings → Appearance → **Make
your own from <skin>…** (or File → **Skin editor…**) opens
[SkinEditor.tsx](../../src/features/skinEditor/SkinEditor.tsx), a panel over
the left of the window. It isn't a modal: the whole app shows each change as
it's made, through `useThemeStore.preview(theme)`, which applies a skin
without choosing it (`previewing` is true meanwhile; `preview(null)` goes back
to the chosen skin).

- **What's a custom skin**: a `CustomSkin` in
  [customSkins.ts](../../src/ui/theme/customSkins.ts): a built-in `base` plus
  the tokens and font roles changed from it. `resolveSkin` makes it a full
  `ThemeDefinition` with `extends: base`, and `applyTheme` sets
  `data-skin` to the base, so the base's skin CSS (Selene's crescents,
  Hexshield's chamfers), background and canvas pattern come along. Saved in
  preferences (`customSkins`); `findSkin(id, customSkins)` looks up any skin.
- **What can be changed** ([fields.ts](../../src/features/skinEditor/fields.ts)):
  colors in groups (surfaces and glass, text and accent, states and marks,
  codex kinds, light and the background field), the font for each role,
  the companion bubbles (their glass, how much of the companion's color tints
  it and its edge, your bubble, roundness, the corner by the speaker, sheen,
  the portrait's shape, their glow; with sample bubbles drawn in the active
  companion's color), and shapes (corners, glass blur). Shadows and gradients
  stay the base skin's. Sizes and amounts are short lists of steps; each row
  has a button back to the base's value, and changed rows are marked.
- **Colors** use `ColorField` ([ColorField.tsx](../../src/ui/color/ColorField.tsx)):
  a swatch and the value as text, and a themed picker that opens in place
  (saturation and brightness square, hue, opacity; arrow keys move 1%, with
  Shift 10%). Never `<input type="color">`, which opens a system window.
  Color math is in [lib/color/color.ts](../../src/lib/color/color.ts).
- **Readability**: under the fields, `readability(tokens)`
  ([readability.ts](../../src/ui/theme/readability.ts)) checks text, muted
  text, the accent and text on accent buttons against the panels and the page
  (glass painted over the background), to WCAG AA, and names what's hard to
  read. Every built-in skin passes (tested).
- **Saving**: **Save as my skin** adds it and chooses it; after that, Save
  updates it in place. Closing with unsaved changes asks first; choosing
  another skin closes the editor (asking too). Settings → Appearance lists
  the writer's skins after the built-in ones, with **Edit**, **Duplicate**,
  **Export…** (a `.inkwell-skin.json` file to share) and **Delete…** (asks;
  it can't be undone, so the base skin is chosen if it was in use), and
  **Import a skin…**.
- **Safety**: saved and imported skins keep only known tokens, fonts that
  exist and a built-in base; a value is applied only if `safeTokenValue`
  allows it (short, one line, no `url()`, `image()`, `@import`, `;` or
  braces), so a shared skin can't fetch anything or break out of its
  property. An imported skin always gets a new id.

**Add a skin**: add an entry to `THEMES` (TypeScript fails until every token
and font role has a value). For shapes beyond tokens, add
`skins/<id>.css` scoped by `[data-skin='<id>']` and import it in `main.tsx`.
For an animated background, set `background`. It appears in Settings
automatically, with a preview; run the tests for contrast.

**Add a token**: add the name to `TokenName`, give every skin a value, add
the default skin's value to `:root` in `theme.css`, and use `var(--your-token)`.

**Never** write a raw color, shadow or font in component CSS. If a component
needs a new color, it needs a new token.

## Recipes

- **A new skin**: add a `ThemeDefinition` to `THEMES` (the type lists every
  token it needs), a CSS file under `ui/theme/skins/` scoped to
  `[data-skin='<id>']` and imported in `main.tsx`, and a preview flourish
  for its background in SettingsDialog's skin card. Run `contrast.test.ts`:
  it holds text, accent and Lunaris's red to their ratios on the new glass.
- **A new background field**: write its `main` in `ui/background/fields/`
  (the prelude gives the uniforms and helpers), add it to `FIELD_SHADERS`
  and a `create…` in fields.ts, add the kind to `SkinBackground` and
  BackgroundLayer's `RENDERERS`, and give it a still fallback in
  background.css. `fields.test.ts` picks it up from `FIELD_SHADERS`.

- **Empty view**: `<EmptyState title="No chapters yet" action={{ label: 'Add the first chapter', onClick }}>One line on what will be here.</EmptyState>`
  ([EmptyState.tsx](../../src/ui/empty/EmptyState.tsx)). A title, a line, at
  most one action; `compact` for small spaces (the binder, the stats chart).
  Over the sky, put it on a card (see `.canvas-empty`). Skins may show its mark:
  Selene shows tonight's moon.

- **Tooltip on an icon button**: `<button aria-label="Close" data-tip="Close">×</button>`.
  Keep `aria-label` for screen readers; `data-tip` is visual only.
- **Destructive action**: confirm with `askConfirm({ …, danger: true })` and
  mark the menu item `danger: true`.
- **Dropdown inside a dialog**: `Select` works anywhere; its popup is a
  regular menu sized to the button (`matchWidth`).
