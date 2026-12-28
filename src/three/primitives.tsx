import * as THREE from 'three'
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { setStore, useStore } from '../store/useStore'
import { getObject } from '../data/objectsLookup'
import { dragState, simClock } from '../lib/state'
import { COLOR, type Tone } from '../config/colors'

type Vec3 = [number, number, number]

/** Greys are for machines and lines. The three colours have fixed meanings, see config/colors.ts. */
export const C = {
  white: 0xffffff,
  light: 0xc9d1dc,
  mid: 0x929cab,
  grey: 0x646e7d,
  dark: 0x3a4350,
  data: new THREE.Color(COLOR.data).getHex(),
  model: new THREE.Color(COLOR.model).getHex(),
  bad: new THREE.Color(COLOR.bad).getHex(),
} as const

/** Sets `c` to a darker or lighter shade of a colour. */
export const tint = (c: THREE.Color, hex: number, k: number) => c.setHex(hex).multiplyScalar(k)

/** deterministic pseudo-random in [0,1) */
export const rnd = (i: number, k = 1) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453
  return x - Math.floor(x)
}
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
export const ease = (x: number) => {
  const k = clamp01(x)
  return k * k * (3 - 2 * k)
}

export function curveFrom(points: Vec3[]) {
  return new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)))
}

const HoverCtx = createContext(false)
const FONT = '"Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif'

// ---------------------------------------------------------------------------
// Text that always faces the viewer and keeps the same size on screen
// ---------------------------------------------------------------------------
const LABEL_SS = 3

/** Every label on screen: its size in CSS pixels, and which one stays when two overlap (lowest rank). */
const labels = new Map<THREE.Sprite, { w: number; h: number; rank: number }>()
const at = new THREE.Vector3()

/** Small screens only: hides labels that would cover a more important one. They return when you zoom in. */
export function LabelSpacing() {
  const isMobile = useStore((s) => s.isMobile)
  const wait = useRef(0)
  useEffect(() => {
    if (!isMobile) labels.forEach((_, sprite) => (sprite.visible = true))
  }, [isMobile])
  useFrame(({ camera, size }, dt) => {
    wait.current -= dt
    if (!isMobile || wait.current > 0) return
    wait.current = 0.15
    const k = labelScale(size.width) / 2
    const kept: { x: number; y: number; w: number; h: number }[] = []
    for (const [sprite, l] of [...labels].sort((a, b) => a[1].rank - b[1].rank)) {
      sprite.getWorldPosition(at).project(camera)
      // the picture has a small empty border, which may overlap
      const box = { x: (at.x * size.width) / 2, y: (at.y * size.height) / 2, w: l.w * k - 5, h: l.h * k - 4 }
      sprite.visible = !kept.some((b) => Math.abs(b.x - box.x) < b.w + box.w && Math.abs(b.y - box.y) < b.h + box.h)
      if (sprite.visible) kept.push(box)
    }
  })
  return null
}
const labelScale = (width: number) => (width < 700 ? 0.78 : 1)
interface LabelProps {
  position: Vec3
  children: string | number
  /** text size in CSS pixels */
  size?: number
  strong?: boolean
  dim?: boolean
  tone?: Tone
}
export function Label({ position, children, size = 13, strong, dim, tone }: LabelProps) {
  const text = String(children)
  const ref = useRef<THREE.Sprite>(null)
  const { tex, w, h } = useMemo(() => {
    const px = size * LABEL_SS
    const cv = document.createElement('canvas')
    const ctx = cv.getContext('2d')!
    const font = `${strong ? 600 : 400} ${px}px ${FONT}`
    ctx.font = font
    cv.width = Math.ceil(ctx.measureText(text).width + px)
    cv.height = Math.ceil(px * 1.7)
    ctx.font = font
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    // a black outline keeps the text readable on top of bright shapes
    ctx.strokeStyle = 'rgba(0,0,0,0.9)'
    ctx.lineWidth = px * 0.32
    ctx.strokeText(text, px / 2, cv.height / 2)
    ctx.fillStyle = tone ? COLOR[tone] : dim ? '#b0b0b0' : strong ? '#ffffff' : '#d6d6d6'
    ctx.fillText(text, px / 2, cv.height / 2)
    const tex = new THREE.CanvasTexture(cv)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 4
    return { tex, w: cv.width / LABEL_SS, h: cv.height / LABEL_SS }
  }, [text, size, strong, dim, tone])
  useEffect(() => () => tex.dispose(), [tex])
  useEffect(() => {
    const sprite = ref.current!
    labels.set(sprite, { w, h, rank: strong ? 0 : dim ? 2 : 1 })
    return () => void labels.delete(sprite)
  }, [w, h, strong, dim])
  useFrame(({ camera, size: vp }) => {
    const tan = Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2))
    const k = ((2 * tan) / vp.height) * labelScale(vp.width)
    ref.current?.scale.set(w * k, h * k, 1)
  })
  return (
    <sprite ref={ref} position={position} renderOrder={20} raycast={() => null}>
      <spriteMaterial map={tex} transparent depthTest={false} depthWrite={false} sizeAttenuation={false} fog={false} />
    </sprite>
  )
}

