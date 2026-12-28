import { useMemo } from 'react'
import { useSimStore, SOURCE_KEYS, type SourceKey } from '../../store/useSimStore'
import { Block, C, Clickable, curveFrom, Flow, Label, Swarm, Tank, Tube, rnd, clamp01, tint } from '../primitives'

const SOURCES: Record<SourceKey, { label: string; pos: [number, number]; h: number }> = {
  web: { label: 'Web pages', pos: [-8, 6], h: 4.2 },
  books: { label: 'Books', pos: [-11.5, 3], h: 3.2 },
  papers: { label: 'Papers', pos: [-13.5, -1], h: 3.8 },
  code: { label: 'Code', pos: [-12.5, -5], h: 5 },
  multi: { label: 'Languages', pos: [-9, -8], h: 5.6 },
  math: { label: 'Maths', pos: [-4.5, -9], h: 6.2 },
  synthetic: { label: 'Synthetic', pos: [0.6, -9.5], h: 7.4 },
}

function Pylon({ k, on }: { k: SourceKey; on: boolean }) {
  const s = SOURCES[k]
  const [x, z] = s.pos
  const curve = useMemo(() => curveFrom([[x, s.h, z], [x * 0.7, s.h + 1.6, z * 0.75], [x * 0.3 + 0.2, 4.4, z * 0.3], [1.5, 3.4, 0]]), [x, z, s.h])
  return (
    <group>
      <Clickable id={`source-${k}`} position={[x, 0, z]}>
        <Block size={[1.7, s.h, 1.7]} position={[0, s.h / 2, 0]} color={C.data} dim={!on} />
      </Clickable>
      <Label position={[x, s.h + 0.8, z]} dim={!on}>{s.label}</Label>
      {on && (
        <>
          <Tube curve={curve} />
          <Flow curve={curve} count={k === 'web' ? 34 : 14} speed={0.11} size={0.13} spread={k === 'web' ? 0.35 : 0.16} />
        </>
      )}
    </group>
  )
}

const TANKS = [
  { x: 7, z: 1.5 },
  { x: 10, z: -2 },
  { x: 6.2, z: -4 },
]

function Storage({ active }: { active: number }) {
  return (
    <Clickable id="object-storage">
      {TANKS.map((t, i) => (
        <Tank key={i} radius={1.35} height={6} position={[t.x, 3.05, t.z]} />
      ))}
      <Swarm
        count={TANKS.length * 90}
        update={(i, o, c, t) => {
          const tank = TANKS[i % 3]
          const n = Math.floor(i / 3)
          const level = clamp01(((t * 0.012 * active + 1.1) % 3.6) - (i % 3) * 0.25 - n / 90 + 0.2)
          const a = rnd(i, 2) * 6.28
          const r = Math.sqrt(rnd(i, 3)) * 1.15
          o.position.set(tank.x + Math.cos(a) * r, 0.2 + (n / 90) * 5.6, tank.z + Math.sin(a) * r)
          o.scale.setScalar(level > 0 ? 0.24 : 0.001)
          tint(c, C.data, 0.45 + rnd(i, 5) * 0.6)
        }}
      />
      <Label position={[7.8, 7.3, -1.5]} strong>Storage</Label>
    </Clickable>
  )
}

export function S01DataCollection() {
  const sources = useSimStore((s) => s.sources)
  const active = SOURCE_KEYS.filter((k) => sources[k]).length
  const toStore = useMemo(() => TANKS.map((t) => curveFrom([[1.8, 3.4, 0], [4, 5.5, t.z * 0.3], [t.x, 7.4, t.z], [t.x, 5, t.z]])), [])
  const rejected = useMemo(() => curveFrom([[1.6, 3.2, 0.3], [2, 3.6, 2.6], [2.4, 1.6, 4.4], [2.4, 0.3, 4.6]]), [])
  return (
    <group>
      {SOURCE_KEYS.map((k) => (
        <Pylon key={k} k={k} on={sources[k]} />
      ))}

      <Clickable id="compliance-gate" position={[1.6, 3.4, 0]}>
        <mesh rotation-y={Math.PI / 2}>
          <torusGeometry args={[1.9, 0.1, 10, 48]} />
          <meshBasicMaterial color={C.model} />
        </mesh>
        <mesh rotation-y={Math.PI / 2}>
          <circleGeometry args={[1.85, 40]} />
          <meshBasicMaterial color={C.model} transparent opacity={0.06} side={2} depthWrite={false} />
        </mesh>
        <Block size={[0.5, 1.6, 0.5]} color={C.model} position={[0, -2.6, 0]} />
      </Clickable>
      <Label position={[1.6, 5.7, 0.6]}>Licence and privacy check</Label>

      {active > 0 && (
        <>
          {toStore.map((c, i) => (
            <Flow key={i} curve={c} count={16} size={0.14} speed={0.16} offset={i * 0.3} />
          ))}
          <Flow curve={rejected} count={7} color={C.bad} size={0.15} speed={0.18} spread={0.12} />
        </>
      )}
      <Clickable id="rejected-docs" position={[2.4, 0.4, 4.6]}>
        <Block size={[2, 0.8, 1.6]} color={C.bad} />
      </Clickable>
      <Label position={[2.4, 1.2, 4.6]} size={12}>Rejected</Label>
      <Storage active={active} />
    </group>
  )
}
