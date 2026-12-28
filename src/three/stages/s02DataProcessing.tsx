import { useMemo } from 'react'
import * as THREE from 'three'
import { useSimStore } from '../../store/useSimStore'
import { Beam, Block, C, Clickable, Frame, Label, rnd, Swarm } from '../primitives'

/** Illustrative share of documents each filter removes. */
const FILTERS = [
  { id: 'clean', label: 'Clean', drop: 0.12 },
  { id: 'dedup', label: 'Remove copies', drop: 0.22 },
  { id: 'quality', label: 'Check quality', drop: 0.2 },
  { id: 'pii', label: 'Hide private data', drop: 0.05 },
  { id: 'balance', label: 'Balance', drop: 0.08 },
]
const N = 260
const X0 = -13
const X1 = 9
const fx = (i: number) => -9 + i * 3.9
const yAt = (x: number) => 2.4 + (x + 9) * 0.31

const CLEAN = new THREE.Color(C.data)

export function S02DataProcessing() {
  const step = useSimStore((s) => s.refineStep)
  const showSplit = useSimStore((s) => s.showSplit)
  const docs = useMemo(
    () =>
      Array.from({ length: N }, (_, i) => {
        let die = -1
        for (let f = 0; f < FILTERS.length; f++)
          if (rnd(i, 20 + f) < FILTERS[f].drop) {
            die = f
            break
          }
        return { die, off: i / N, y: rnd(i, 1) * 1.8 - 0.9, z: rnd(i, 2) * 2 - 1, evalSet: rnd(i, 9) < 0.09, sp: rnd(i, 3) * 6 }
      }),
    [],
  )
  return (
    <group>
      <Clickable id="raw-documents" position={[-12.6, yAt(-12.6) + 0.2, 0]}>
        <Frame size={[2.4, 2.8, 3]} color={C.grey} />
      </Clickable>
      <Label position={[-12.6, yAt(-12.6) + 2.1, 0]} dim>Raw text</Label>

      {FILTERS.map((f, i) => {
        const x = fx(i)
        const on = step === 0 || step === i + 1
        return (
          <group key={f.id}>
            <Clickable id={`filter-${f.id}`} position={[x, yAt(x), 0]}>
              <Frame size={[0.2, 4, 4]} color={C.light} fill={0.09} thick={0.06} dim={!on} />
            </Clickable>
            <Beam from={[x, 0, 0]} to={[x, yAt(x) - 2, 0]} color={C.dark} width={0.08} />
            <Block size={[1.8, 0.5, 2]} color={C.dark} position={[x + 0.6, 0.25, 0]} dim={!on} />
            <Label position={[x, yAt(x) + (i % 2 ? 3.3 : 2.6), 0]} dim={!on}>{`${i + 1}. ${f.label}`}</Label>
          </group>
        )
      })}

      <Swarm
        shape="card"
        count={N}
        update={(i, o, c, t) => {
          const d = docs[i]
          const u = (d.off + t * 0.035) % 1
          const x = X0 + u * (X1 - X0)
          o.position.set(x, yAt(x) + d.y, d.z)
          o.rotation.set(Math.sin(t + d.sp) * 0.25, 0.5 + Math.sin(t * 0.7 + d.sp) * 0.3, 0)
          let s = 0.42
          let passed = 0
          for (let f = 0; f < FILTERS.length; f++) if (x > fx(f)) passed = f + 1
          c.setHex(C.grey).lerp(CLEAN, passed / 5) // text gets cleaner, so its colour gets clearer
          if (d.die >= 0 && x > fx(d.die)) {
            // dropped: falls into the reject tray under its filter
            const k = (x - fx(d.die)) / 1.6
            const px = fx(d.die) + Math.min(k, 1) * 0.6
            o.position.set(px, Math.max(0.6, yAt(fx(d.die)) + d.y - k * k * 5), d.z * 0.8)
            o.rotation.z = k * 3
            c.setHex(C.bad)
            if (k > 1.5) s = 0.001
          }
          s *= Math.min(1, u * 14)
          o.scale.setScalar(Math.max(s, 0.001))
        }}
      />

      <Clickable id="train-split" position={[11, 5.6, -1]}>
        <Frame size={[3.4, 5.4, 3]} color={showSplit ? C.white : C.data} thick={showSplit ? 0.12 : 0.05} />
      </Clickable>
      <Clickable id="eval-split" position={[11, 1.2, 2.4]}>
        <Frame size={[2, 1.6, 1.8]} color={showSplit ? C.white : C.data} thick={showSplit ? 0.12 : 0.05} />
      </Clickable>
      <Swarm
        shape="card"
        count={150}
        update={(i, o, c, t) => {
          const ev = i < 14
          const cap = ev ? 14 : 136
          const n = ev ? i : i - 14
          const fill = ((t * 0.02 + 0.55) % 1.25) * cap
          if (ev) o.position.set(10.4 + (n % 3) * 0.6, 0.6 + Math.floor(n / 3) * 0.26, 2.4)
          else o.position.set(9.8 + (n % 4) * 0.8, 3.1 + Math.floor(n / 8) * 0.3, -1.6 + (Math.floor(n / 4) % 2) * 1.2)
          o.rotation.x = -1.35
          o.scale.setScalar(n < fill ? (ev ? 0.45 : 0.6) : 0.001)
          c.setHex(C.data)
        }}
      />
      <Label position={[11, 9, -1]} strong>Training set</Label>
      <Label position={[11, -0.4, 3.4]} strong>Test set</Label>
    </group>
  )
}