// ---------------------------------------------------------------------------
// Clickable group: shows its description in the notes panel
// ---------------------------------------------------------------------------
export function Clickable({ id, children, position }: { id: string; children: ReactNode; position?: Vec3 }) {
  const [hovered, setHovered] = useState(false)
  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    if (dragState.active || e.pointerType !== 'mouse') return
    setHovered(true)
    setStore({ hoveredId: id })
  }
  const out = () => {
    setHovered(false)
    if (useStore.getState().hoveredId === id) setStore({ hoveredId: null })
  }
  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (!dragState.moved) setStore({ selected: getObject(id), tour: false })
  }
  return (
    <group position={position} onPointerOver={over} onPointerOut={out} onClick={click}>
      <HoverCtx.Provider value={hovered}>{children}</HoverCtx.Provider>
    </group>
  )
}

// ---------------------------------------------------------------------------
// Solid shapes
// ---------------------------------------------------------------------------
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1)
const scaled = (hex: number, k: number) => new THREE.Color(hex).multiplyScalar(k)

/** Solid matte box with a thin outline. */
export function Block({ size = [1, 1, 1], color = C.mid, position, rotation, dim = false }: { size?: Vec3; color?: number; position?: Vec3; rotation?: Vec3; dim?: boolean }) {
  const hovered = useContext(HoverCtx)
  const [w, h, d] = size
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), [w, h, d])
  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <boxGeometry args={size} />
        <meshLambertMaterial color={dim ? '#12161c' : scaled(color, hovered ? 0.5 : 0.28)} />
      </mesh>
      <lineSegments geometry={edges}>
        <lineBasicMaterial color={dim ? '#363c46' : hovered ? '#ffffff' : color} />
      </lineSegments>
    </group>
  )
}

/** Solid matte ball. */
export function Ball({ position, r = 1, color = C.mid }: { position?: Vec3; r?: number; color?: number }) {
  const hovered = useContext(HoverCtx)
  return (
    <mesh position={position}>
      <sphereGeometry args={[r, 40, 28]} />
      <meshLambertMaterial color={scaled(color, hovered ? 0.95 : 0.6)} />
    </mesh>
  )
}

function ThickEdges({ size, width, material }: { size: Vec3; width: number; material: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const [w, h, d] = size
  useEffect(() => {
    const m = ref.current
    if (!m) return
    const o = new THREE.Object3D()
    let i = 0
    const put = (x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
      o.position.set(x, y, z)
      o.scale.set(sx, sy, sz)
      o.updateMatrix()
      m.setMatrixAt(i++, o.matrix)
    }
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        put(0, (a * h) / 2, (b * d) / 2, w + width, width, width)
        put((a * w) / 2, 0, (b * d) / 2, width, h + width, width)
        put((a * w) / 2, (b * h) / 2, 0, width, width, d + width)
      }
    m.instanceMatrix.needsUpdate = true
  }, [w, h, d, width])
  return <instancedMesh ref={ref} args={[UNIT_BOX, material, 12]} frustumCulled={false} />
}

