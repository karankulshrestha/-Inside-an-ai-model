import { useMemo } from 'react'
import { useSimStore } from '../../store/useSimStore'
import { tokenize } from '../../lib/tokenizer'
import { Beam, Block, C, Clickable, Frame, Label, rnd, Swarm, ease, tint } from '../primitives'

const PALE = 0xb4d0ff // a second blue, so that neighbouring tokens stay apart
const DIMS = 14
const GRID_W = 20
const GRID_H = 14

export function S03Tokenization() {
  const input = useSimStore((s) => s.tokenizerInput)
  const showIds = useSimStore((s) => s.showIds)
  const toks = useMemo(() => tokenize(input).slice(0, 13), [input])
  const xs = useMemo(() => {
    const w = toks.map((t) => Math.max(0.62, t.text.trim().length * 0.24 + 0.34))
    const total = w.reduce((a, b) => a + b + 0.16, 0)
    const k = Math.min(1, 14.5 / total)
    let x = -11.4
    return w.map((v) => {
      const r = { x: x + (v * k) / 2, w: v * k }
      x += (v + 0.16) * k
      return r
    })
  }, [toks])
  const shorten = (s: string) => (s.length > 34 ? `${s.slice(0, 33)}…` : s)
  return (
    <group>
      <Label position={[-4.4, 8.6, 0]} size={15}>{`“${shorten(input)}”`}</Label>
      <Clickable id="tokenizer" position={[-4.4, 7.1, 0]}>
        <Block size={[15, 0.35, 1.4]} color={C.mid} />
      </Clickable>

      {toks.map((t, i) => {
        const { x, w } = xs[i]
        return (
          <group key={`${i}-${t.id}`}>
            <Beam from={[x, 6.9, 0]} to={[x, 5.9, 0]} color={C.grey} width={0.03} />
            <Clickable id="token" position={[x, 5.4, 0]}>
              <Block size={[w, 0.9, 0.7]} color={i % 2 ? C.data : PALE} />
              <Label position={[0, 0, 0.5]} strong>{t.text.replace(/^ /, '') || 'space'}</Label>
            </Clickable>
            {showIds && <Label position={[x, i % 2 ? 4.45 : 3.9, 0]} dim>{t.id}</Label>}
          </group>
        )
      })}

      {/* one embedding column per token */}
      <Clickable id="embedding">
        <Swarm
          count={toks.length * DIMS}
          update={(i, o, c, t) => {
            const k = Math.floor(i / DIMS)
            const d = i % DIMS
            const v = rnd(toks[k]?.id ?? 0, d + 1) * 2 - 1
            const wave = ease(((t * 0.35 - k * 0.12) % 3) * 2 - d * 0.08)
            o.position.set(xs[k]?.x ?? 0, 3.2 - d * 0.21, 0)
            o.scale.set(Math.min(0.75, (xs[k]?.w ?? 0.6) * 0.8), 0.17, 0.4)
            tint(c, C.data, (0.08 + ((v + 1) / 2) * 1.1) * (0.5 + 0.5 * wave))
          }}
        />
      </Clickable>
      <Label position={[-4.4, -0.15, 1.2]}>Each token becomes a list of numbers</Label>

      {/* context window */}
      <Clickable id="context-window" position={[8.6, 3.9, -0.5]}>
        <Frame size={[7, 5, 0.6]} thick={0.05} />
        <Swarm
          count={GRID_W * GRID_H}
          update={(i, o, c, t) => {
            const used = ((t * 14) % (GRID_W * GRID_H * 1.25)) | 0
            const x = i % GRID_W
            const y = Math.floor(i / GRID_W)
            o.position.set(-3.15 + x * 0.33, 2.15 - y * 0.33, 0)
            o.scale.set(0.24, 0.24, 0.24)
            const on = i < used
            const fresh = on && used - i < 8
            if (!on) tint(c, C.mid, 0.16)
            else if (fresh) c.setHex(C.white)
            else tint(c, i < 70 ? C.data : C.model, 0.85)
          }}
        />
      </Clickable>
      <Label position={[8.6, 7.1, -0.5]} strong>Context window</Label>
      <Label position={[8.6, 0.9, -0.5]} dim size={12}>Your prompt first, then the answer</Label>
    </group>
  )
}
