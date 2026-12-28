import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { STAGES } from '../config/stages'
import { dirToWorld, localToWorld, STATION_RADIUS } from '../config/layout'
import { FLIGHT } from '../lib/navigate'
import { dragState, insets } from '../lib/state'
import { getStore, setStore } from '../store/useStore'

const FOV = 38
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2))
const TOP_BAR = 56
const ELEVATION = 0.23 // default height of the view, in radians
const HOVER_YAW = 0.55
const HOVER_PITCH = 0.2

const clamp = THREE.MathUtils.clamp
const lerp = THREE.MathUtils.lerp
const smooth = (t: number) => t * t * (3 - 2 * t)

interface Pose {
  pos: THREE.Vector3
  look: THREE.Vector3
}

/** The whole ring from above, with a slight tilt. */
function mapPose(aspect: number, out: Pose) {
  const dist = ((STATION_RADIUS + 34) / (TAN * Math.min(1, aspect))) * 1.06
  out.look.set(0, 0, 8)
  out.pos.set(0, dist, dist * 0.2)
}

/**
 * The camera stays at one station. Moving the mouse looks around it, dragging turns it all the
 * way round, and the wheel or a pinch zooms. The exhibit is always fitted to the part of the
 * screen that the notes panel leaves free.
 */
export function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const size = useThree((s) => s.size)
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)

  // user input: *target* values (t) and the smoothed ones that are shown
  const orbit = useRef({ yaw: 0, pitch: 0, zoom: 1, tyaw: 0, tpitch: 0, tzoom: 1 })
  const hover = useRef({ x: 0, y: 0, yaw: 0, pitch: 0 })
  const inset = useRef({ left: insets.left, bottom: insets.bottom })
  const cur = useRef<Pose>({ pos: new THREE.Vector3(), look: new THREE.Vector3() })
  const goal = useRef<Pose>({ pos: new THREE.Vector3(), look: new THREE.Vector3() })
  const move = useRef({ t: 1, dur: 1, arc: false, pos: new THREE.Vector3(), look: new THREE.Vector3() })
  const seen = useRef({ stage: -1, beat: -1, cut: -1, view: '', epoch: -1 })

  useEffect(() => {
    const el = gl.domElement
    const down = new Map<number, { x: number; y: number }>()
    const origin = { x: 0, y: 0 }
    let pinch = 0
    const setHover = (e: PointerEvent) => {
      const w = Math.max(1, window.innerWidth - insets.left)
      hover.current.x = clamp(((e.clientX - insets.left) / w) * 2 - 1, -1, 1)
      hover.current.y = clamp((e.clientY / window.innerHeight) * 2 - 1, -1, 1)
    }
    const zoomBy = (k: number) => {
      orbit.current.tzoom = clamp(orbit.current.tzoom * k, 0.35, 1.7)
      if (!getStore().hintDone) setStore({ hintDone: true })
    }
    const gap = () => {
      const [a, b] = [...down.values()]
      return Math.hypot(a.x - b.x, a.y - b.y)
    }
    const onDown = (e: PointerEvent) => {
      down.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (down.size === 1) {
        origin.x = e.clientX
        origin.y = e.clientY
        dragState.active = true
        dragState.moved = false
      } else if (down.size === 2) {
        pinch = gap()
        dragState.moved = true
      }
    }
    const onMove = (e: PointerEvent) => {
      const last = down.get(e.pointerId)
      if (!last) {
        if (e.pointerType === 'mouse' && e.target === el) setHover(e)
        return
      }
      const dx = e.clientX - last.x
      const dy = e.clientY - last.y
      last.x = e.clientX
      last.y = e.clientY
      if (down.size === 2) {
        const now = gap()
        if (now > 0 && pinch > 0) zoomBy(pinch / now)
        pinch = now
        return
      }
      if (Math.hypot(e.clientX - origin.x, e.clientY - origin.y) > 6) dragState.moved = true
      if (!dragState.moved || getStore().view === 'map') return
      const o = orbit.current
      o.tyaw -= dx * 0.007
      o.tpitch = clamp(o.tpitch + dy * 0.005, -0.4, 1.15)
      if (!getStore().hintDone) setStore({ hintDone: true })
    }
    const onUp = (e: PointerEvent) => {
      if (!down.delete(e.pointerId) || down.size) return
      dragState.active = false
      if (e.pointerType === 'mouse' && dragState.moved && !getStore().calm) {
        // the mouse ends somewhere else: keep the picture still when hovering takes over again
        const h = hover.current
        const [x, y] = [h.x, h.y]
        setHover(e)
        orbit.current.tyaw += (x - h.x) * HOVER_YAW
        orbit.current.tpitch -= (y - h.y) * HOVER_PITCH
      }
      // the browser sends the click after pointerup: keep the flag until it has passed
      setTimeout(() => {
        if (!dragState.active) dragState.moved = false
      }, 60)
    }
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      if (getStore().view === 'scene') zoomBy(Math.exp(clamp(e.deltaY, -120, 120) * 0.0012))
    }
    el.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      el.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      el.removeEventListener('wheel', onWheel)
    }
  }, [gl])

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.1)
    const s = getStore()
    const o = orbit.current
    const h = hover.current
    const c = cur.current
    const g = goal.current
    const m = move.current
    const was = seen.current
    const map = s.view === 'map'

    // a new station, step or "reset view" clears the user's own turn and starts a move
    const first = was.stage < 0
    const cut = first || s.cut !== was.cut
    const stationChanged = s.stage !== was.stage
    if (cut || stationChanged || s.beat !== was.beat || s.view !== was.view || s.viewEpoch !== was.epoch) {
      Object.assign(o, { yaw: 0, pitch: 0, zoom: 1, tyaw: 0, tpitch: 0, tzoom: 1 })
      m.pos.copy(c.pos)
      m.look.copy(c.look)
      m.t = cut || s.calm ? 1 : 0
      m.dur = stationChanged ? FLIGHT : 1.1
      m.arc = stationChanged
      Object.assign(was, { stage: s.stage, beat: s.beat, cut: s.cut, view: s.view, epoch: s.viewEpoch })
    }

    const k = 1 - Math.exp(-dt * 9)
    o.yaw += (o.tyaw - o.yaw) * k
    o.pitch += (o.tpitch - o.pitch) * k
    o.zoom += (o.tzoom - o.zoom) * k
    const kh = 1 - Math.exp(-dt * 4)
    const still = s.isMobile || s.calm
    h.yaw += ((still ? 0 : h.x * HOVER_YAW) - h.yaw) * kh
    h.pitch += ((still ? 0 : -h.y * HOVER_PITCH) - h.pitch) * kh
    const ki = cut ? 1 : 1 - Math.exp(-dt * 6)
    inset.current.left += ((map ? 0 : insets.left) - inset.current.left) * ki
    inset.current.bottom += ((map ? 0 : insets.bottom) - inset.current.bottom) * ki
    const { left, bottom } = inset.current

    if (map) mapPose(size.width / size.height, g)
    else {
      const { center, half, focus } = STAGES[s.stage]
      const f = s.beat > 0 ? focus[s.beat - 1] : null
      const freeW = Math.max(160, size.width - left)
      const freeH = Math.max(120, size.height - TOP_BAR - bottom)
      const fit = Math.max(half[0] / freeW, half[1] / freeH) * (size.height / TAN) + 1
      const at = f ? ([0, 1, 2].map((i) => lerp(center[i], f[i], 0.1)) as [number, number, number]) : center
      const yaw = o.yaw + h.yaw + (f ? (f[0] - center[0]) * 0.025 : 0)
      // step back a little when looking from the side, so that the near end stays in the picture
      const dist = fit * o.zoom * (1 + 0.16 * Math.sin(yaw) ** 2)
      const pitch = clamp(ELEVATION + o.pitch + h.pitch, 0.03, 1.45)
      g.look.set(...localToWorld(s.stage, at))
      g.pos.set(...dirToWorld(s.stage, [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)]))
      g.pos.multiplyScalar(dist).add(g.look)
    }

    if (m.t < 1) {
      m.t = Math.min(1, m.t + dt / m.dur)
      const e = smooth(m.t)
      c.look.lerpVectors(m.look, g.look, e)
      c.pos.lerpVectors(m.pos, g.pos, e)
      if (m.arc) {
        // follow the ring instead of cutting across it
        const r = lerp(Math.hypot(m.pos.x, m.pos.z), Math.hypot(g.pos.x, g.pos.z), e) + Math.sin(Math.PI * m.t) * 12
        const now = Math.hypot(c.pos.x, c.pos.z) || 1
        c.pos.x *= r / now
        c.pos.z *= r / now
      }
    } else {
      c.pos.copy(g.pos)
      c.look.copy(g.look)
    }

    camera.position.copy(c.pos)
    camera.lookAt(c.look)
    camera.fov = FOV
    camera.setViewOffset(size.width, size.height, -left / 2, (bottom - (map ? 0 : TOP_BAR)) / 2, size.width, size.height)

    const fog = scene.fog as THREE.Fog | null
    if (fog) {
      const d = c.pos.distanceTo(c.look)
      fog.near = d + 6
      fog.far = d * 2 + 40
    }
  })

  return null
}
