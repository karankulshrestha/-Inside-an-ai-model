import { useCallback, useMemo } from 'react'
import * as THREE from 'three'
import { useSimStore } from '../../store/useSimStore'
import { COLOR } from '../../config/colors'
import { Ball, Beams, C, Clickable, curveFrom, Flow, Frame, ink, Label, rnd, Screen, Swarm, Tube, tint, type Draw } from '../primitives'

const LAYERS = 61
const layerY = (l: number) => 0.9 + l * 0.145
const WORDS = ['The', 'robot', 'lifted', 'the', 'box', 'because', 'it', 'was', 'light']
/** attention weights of "it" (illustrative) */
const IT = [0.04, 0.16, 0.06, 0.05, 0.5, 0.07, 0.12]

/** 8 distinct experts for a routing decision. */
export function pickExperts(seed: number, n = 8, total = 256) {
  const out: number[] = []
  for (let k = 0; out.length < n; k++) {
    const e = Math.floor(rnd(seed, k + 31) * total)
    if (!out.includes(e)) out.push(e)
  }
  return out
}

function Tower() {
  const layer = useSimStore((s) => s.archLayer)
  return (
    <Clickable id="transformer-stack" position={[0, 0, -2]}>
      <Swarm
        count={LAYERS}
        update={(i, o, c, t) => {
          const head = (t * 9) % (LAYERS + 14)
          const glow = Math.max(0, 1 - Math.abs(head - i) / 5)
          const sel = i === layer - 1
          o.position.set(0, layerY(i), 0)
          o.scale.set(sel ? 4.6 : 3.6, 0.085, sel ? 3.4 : 2.6)
          tint(c, sel ? C.white : C.model, sel ? 1 : 0.2 + glow * 0.8)
        }}
      />
      <Ball position={[0, 0.3, 0]} r={0.3} color={C.data} />
      <Ball position={[0, layerY(LAYERS) + 0.5, 0]} r={0.35} color={C.model} />
    </Clickable>
  )
}

