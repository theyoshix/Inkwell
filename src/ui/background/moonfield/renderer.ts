/**
 * The Moonfield renderer (Selene's sky): stars at three depths that shift a
 * little as the canvas pans and zooms and as the pointer moves (parallax),
 * the moon at tonight's phase on its daily arc, dawn and dusk light, stars
 * born as you type, Lunaris's halo, and rare meteors. Same runtime
 * rules as the hexfield: FPS cap, Still draws one frame, render scale drops
 * when frames run late, start/stop for hidden windows.
 */
import { moonPlacement } from '../../sky/placement'
import { moonVisibility } from '../../sky/sky'
import { createProgram, type FieldRenderer, type PanelRect, type SkyFrame } from '../field'
import { FALLBACK_COLORS, type FieldColors } from '../hexfield/params'
import moonFace from '@/assets/sky/moon-face.webp'
import FRAG_SRC from './moonfield.frag.glsl?raw'

/** How the sky moves at one level. */
interface SkyLook {
  amp: number
  quiet: number
  timeScale: number
  meteors: boolean
  fps: number
  /** Parallax on (off in Still: a still sky never shifts). */
  depth: boolean
}

const LOOKS: Record<'full' | 'calm' | 'static', SkyLook> = {
  full: { amp: 1, quiet: 0.25, timeScale: 1, meteors: true, fps: 30, depth: true },
  calm: { amp: 0.85, quiet: 0.2, timeScale: 0.5, meteors: false, fps: 24, depth: true },
  static: { amp: 0.85, quiet: 0.2, timeScale: 0, meteors: false, fps: 0, depth: false },
}

const UNIFORMS = [
  'u_res', 'u_time', 'u_amp', 'u_quiet', 'u_events', 'u_panels', 'u_colDim', 'u_colBright', 'u_colHeat', 'u_colLunaris', 'u_colTwilight',
  'u_mouse', 'u_moon', 'u_moonUp', 'u_phase', 'u_fill', 'u_halo', 'u_glint', 'u_newStars', 'u_meteor',
  'u_twilight', 'u_day', 'u_sunX', 'u_limb', 'u_north', 'u_face', 'u_faceReady', 'u_view', 'u_zoom', 'u_tilt',
] as const

/** Uniform names the renderer sets; a test checks the shader declares exactly these. */
export const MOONFIELD_UNIFORMS: readonly string[] = UNIFORMS

const NEW_STARS = 6
const NEW_STAR_LIFE = 8
const METEOR_LIFE = 0.9
const between = (a: number, b: number) => a + Math.random() * (b - a)
/** How much of the canvas's pan the moon follows (the stars' depths are in the shader). */
const MOON_DEPTH = 0.01
/** The moon's parallax never takes it further than this, CSS px. */
const MOON_SHIFT_MAX = 24
/** Pointer tilt moves the moon this far at the screen's edge, CSS px. */
const MOON_TILT = 1.5
const clampAbs = (v: number, max: number) => Math.max(-max, Math.min(max, v))

/**
 * Start the sky on a canvas.
 * @returns the controller, or null if WebGL2 isn't available or the shader fails.
 */