/** See-through container: an outline with a faint fill. */
export function Frame({ size = [1, 1, 1], color = C.mid, fill = 0.05, thick = 0, dim = false, position }: { size?: Vec3; color?: number; fill?: number; thick?: number; dim?: boolean; position?: Vec3 }) {
  const hovered = useContext(HoverCtx)
  const [w, h, d] = size
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), [w, h, d])
  const line = useMemo(() => new THREE.LineBasicMaterial(), [])
  const bar = useMemo(() => new THREE.MeshBasicMaterial(), [])
  const shown = dim ? 0x333333 : hovered ? 0xffffff : color
  line.color.setHex(shown)
  bar.color.setHex(shown)
  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={size} />
        <meshBasicMaterial color="#ffffff" transparent opacity={dim ? 0.01 : fill * (hovered ? 1.8 : 1)} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      {thick > 0 ? <ThickEdges size={size} width={thick} material={bar} /> : <lineSegments geometry={edges} material={line} />}
    </group>
  )
}

/** See-through cylinder with a rim at both ends. */
export function Tank({ radius = 1, height = 1, position }: { radius?: number; height?: number; position?: Vec3 }) {
  const hovered = useContext(HoverCtx)
  return (
    <group position={position}>
      <mesh>
        <cylinderGeometry args={[radius, radius, height, 40, 1, true]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={hovered ? 0.12 : 0.06} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      {[-1, 1].map((k) => (
        <mesh key={k} rotation-x={Math.PI / 2} position-y={(k * height) / 2}>
          <torusGeometry args={[radius, 0.035, 6, 48]} />
          <meshBasicMaterial color={hovered ? '#ffffff' : '#929cab'} />
        </mesh>
      ))}
    </group>
  )
}

/** Solid column growing upward from its base. */
export function Column({ position, width = 0.8, height = 1, color = C.mid }: { position?: Vec3; width?: number; height?: number; color?: number }) {
  return (
    <mesh position={position}>
      <primitive object={useMemo(() => new THREE.BoxGeometry(width, height, width).translate(0, height / 2, 0), [width, height])} attach="geometry" />
      <meshLambertMaterial color={scaled(color, 0.62)} />
    </mesh>
  )
}

// ---------------------------------------------------------------------------
// Lines and moving dots
// ---------------------------------------------------------------------------
type Curve = THREE.Curve<THREE.Vector3>

/** Small balls travelling along a curve. */
export function Flow({ curve, count = 14, speed = 0.12, size = 0.14, color = C.data, spread = 0.12, offset = 0 }: { curve: Curve; count?: number; speed?: number; size?: number; color?: number; spread?: number; offset?: number }) {
  const p = useMemo(() => new THREE.Vector3(), [])
  return (
    <Swarm
      shape="sphere"
      count={count}
      update={(i, o, c, t) => {
        const u = ((i + rnd(i, 7) * 0.5) / count + t * speed + offset) % 1
        curve.getPoint(u, p)
        const fade = Math.min(1, Math.sin(u * Math.PI) * 2.2)
        o.position.set(p.x + (rnd(i, 1) * 2 - 1) * spread, p.y + (rnd(i, 2) * 2 - 1) * spread, p.z + (rnd(i, 3) * 2 - 1) * spread)
        o.scale.setScalar(size * 2 * (0.8 + rnd(i, 4) * 0.4) * (0.25 + 0.75 * fade))
        c.setHex(color)
      }}
    />
  )
}

/** Thin line along a curve. */
export function Tube({ curve, radius = 0.025, color = C.dark, segments = 48 }: { curve: Curve; radius?: number; color?: number; segments?: number }) {
  const geo = useMemo(() => new THREE.TubeGeometry(curve, segments, radius, 6, false), [curve, radius, segments])
  useEffect(() => () => geo.dispose(), [geo])
  return (
    <mesh geometry={geo}>
      <meshBasicMaterial color={color} />
    </mesh>
  )
}

/** Straight lines sharing one draw call. */
export function Beams({ pairs, color = C.grey, width = 0.03 }: { pairs: Array<[THREE.Vector3, THREE.Vector3]>; color?: number; width?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useEffect(() => {
    const m = ref.current
    if (!m) return
    const o = new THREE.Object3D()
    const up = new THREE.Vector3(0, 1, 0)
    pairs.forEach(([a, b], i) => {
      const dir = b.clone().sub(a)
      o.position.copy(a).add(b).multiplyScalar(0.5)
      o.scale.set(width, dir.length(), width)
      o.quaternion.setFromUnitVectors(up, dir.normalize())
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  }, [pairs, width])
  return (
    <instancedMesh key={pairs.length} ref={ref} args={[UNIT_BOX, undefined, pairs.length]} frustumCulled={false}>
      <meshBasicMaterial color={color} />
    </instancedMesh>
  )
}

/** One straight line. */
export function Beam({ from, to, color, width }: { from: Vec3; to: Vec3; color?: number; width?: number }) {
  const key = [...from, ...to].join()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const pairs = useMemo(() => [[new THREE.Vector3(...from), new THREE.Vector3(...to)]] as Array<[THREE.Vector3, THREE.Vector3]>, [key])
  return <Beams pairs={pairs} color={color} width={width} />
}

/** Turns its children while the simulation is playing. */
export function Rotator({ speed = 0.2, axis = 'y', children }: { speed?: number; axis?: 'x' | 'y' | 'z'; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => {
    if (ref.current) ref.current.rotation[axis] = simClock.t * speed
  })
  return <group ref={ref}>{children}</group>
}

// ---------------------------------------------------------------------------
// Swarm: many copies of one shape, placed by a callback
// ---------------------------------------------------------------------------
const SWARM_GEO = {
  box: UNIT_BOX,
  sphere: new THREE.IcosahedronGeometry(0.5, 2),
  card: new THREE.BoxGeometry(1, 0.7, 0.06),
}
type SwarmUpdate = (i: number, o: THREE.Object3D, c: THREE.Color, t: number) => void

/** `update` runs for every copy on every frame: set the transform on `o` and the shade on `c`. */
export function Swarm({ count, update, shape = 'box' }: { count: number; update: SwarmUpdate; shape?: keyof typeof SWARM_GEO }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const o = useMemo(() => new THREE.Object3D(), [])
  const c = useMemo(() => new THREE.Color(), [])
  useFrame(() => {
    const m = ref.current
    if (!m) return
    for (let i = 0; i < count; i++) {
      o.position.set(0, 0, 0)
      o.rotation.set(0, 0, 0)
      o.scale.set(1, 1, 1)
      c.setHex(C.white)
      update(i, o, c, simClock.t)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
      m.setColorAt(i, c)
    }
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  })
  return (
    <instancedMesh key={count} ref={ref} args={[SWARM_GEO[shape], undefined, count]} frustumCulled={false}>
      <meshLambertMaterial />
    </instancedMesh>
  )
}

// ---------------------------------------------------------------------------
// Screen: a flat display painted with canvas 2D a few times a second
// ---------------------------------------------------------------------------
const SCREEN_PX = 66 // layout pixels per unit; drawn at twice that for sharp text
export type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void

export function Screen({ size, draw, position, rotation }: { size: [number, number]; draw: Draw; position?: Vec3; rotation?: Vec3 }) {
  const hovered = useContext(HoverCtx)
  const [w, h] = size
  const { cv, tex } = useMemo(() => {
    const cv = document.createElement('canvas')
    cv.width = Math.round(w * SCREEN_PX * 2)
    cv.height = Math.round(h * SCREEN_PX * 2)
    const tex = new THREE.CanvasTexture(cv)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 8
    return { cv, tex }
  }, [w, h])
  useEffect(() => () => tex.dispose(), [tex])
  const last = useRef(-1)
  const drawn = useRef<Draw | null>(null)
  useFrame(({ clock }) => {
    const now = clock.elapsedTime
    if (drawn.current === draw && now - last.current < 1 / 12) return
    last.current = now
    drawn.current = draw
    const ctx = cv.getContext('2d')!
    ctx.setTransform(2, 0, 0, 2, 0, 0)
    ctx.fillStyle = COLOR.screen
    ctx.fillRect(0, 0, cv.width / 2, cv.height / 2)
    draw(ctx, cv.width / 2, cv.height / 2, simClock.t)
    tex.needsUpdate = true
  })
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, h)), [w, h])
  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <planeGeometry args={size} />
        <meshBasicMaterial map={tex} side={THREE.DoubleSide} />
      </mesh>
      <lineSegments geometry={edges}>
        <lineBasicMaterial color={hovered ? '#ffffff' : '#646e7d'} />
      </lineSegments>
    </group>
  )
}

/** Text on a screen. */
export function ink(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, px: number, color = '#d6d6d6', align: CanvasTextAlign = 'left') {
  ctx.font = `${px}px ${FONT}`
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.fillStyle = color
  ctx.fillText(text, x, y)
}