export function S04Architecture() {
  const mode = useSimStore((s) => s.archMode)
  const layer = useSimStore((s) => s.archLayer)
  const run = useSimStore((s) => s.archTokenRun)
  const dense = mode === 'dense' || layer <= 3

  const attention = useCallback<Draw>((ctx, w, h, t) => {
    const n = WORDS.length
    const x0 = w * 0.2
    const cell = (w - x0 - 16) / n
    const y0 = h * 0.2
    const ch = (h - y0 - 14) / n
    ink(ctx, 'Attention', 14, 20, 18, '#ffffff')
    const hot = Math.floor(t * 0.8) % n
    for (let r = 0; r < n; r++) {
      ink(ctx, WORDS[r], x0 - 8, y0 + ch * (r + 0.5), 14, r === hot ? '#fff' : '#9a9a9a', 'right')
      ctx.save()
      ctx.translate(x0 + cell * (r + 0.5), y0 - 6)
      ctx.rotate(-0.6)
      ink(ctx, WORDS[r], 0, 0, 12, '#9a9a9a')
      ctx.restore()
      let row = Array.from({ length: r + 1 }, (_, c) => 0.15 + rnd(r * 13 + c, 3) + (c === r ? 0.5 : 0))
      const s = row.reduce((a, b) => a + b, 0)
      row = r === 6 ? IT : row.map((v) => v / s)
      for (let c = 0; c < n; c++) {
        // causal mask: a token never sees the ones after it
        const v = c <= r ? Math.min(1, row[c] * 1.9) : 0
        ctx.fillStyle = c <= r ? COLOR.data : '#000000'
        ctx.globalAlpha = c <= r ? 0.12 + v * 0.88 : 1
        ctx.fillRect(x0 + c * cell + 1, y0 + r * ch + 1, cell - 2, ch - 2)
        ctx.globalAlpha = 1
      }
    }
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 2
    ctx.strokeRect(x0, y0 + hot * ch, cell * (hot + 1), ch)
  }, [])

  const router = useMemo(() => new THREE.Vector3(4.6, 8.9, 0.5), [])
  const spokes = useMemo(
    () => [0, 1, 2, 3].map((i) => [router, new THREE.Vector3(3.2 + i * 1.8, 7.5, 0)] as [THREE.Vector3, THREE.Vector3]),
    [router],
  )
  const inCurve = useMemo(() => curveFrom([[0, layerY(layer), -0.5], [2, 9.6, 1.6], [4.6, 8.9, 0.5]]), [layer])
  const outCurve = useMemo(() => curveFrom([[5.9, 0.6, 0], [3.4, 0.2, 1.6], [1.6, 2, 0.6], [0, layerY(layer) + 0.2, -0.5]]), [layer])

  return (
    <group>
      <Tower />
      <Label position={[0, 0.1, 0]}>Token goes in</Label>
      <Label position={[0, layerY(LAYERS) + 1.3, -2]}>Next word comes out</Label>
      <Label position={[-2.9, layerY(1), -1]} size={12}>Layers 1 to 3</Label>
      <Label position={[-3, layerY(34), -2]} size={12}>Layers 4 to 61</Label>

      <Clickable id="attention">
        <Screen size={[6.6, 6]} position={[-7.6, 6.2, 0.4]} rotation={[0, 0.32, 0]} draw={attention} />
      </Clickable>
      <Clickable id="mla" position={[-7.4, 1.5, 1.6]}>
        <Frame size={[2.6, 1.5, 1.2]} position={[-1.8, 0, 0]} color={C.data} fill={0.1} />
        <Frame size={[0.7, 0.7, 0.7]} position={[1.6, 0, 0]} color={C.data} fill={0.4} thick={0.04} />
        <Flow curve={curveFrom([[-0.5, 0, 0], [0.5, 0.25, 0], [1.3, 0, 0]])} count={8} size={0.1} spread={0.12} speed={0.4} />
      </Clickable>
      <Label position={[-9.2, 0.3, 2.2]} size={12}>Full notes</Label>
      <Label position={[-5.6, 0.75, 2.2]} size={12}>Compressed notes</Label>

      <Clickable id="router" position={[4.6, 8.9, 0.5]}>
        <Ball r={0.55} color={dense ? C.grey : C.model} />
      </Clickable>
      <Label position={[4.6, 10.1, 0.5]} strong>{dense ? 'No routing' : 'Router picks 8 of 256'}</Label>
      <Beams pairs={spokes} color={dense ? C.dark : C.mid} />
      <Flow curve={inCurve} count={10} size={0.12} speed={0.35} spread={0.05} />
      <Tube curve={outCurve} />
      <Flow curve={outCurve} count={10} color={C.model} size={0.12} speed={0.35} spread={0.05} />

      <Clickable id="experts">
        <Swarm
          count={256}
          update={(i, o, c, t) => {
            const pick = pickExperts(Math.floor(t * 0.7) + run * 17 + layer * 101)
            const on = dense || pick.includes(i)
            o.position.set(2.75 + (i % 16) * 0.42, 7.2 - Math.floor(i / 16) * 0.4, 0)
            const pulse = on ? 0.5 + 0.5 * Math.sin((t * 0.7) % 1 * Math.PI) : 0
            o.scale.set(0.31, 0.31, on && !dense ? 0.35 + pulse * 1.1 : 0.31)
            tint(c, C.model, on ? (dense ? 0.5 : 0.85 + pulse * 0.35) : 0.13)
          }}
        />
      </Clickable>
      <Clickable id="shared-expert" position={[10.6, 4.2, 0]}>
        <Frame size={[0.9, 2.2, 0.9]} color={C.model} thick={0.05} fill={0.3} />
      </Clickable>
      <Label position={[10.6, 5.8, 0]} size={12}>Shared expert</Label>
    </group>
  )
}
