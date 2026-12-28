import { useMemo } from 'react'
import { useSimStore } from '../../store/useSimStore'
import { servingEstimate } from '../../lib/estimates'
import { Ball, Beam, Block, C, Clickable, curveFrom, Flow, Frame, Label, rnd, Rotator, Swarm, Tube, tint } from '../primitives'

const Y = 2.2
const STEP = [
  { id: 'api-server', label: 'Receive', x: -12.4 },
  { id: 'scheduler', label: 'Queue', x: -8.8 },
  { id: 'inf-tokenizer', label: 'Tokenize', x: -5.2 },
  { id: 'prefill', label: 'Read (prefill)', x: -0.9 },
  { id: 'decode', label: 'Write (decode)', x: 4.6 },
  { id: 'stream', label: 'Send', x: 11.6 },
]
const PAGES_W = 24
const PAGES_H = 8

export function S12Inference() {
  const { infPromptLen, infBatch, infCtx, infMem, infQuant } = useSimStore()
  const est = servingEstimate({ prompt: infPromptLen, batch: infBatch, ctx: infCtx, mem: infMem, quant: infQuant })
  const kvFill = est.free + est.kv > 0 ? Math.min(1, est.kv / (est.free + est.kv)) : 1
  const rate = Math.min(6, Math.max(0.5, est.tpsUser / 14))
  const line = useMemo(() => curveFrom([[-14, Y, 0], [-8, Y, 0], [0, Y, 0], [6, Y, 0], [13.6, Y, 0]]), [])
  const kvUp = useMemo(() => curveFrom([[-0.9, 3.6, 0], [-0.4, 5, -0.6], [1.6, 6.4, -1.5]]), [])
  const kvDown = useMemo(() => curveFrom([[3, 6.4, -1.5], [4.4, 5.2, -0.6], [4.6, 3.8, 0]]), [])
  return (
    <group>
      <Tube curve={line} radius={0.04} />
      <Flow curve={line} count={26} size={0.1} speed={0.07} spread={0.06} />

      <Clickable id="api-server" position={[STEP[0].x, Y, 0]}>
        <Block size={[1.8, 2, 1.8]} />
      </Clickable>

      <Clickable id="scheduler" position={[STEP[1].x, Y, 0]}>
        <Frame size={[2.2, 2.4, 2.4]} />
        <Swarm
          count={48}
          update={(i, o, c, t) => {
            // each cell is a request slot in the running batch; slots free up and refill independently
            const life = (t * (0.12 + rnd(i, 1) * 0.2) + rnd(i, 2)) % 1
            const on = i < Math.max(2, Math.round((infBatch / 128) * 48))
            o.position.set(((i % 4) - 1.5) * 0.48, (Math.floor(i / 4) % 4) * 0.52 - 0.78, (Math.floor(i / 16) - 1) * 0.65)
            o.scale.set(0.38 * (on ? life : 0.12) + 0.02, 0.34, 0.34)
            if (on) tint(c, life < 0.12 ? C.white : C.data, 0.75)
            else tint(c, C.mid, 0.35)
          }}
        />
      </Clickable>

      <Clickable id="inf-tokenizer" position={[STEP[2].x, Y, 0]}>
        <Block size={[1.4, 1.8, 1.8]} />
      </Clickable>

      {/* prefill: the whole prompt is processed at once */}
      <Clickable id="prefill" position={[STEP[3].x, Y, 0]}>
        <Frame size={[3.4, 3, 2.6]} thick={0.05} />
        <Swarm
          count={8 * 7}
          update={(i, o, c, t) => {
            const col = i % 8
            const row = Math.floor(i / 8)
            const u = (t * 0.45) % 1
            const on = u * 9 > row
            o.position.set((col - 3.5) * 0.38, (row - 3) * 0.38, 0)
            o.scale.setScalar(0.3)
            tint(c, C.data, on ? 1 : 0.14)
          }}
        />
      </Clickable>

      {/* decode: one token per step */}
      <Clickable id="decode" position={[STEP[4].x, Y, 0]}>
        <Rotator speed={1.2} axis="z">
          <mesh>
            <torusGeometry args={[1.5, 0.05, 8, 48, 5.2]} />
            <meshBasicMaterial color={C.model} />
          </mesh>
        </Rotator>
        <Ball r={0.9} color={C.model} />
      </Clickable>
      <Swarm
        count={9}
        update={(i, o, c, t) => {
          const u = (t * 0.09 * rate + i / 9) % 1
          o.position.set(6.4 + u * 4.2, Y + 0.05, 0.6)
          o.scale.set(0.34, 0.34, 0.34)
          tint(c, C.model, 0.6 + 0.5 * (1 - u))
        }}
      />
      <Clickable id="stream" position={[STEP[5].x, Y, 0]}>
        <Block size={[1.6, 2.6, 0.3]} color={C.model} />
      </Clickable>

      {STEP.map((s, i) => (
        <group key={s.id}>
          <Beam from={[s.x, 0, 0]} to={[s.x, Y - 1.2, 0]} color={C.dark} width={0.06} />
          <Label position={[s.x, -0.2, 1.4]} >{`${i + 1}. ${s.label}`}</Label>
        </group>
      ))}

      {/* paged KV cache */}
      <Clickable id="kv-cache" position={[2.2, 8, -1.5]}>
        <Frame size={[11.6, 3.6, 0.7]} thick={0.05} />
        <Swarm
          count={PAGES_W * PAGES_H}
          update={(i, o, c, t) => {
            const req = Math.floor(rnd(i, 3) * 5)
            const breathing = kvFill * (0.86 + 0.14 * Math.sin(t * 0.5))
            const on = rnd(i, 11) < breathing
            o.position.set(((i % PAGES_W) - 11.5) * 0.465, (Math.floor(i / PAGES_W) - 3.5) * 0.42, 0)
            o.scale.set(0.38, 0.33, 0.3)
            tint(c, C.data, on ? 0.35 + req * 0.17 : 0.07)
          }}
        />
      </Clickable>
      <Label position={[2.2, 10.4, -1.5]} strong>{`Short-term memory (KV cache): ${Math.round(kvFill * 100)}% used`}</Label>
      <Flow curve={kvUp} count={10} size={0.11} speed={0.35} />
      <Flow curve={kvDown} count={10} size={0.11} speed={0.5} />
    </group>
  )
}
