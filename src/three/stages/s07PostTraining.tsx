import { useCallback, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useSimStore } from '../../store/useSimStore'
import { simClock } from '../../lib/state'
import { COLOR } from '../../config/colors'
import { Ball, Block, C, Clickable, curveFrom, Flow, Frame, ink, Label, rnd, Screen, Swarm, Tube, type Draw } from '../primitives'

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number) {
  let line = ''
  for (const word of text.split(' ')) {
    if (ctx.measureText(`${line} ${word}`).width > max && line) {
      ctx.fillText(line, x, y)
      y += lh
      line = word
    } else line = line ? `${line} ${word}` : word
  }
  ctx.fillText(line, x, y)
}
const BASE = 'What is the capital of France? What is the capital of Spain? What is the capital of Italy? Answer all questions in'
const INSTRUCT = 'The capital of France is Paris. Would you like to know more about the city?'

export function S07PostTraining() {
  const compare = useSimStore((s) => s.sftCompare)
  const prefs = useSimStore((s) => s.sftPrefs)
  const scale = useRef<THREE.Group>(null)
  useFrame(() => {
    if (scale.current) scale.current.rotation.z = -0.13 - Math.min(prefs, 6) * 0.012 + Math.sin(simClock.t * 1.1) * 0.03
  })
  const reply = useCallback<Draw>(
    (ctx, w, h, t) => {
      const full = compare === 'base' ? BASE : INSTRUCT
      const col = compare === 'base' ? '#9a9a9a' : COLOR.model
      ink(ctx, compare === 'base' ? 'Before fine-tuning' : 'After fine-tuning', 18, 24, 18, col)
      ink(ctx, 'User: What is the capital of France?', 18, 60, 18, '#d6d6d6')
      ctx.fillStyle = col
      const n = Math.floor((t * 22) % (full.length + 60))
      wrap(ctx, `${full.slice(0, n)}`, 18, 96, w - 36, 25)
    },
    [compare],
  )
  const toModel = useMemo(() => curveFrom([[0.6, 3.6, 0], [2.4, 4.6, 0.4], [4, 4.8, 0]]), [])
  const toFilter = useMemo(() => curveFrom([[-5.6, 4.6, 0], [-4, 4.4, 0], [-2.4, 3.6, 0]]), [])
  return (
    <group>
      <Clickable id="base-model" position={[-8, 4.4, -1]}>
        <Ball r={1.7} color={C.grey} />
        <Swarm
          shape="card"
          count={26}
          update={(i, o, c, t) => {
            const a = i * 2.4 + t * (0.25 + rnd(i, 2) * 0.3)
            const r = 2.4 + rnd(i, 1) * 0.9
            o.position.set(Math.cos(a) * r, (rnd(i, 3) - 0.5) * 3.6, Math.sin(a) * r)
            o.rotation.set(rnd(i, 4) * 6, a, 0)
            o.scale.setScalar(0.28)
            c.setHex(C.grey)
          }}
        />
      </Clickable>
      <Label position={[-8, 7.4, -1]} dim strong>Base model</Label>
      <Clickable id="sft">
        <Screen size={[5.6, 2.5]} position={[-6.2, 9.8, -2]} draw={reply} />
      </Clickable>

      {/* rejection sampling: many candidates, few survive */}
      <Clickable id="rejection-sampling" position={[-0.9, 3.6, 0]}>
        <Frame size={[3, 3.8, 2.4]} thick={0.05} />
        <Swarm
          shape="card"
          count={12}
          update={(i, o, c, t) => {
            const u = (t * 0.22 + (i % 4) * 0.02) % 1
            const gen = Math.floor(t * 0.22 + (i % 4) * 0.02)
            const good = rnd(i, gen + 40) > 0.62
            o.position.set(-0.85 + (i % 3) * 0.85, 1.25 - Math.floor(i / 3) * 0.8, 0)
            o.scale.setScalar(u < 0.12 ? (u / 0.12) * 0.72 : 0.72)
            c.setHex(u < 0.45 ? C.data : good ? C.model : C.bad)
            if (u > 0.68) {
              const k = (u - 0.68) / 0.32
              if (good) o.position.x += k * 2.2
              else o.position.y -= k * k * 3.6
              o.scale.setScalar(0.72 * (1 - k))
            }
          }}
        />
      </Clickable>
      <Label position={[-0.9, 6.1, 0]} strong>Keep only good answers</Label>
      <Tube curve={toFilter} />
      <Flow curve={toFilter} count={10} size={0.12} />
      <Tube curve={toModel} />
      <Flow curve={toModel} count={10} color={C.model} size={0.13} speed={0.2} />

      <Clickable id="assistant" position={[5.6, 4.9, -1]}>
        <Ball r={1.7} color={C.model} />
      </Clickable>
      <Label position={[5.6, 7.4, -1]} strong>Assistant</Label>

      {/* preference scale */}
      <Clickable id="preference" position={[10.2, 0, 1]}>
        <Block size={[0.25, 3.4, 0.25]} position={[0, 1.7, 0]} />
        <group ref={scale} position={[0, 3.5, 0]}>
          <Block size={[4, 0.14, 0.2]} />
          <Block size={[1.3, 0.9, 0.12]} position={[-1.7, 0.6, 0]} color={C.bad} />
          <Block size={[1.3, 0.9, 0.12]} position={[1.7, 0.6, 0]} color={C.model} />
          <Label position={[-1.7, 0.6, 0.2]} strong>Worse</Label>
          <Label position={[1.7, 0.6, 0.2]} strong>Better</Label>
        </group>
      </Clickable>
      <Label position={[10.2, 5.6, 1]} strong>Which answer is better?</Label>
    </group>
  )
}