export function createMoonfield(canvas: HTMLCanvasElement): FieldRenderer | null {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' })
  if (!gl) return null
  let program: WebGLProgram
  try {
    program = createProgram(gl, FRAG_SRC, 'Moonfield')
  } catch (err) {
    console.error(err)
    return null
  }
  const loc = Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(program, n)])) as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>
  const vao = gl.createVertexArray()

  // The moon's real face (see scripts/moon-face.py). Until it has loaded, or
  // if it can't, the shader draws a made-up one.
  const face = gl.createTexture()
  let faceReady = false
  let disposed = false
  const image = new Image()
  image.onload = () => {
    if (disposed) return
    gl.bindTexture(gl.TEXTURE_2D, face)
    // Raw numbers, not a picture: no color management.
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, image)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    faceReady = true
    if (!running) draw(performance.now())
  }
  image.src = moonFace

  let look = LOOKS.full
  let colors: FieldColors = FALLBACK_COLORS
  let scale = 1
  let phase = 0.25
  let fill = 0
  // Targets, and the eased values drawn (the sky clock ticks once a minute;
  // the canvas view jumps on fitView). `null` until the first value arrives,
  // so the first one is taken as is rather than glided to.
  let sky: Omit<SkyFrame, 'phase' | 'fill' | 'sun'> | null = null
  const arc = { progress: 0.8, altitude: 0.6 }
  const light = { twilight: 0, day: 0, sunX: 0.5 }
  let limb = 1.5 * Math.PI
  let north = 0
  let viewTarget: { x: number; y: number; zoom: number } | null = null
  const view = { x: 0, y: 0, zoom: 1 }
  const tiltTarget = { x: 0, y: 0 }
  const tilt = { x: 0, y: 0 }
  const panelsCss: (PanelRect | null)[] = [null, null, null]
  const panels = new Float32Array(12)
  const mouse = new Float32Array([-1, -1])
  const newStars = Array.from({ length: NEW_STARS }, () => ({ x: 0, y: 0, birth: -1, seed: 0 }))
  const newStarA = new Float32Array(NEW_STARS * 4)
  const meteor = { x: 0, y: 0, birth: -1, angle: 0, next: performance.now() / 1000 + between(15, 40) }
  // Lunaris's halo eases toward its target; glints decay.
  let halo = 0
  let haloTarget = 0
  let haloUntil = 0
  let glint = 0

  let skyTime = Math.random() * 200
  let lastNow = performance.now()
  let raf = 0
  let lastDraw = 0
  let running = false
  let slowFrames = 0
  let onTime = 0

  const resize = () => {
    const w = Math.max(1, Math.round(canvas.clientWidth * scale))
    const h = Math.max(1, Math.round(canvas.clientHeight * scale))
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
  }

  const draw = (now: number) => {
    const sec = now / 1000
    const dt = Math.min(0.25, (now - lastNow) / 1000)
    lastNow = now
    skyTime += dt * look.timeScale
    if (sec > haloUntil) haloTarget = 0
    halo += (haloTarget - halo) * Math.min(1, dt * 2.5)
    glint *= Math.exp(-dt * 2.2)
    ease(running ? dt : Infinity)

    if (look.meteors && meteor.birth < 0 && sec >= meteor.next) {
      Object.assign(meteor, { x: Math.random() * canvas.width * 0.8, y: Math.random() * canvas.height * 0.4, birth: sec, angle: between(0.25, 0.9) })
    }
    if (meteor.birth > 0 && sec - meteor.birth > METEOR_LIFE) {
      meteor.birth = -1
      meteor.next = sec + between(25, 60)
    }

    resize()
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.useProgram(program)
    gl.bindVertexArray(vao)

    panelsCss.forEach((r, i) => panels.set(r ? [r.x * scale, r.y * scale, r.w * scale, r.h * scale] : [0, 0, 0, 0], i * 4))
    const moon = moonPlacement(panelsCss[1], { w: canvas.clientWidth, h: canvas.clientHeight }, arc)
    const depth = look.depth ? 1 : 0
    moon.x += (clampAbs(view.x * MOON_DEPTH, MOON_SHIFT_MAX) + tilt.x * MOON_TILT) * depth
    moon.y += (clampAbs(view.y * MOON_DEPTH, MOON_SHIFT_MAX) + tilt.y * MOON_TILT) * depth
    newStars.forEach((s, i) => newStarA.set([s.x, s.y, s.birth < 0 ? 999 : sec - s.birth, s.seed], i * 4))

    gl.uniform2f(loc.u_res, canvas.width, canvas.height)
    gl.uniform1f(loc.u_time, skyTime)
    gl.uniform1f(loc.u_amp, look.amp)
    gl.uniform1f(loc.u_quiet, look.quiet)
    gl.uniform1f(loc.u_events, look.meteors ? 1 : 0)
    gl.uniform4fv(loc.u_panels, panels)
    gl.uniform3fv(loc.u_colDim, colors.dim)
    gl.uniform3fv(loc.u_colBright, colors.bright)
    gl.uniform3fv(loc.u_colHeat, colors.heat)
    gl.uniform3fv(loc.u_colLunaris, colors.lunaris)
    gl.uniform3fv(loc.u_colTwilight, colors.twilight)
    gl.uniform2fv(loc.u_mouse, mouse)
    gl.uniform3f(loc.u_moon, moon.x * scale, moon.y * scale, moon.r * scale)
    gl.uniform1f(loc.u_moonUp, moonVisibility(arc.altitude))
    gl.uniform1f(loc.u_twilight, light.twilight)
    gl.uniform1f(loc.u_day, light.day)
    gl.uniform1f(loc.u_sunX, light.sunX)
    gl.uniform1f(loc.u_limb, limb)
    gl.uniform1f(loc.u_north, north)
    gl.bindTexture(gl.TEXTURE_2D, face)
    gl.uniform1i(loc.u_face, 0)
    gl.uniform1f(loc.u_faceReady, faceReady ? 1 : 0)
    gl.uniform2f(loc.u_view, view.x * scale * depth, view.y * scale * depth)
    gl.uniform1f(loc.u_zoom, depth ? view.zoom : 1)
    gl.uniform2f(loc.u_tilt, tilt.x * scale * depth, tilt.y * scale * depth)
    gl.uniform1f(loc.u_phase, phase)
    gl.uniform1f(loc.u_fill, fill)
    gl.uniform1f(loc.u_halo, halo)
    gl.uniform1f(loc.u_glint, glint)
    gl.uniform4fv(loc.u_newStars, newStarA)
    gl.uniform4f(loc.u_meteor, meteor.x, meteor.y, meteor.birth < 0 ? 999 : sec - meteor.birth, meteor.angle)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  /** Glide the drawn values toward their targets (dt = Infinity: jump there). */
  const ease = (dt: number) => {
    const k = (rate: number) => 1 - Math.exp(-dt * rate)
    if (sky) {
      // The arc moves a few pixels a minute; easing hides the tick.
      arc.progress += (sky.arc.progress - arc.progress) * k(1.5)
      arc.altitude += (sky.arc.altitude - arc.altitude) * k(1.5)
      light.twilight += (sky.light.twilight - light.twilight) * k(1.5)
      light.day += (sky.light.day - light.day) * k(1.5)
      light.sunX += (sky.light.sunX - light.sunX) * k(1.5)
    }
    if (viewTarget) {
      // Inertia: distant stars drift after the canvas has stopped.
      view.x += (viewTarget.x - view.x) * k(3)
      view.y += (viewTarget.y - view.y) * k(3)
      view.zoom += (viewTarget.zoom - view.zoom) * k(3)
    }
    tilt.x += (tiltTarget.x - tilt.x) * k(2)
    tilt.y += (tiltTarget.y - tilt.y) * k(2)
  }

  const frame = (now: number) => {
    if (!running) return
    raf = requestAnimationFrame(frame)
    const interval = 1000 / look.fps
    const late = now - lastDraw
    if (late < interval - 2) return
    if (lastDraw && late > interval * 2.2) {
      onTime = 0
      if (++slowFrames > 45 && scale > 0.5) {
        scale = Math.max(0.5, scale - 0.25)
        slowFrames = 0
      }
    } else {
      slowFrames = Math.max(0, slowFrames - 1)
      // A slow spell (a busy moment, a dev reload) shouldn't leave the sky
      // blurry for good: after ~20 s of frames on time, try a sharper scale.
      if (++onTime > look.fps * 20 && scale < 1) {
        scale = Math.min(1, scale + 0.25)
        onTime = 0
      }
    }
    lastDraw = now
    draw(now)
  }

  const api: FieldRenderer = {
    get scale() {
      return scale
    },
    setLevel(level) {
      look = LOOKS[level]
      if (look.fps === 0) {
        api.stop()
        draw(performance.now())
      }
    },
    setColors(next) {
      colors = next
      if (!running) draw(performance.now())
    },
    setPanels(rects) {
      for (let i = 0; i < 3; i++) panelsCss[i] = rects[i] ?? null
    },
    setLunarisTint() {
      // The sky shows Lunaris through her halo on the moon instead of a panel tint.
    },
    setPointer(x, y) {
      if (x === null) {
        mouse.set([-1, -1])
        tiltTarget.x = tiltTarget.y = 0
      } else {
        mouse.set([x * scale, y * scale])
        // -1..1 from the middle of the screen.
        tiltTarget.x = Math.max(-1, Math.min(1, (x / Math.max(1, canvas.clientWidth)) * 2 - 1))
        tiltTarget.y = Math.max(-1, Math.min(1, (y / Math.max(1, canvas.clientHeight)) * 2 - 1))
      }
    },
    typingFlare(x, y) {
      // Each burst of typing births a star at the caret (oldest slot recycled).
      const sec = performance.now() / 1000
      const slot = newStars.find((s) => s.birth < 0 || sec - s.birth > NEW_STAR_LIFE) ?? newStars.reduce((a, b) => (a.birth < b.birth ? a : b))
      Object.assign(slot, { x: x * scale + between(-6, 6), y: y * scale + between(-10, 4), birth: sec, seed: Math.random() })
    },
    impact(_x, _y, strength) {
      // Ripples (Lunaris talking, finishing, worrying) become light across the moon.
      glint = Math.min(1, glint + strength)
    },
    syncPulse() {
      // Lunaris thinking: her halo rises and holds while pulses keep coming.
      haloTarget = 1
      haloUntil = performance.now() / 1000 + 2.2
    },
    setSky(next) {
      phase = next.phase
      fill = next.fill
      // The clock's ticks move the moon a few pixels: glide. Anything bigger
      // (a new phase or time picked, waking from sleep) is a new sky: jump,
      // so the moon doesn't fly across the screen or fade in seconds late.
      const jump =
        !sky ||
        Math.abs(next.arc.progress - arc.progress) > 0.05 ||
        Math.abs(next.arc.altitude - arc.altitude) > 0.1 ||
        Math.abs(next.light.twilight - light.twilight) > 0.2 ||
        Math.abs(next.light.day - light.day) > 0.2 ||
        Math.abs(next.light.sunX - light.sunX) > 0.2
      sky = { arc: { ...next.arc }, light: { ...next.light }, limb: next.limb, north: next.north }
      // Both turn a fraction of a degree a minute: no easing needed.
      limb = next.limb
      north = next.north
      if (jump) {
        Object.assign(arc, sky.arc)
        Object.assign(light, sky.light)
      }
      if (!running) draw(performance.now())
    },
    setView(x, y, zoom) {
      const first = !viewTarget
      viewTarget = { x, y, zoom }
      if (first) ease(Infinity)
      // Still: the stars hold their place, so there's nothing to redraw.
    },
    resize() {
      resize()
      if (!running) draw(performance.now())
    },
    redraw() {
      draw(performance.now())
    },
    start() {
      if (running || look.fps === 0) return
      running = true
      lastNow = performance.now()
      lastDraw = 0
      raf = requestAnimationFrame(frame)
    },
    stop() {
      running = false
      cancelAnimationFrame(raf)
    },
    dispose() {
      api.stop()
      disposed = true
      gl.deleteTexture(face)
      gl.deleteProgram(program)
      gl.deleteVertexArray(vao)
    },
  }
  return api
}
