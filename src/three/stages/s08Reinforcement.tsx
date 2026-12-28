import { useCallback, useMemo } from 'react'
import * as THREE from 'three'
import { COLOR } from '../../config/colors'
import { Ball, Beam, Block, C, Clickable, ease, ink, Label, rnd, Screen, Swarm, tint, type Draw } from '../primitives'

const R = 6.4
const LOOP = 10 // seconds per GRPO iteration
const STOPS = [
  { id: 'prompt', label: '1. Question' },
  { id: 'policy', label: '2. Model' },
  { id: 'rollouts', label: '3. Several answers' },
  { id: 'reward', label: '4. Score' },
  { id: 'update', label: '5. Adjust' },
].map((s, i) => {
  const a = Math.PI * 0.75 - (i / 5) * Math.PI * 2
  return { ...s, a, p: [Math.cos(a) * R - 2.5, 2.2, -Math.sin(a) * R * 0.75] as [number, number, number] }
})

class LoopCurve extends THREE.Curve<THREE.Vector3> {
  constructor() {
    super()
  }
  getPoint(u: number, v = new THREE.Vector3()) {
    const a = Math.PI * 0.75 - u * Math.PI * 2
    return v.set(Math.cos(a) * R - 2.5, 2.2, -Math.sin(a) * R * 0.75)
  }
}

const GOOD = new THREE.Color(C.model)
const BAD = new THREE.Color(C.bad)

export function S08Reinforcement() {
  const curve = useMemo(() => new LoopCurve(), [])
  const tube = useMemo(() => new THREE.TubeGeometry(curve, 100, 0.05, 6, true), [curve])
  const graph = useCallback<Draw>((ctx, w, h, t) => {
    const it = (t / LOOP + 6) % 60
    ink(ctx, 'Average score', 20, 24, 19, '#ffffff')
    ink(ctx, 'example', w - 16, 24, 14, '#8a8a8a', 'right')
    const X = (i: number) => 24 + (i / 60) * (w - 44)
    const Y = (v: number) => h - 34 - v * (h - 84)
    ctx.lineWidth = 3
    ctx.strokeStyle = COLOR.model
    ctx.beginPath()
    for (let i = 0; i <= it * 4; i++) {
      const v = 0.12 + 0.74 * (1 - Math.exp(-i / 80)) + (rnd(i, 6) - 0.5) * 0.07
      if (i) ctx.lineTo(X(i / 4), Y(v))
      else ctx.moveTo(X(0), Y(v))
    }
    ctx.stroke()
    ctx.strokeStyle = '#3d3d3d'
    ctx.lineWidth = 1
    ctx.strokeRect(24, 50, w - 44, h - 84)
    ink(ctx, 'training time', w / 2, h - 14, 14, '#8a8a8a', 'center')
  }, [])
  return (
    <group>
      <mesh geometry={tube}>
        <meshBasicMaterial color={C.grey} />
      </mesh>
      <Swarm
        shape="sphere"
        count={26}
        update={(i, o, c, t) => {
          const u = (((t / LOOP - i * 0.006) % 1) + 1) % 1
          curve.getPoint(u, o.position)
          o.scale.setScalar(0.62 * (1 - i / 30))
          tint(c, C.data, 1 - i / 30)
        }}
      />
      {STOPS.map((s) => (
        <Label key={s.id} position={[s.p[0], s.id === 'policy' ? 7.1 : s.id === 'rollouts' ? 5.6 : 4.6, s.p[2]]} strong>{s.label}</Label>
      ))}

      <Clickable id="rl-prompt" position={STOPS[0].p}>
        <Block size={[1.7, 1.2, 0.3]} color={C.data} />
      </Clickable>

      <Clickable id="policy" position={[STOPS[1].p[0], 4, STOPS[1].p[2]]}>
        <Ball r={1.8} color={C.model} />
      </Clickable>

      {/* a group of answers: good ones rise above the average line, bad ones sink below it */}
      <Clickable id="rollouts" position={[STOPS[2].p[0] + 1, 0, STOPS[2].p[2]]}>
        <Swarm
          count={6}
          update={(i, o, c, t) => {
            const it = Math.floor(t / LOOP)
            const u = (t % LOOP) / LOOP
            const skill = Math.min(0.75, 0.25 + it * 0.05)
            const reward = rnd(i, it + 9) < skill ? 0.75 + rnd(i, it) * 0.25 : 0.12 + rnd(i, it + 2) * 0.2
            const shown = ease((u - 0.36) * 8)
            const scored = ease((u - 0.58) * 8)
            o.position.set(-2 + i * 0.8, 2.9 + (reward - 0.5) * 3.6 * scored, 0)
            o.scale.set(0.62 * shown + 0.001, 0.85 * shown + 0.001, 0.12)
            c.setHex(C.data).lerp(reward > 0.5 ? GOOD : BAD, scored)
          }}
        />
        <Beam from={[-2.6, 2.9, -0.3]} to={[2.6, 2.9, -0.3]} color={C.mid} width={0.04} />
        <Label position={[3.3, 2.9, -0.3]} dim>average</Label>
      </Clickable>

      <Clickable id="reward-fn" position={[STOPS[3].p[0], 2.4, STOPS[3].p[2]]}>
        <Block size={[1.9, 2.2, 1.2]} color={C.light} />
        <Label position={[0, 0.3, 0.8]}>Is it right?</Label>
        <Label position={[0, -0.4, 0.8]}>Is it clear?</Label>
      </Clickable>

      <Clickable id="grpo-update" position={STOPS[4].p}>
        <Block size={[1.6, 1.6, 0.5]} color={C.model} />
      </Clickable>

      <Clickable id="reward-curve">
        <Screen size={[6.4, 4.4]} position={[9.4, 6, -1.5]} rotation={[0, -0.3, 0]} draw={graph} />
      </Clickable>
      <Clickable id="reward-hacking" position={[11.6, 1.4, 1]}>
        <Block size={[1.5, 1.5, 0.4]} color={C.bad} />
      </Clickable>
      <Label position={[11.6, 2.9, 1]}>Cheating the score</Label>
    </group>
  )
}
