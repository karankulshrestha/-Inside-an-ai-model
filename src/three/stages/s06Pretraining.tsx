import { useCallback } from 'react'
import * as THREE from 'three'
import { useSimStore } from '../../store/useSimStore'
import { COLOR } from '../../config/colors'
import { Ball, Beams, Block, C, Clickable, clamp01, ink, Label, rnd, Screen, Swarm, tint, type Draw } from '../primitives'

const LAYERS = [5, 7, 7, 5]
const NODES: { l: number; p: THREE.Vector3 }[] = []
LAYERS.forEach((n, l) => {
  for (let i = 0; i < n; i++) NODES.push({ l, p: new THREE.Vector3(-10 + l * 3.6, 3.9 + (i - (n - 1) / 2) * 0.95, 0) })
})
const EDGES: [THREE.Vector3, THREE.Vector3][] = []
for (const a of NODES) for (const b of NODES) if (b.l === a.l + 1) EDGES.push([a.p, b.p])

/** V3's published learning-rate schedule, as a function of tokens seen (trillions). */
function v3LearningRate(T: number) {
  if (T < 0.05) return (T / 0.05) * 2.2e-4 // 2K warm-up steps, widened so it is visible
  if (T < 10) return 2.2e-4
  if (T < 14.3) return 2.2e-5 + 0.5 * (2.2e-4 - 2.2e-5) * (1 + Math.cos((Math.PI * (T - 10)) / 4.3))
  return T < 14.633 ? 2.2e-5 : 7.3e-6
}
const lossAt = (u: number) => 1.9 + 8.6 * Math.exp(-u * 16) + 1.3 * Math.exp(-u * 2.6)

const CYCLE = 4 // seconds per training step
export function S06Pretraining() {
  const steps = useSimStore((s) => s.trainSteps)
  const curve = useCallback<Draw>((ctx, w, h, t) => {
    const u = clamp01(((t * 0.02 + 0.12) % 1.15))
    const L = 62
    const R = w - 18
    const mid = h * 0.6
    ink(ctx, 'Error (loss)', L, 22, 19, '#ffffff')
    ink(ctx, 'example', R, 22, 14, '#8a8a8a', 'right')
    ctx.strokeStyle = '#262626'
    ctx.lineWidth = 1
    for (let i = 0; i <= 4; i++) {
      const y = 44 + ((mid - 54) * i) / 4
      ctx.beginPath()
      ctx.moveTo(L, y)
      ctx.lineTo(R, y)
      ctx.stroke()
    }
    const X = (v: number) => L + v * (R - L)
    const Y = (loss: number) => mid - 10 - ((loss - 1.5) / 10.5) * (mid - 54)
    ctx.strokeStyle = COLOR.bad
    ctx.lineWidth = 3
    ctx.beginPath()
    for (let i = 0; i <= 240 * u; i++) {
      const v = i / 240
      const y = Y(lossAt(v) + (rnd(i, 3) - 0.5) * 0.35)
      if (i) ctx.lineTo(X(v), y)
      else ctx.moveTo(X(v), y)
    }
    ctx.stroke()
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(X(u), Y(lossAt(u)), 5, 0, 7)
    ctx.fill()
    ink(ctx, lossAt(u).toFixed(2), Math.min(X(u) + 10, R - 44), Y(lossAt(u)) - 16, 16, '#fff')

    const top = mid + 36
    const bot = h - 28
    ink(ctx, 'Step size (learning rate)', L, mid + 16, 19, '#ffffff')
    ink(ctx, 'from the V3 report', R, mid + 16, 14, '#8a8a8a', 'right')
    const YL = (lr: number) => bot - (lr / 2.3e-4) * (bot - top)
    ctx.beginPath()
    ctx.strokeStyle = COLOR.model
    for (let i = 0; i <= 300; i++) {
      const y = YL(v3LearningRate((i / 300) * 14.8))
      if (i) ctx.lineTo(X(i / 300), y)
      else ctx.moveTo(X(0), y)
    }
    ctx.stroke()
    ink(ctx, '2.2e-4', L - 6, YL(2.2e-4), 12, '#9a9a9a', 'right')
    ink(ctx, '2.2e-5', L - 6, YL(2.2e-5) - 2, 12, '#9a9a9a', 'right')
    for (const T of [0, 10, 14.3]) ink(ctx, `${T}T`, X(T / 14.8), h - 12, 12, '#8a8a8a', T ? 'center' : 'left')
    ctx.strokeStyle = 'rgba(255,255,255,.5)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(X(u), top - 4)
    ctx.lineTo(X(u), bot)
    ctx.stroke()
  }, [])

  return (
    <group>
      <Clickable id="toy-network">
        <Beams pairs={EDGES} color={C.dark} width={0.015} />
        <Swarm
          shape="sphere"
          count={NODES.length}
          update={(i, o, c, t) => {
            const { l, p } = NODES[i]
            const u = (t % CYCLE) / CYCLE
            const fwd = Math.max(0, 1 - Math.abs(u * 10 - 1 - l) / 0.9)
            const back = Math.max(0, 1 - Math.abs((u - 0.5) * 10 - 0.6 - (3 - l)) / 0.9)
            const target = l === 3 && i === NODES.length - 2
            o.position.copy(p)
            o.scale.setScalar(0.48 + 0.3 * Math.max(fwd, back))
            if (back > 0.15) tint(c, C.bad, 0.4 + back * 0.6)
            else tint(c, l === 0 ? C.data : C.model, 0.4 + fwd * 0.7)
            if (target && u > 0.4 && u < 0.52) c.setHex(C.white)
          }}
        />
        <Swarm
          shape="sphere"
          count={EDGES.length}
          update={(i, o, c, t) => {
            const u = (t % CYCLE) / CYCLE
            const [a, b] = EDGES[i]
            const l = Math.round((a.x + 10) / 3.6)
            const f = u * 10 - 1 - l
            const g = (u - 0.5) * 10 - 0.6 - (2 - l)
            const forward = f > 0 && f < 1
            const backward = g > 0 && g < 1
            if (forward) o.position.copy(a).lerp(b, f)
            else if (backward) o.position.copy(b).lerp(a, g)
            o.scale.setScalar(forward || backward ? 0.12 : 0.001)
            c.setHex(backward ? C.bad : C.data)
          }}
        />
      </Clickable>
      <Label position={[-10, 0.9, 0]}>Words so far</Label>
      <Label position={[0.9, 0.9, 0]}>Next word</Label>
      <Label position={[-6.6, 8.5, 0]} strong tone="data">First: guess</Label>
      <Label position={[-1.8, 8.5, 0]} strong tone="bad">Then: correct</Label>

      <Clickable id="loss" position={[3.1, 3.9, 0]}>
        <Ball r={0.6} color={C.bad} />
      </Clickable>
      <Label position={[3.1, 5.2, 0]}>Error</Label>

      <Clickable id="loss-curve">
        <Screen size={[8.4, 7]} position={[9, 5.6, -2.4]} rotation={[0, -0.22, 0]} draw={curve} />
      </Clickable>

      <Clickable id="checkpoint" position={[8, 0.5, 2.6]}>
        {Array.from({ length: 5 }, (_, i) => (
          <Block key={i} size={[0.9, 0.9, 0.9]} position={[-2.6 + i * 1.3, 0, 0]} color={C.model} dim={i > 2 + (steps % 3)} />
        ))}
      </Clickable>
      <Label position={[8, -0.5, 3.4]}>Saved copies</Label>
    </group>
  )
}
