import { useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { R1_SCORES } from '../../data/students'
import { simClock } from '../../lib/state'
import { Ball, Block, C, Clickable, Column, ease, Label, rnd, Swarm } from '../primitives'

function BenchBars() {
  const refs = useRef<(THREE.Group | null)[]>([])
  useFrame(() => {
    refs.current.forEach((g, i) => {
      if (g) g.scale.y = Math.max(0.001, ease((simClock.t % 24) * 0.7 - i * 0.3))
    })
  })
  return (
    <Clickable id="benchmarks">
      {R1_SCORES.map((s, i) => {
        const x = -12.4 + i * 1.75
        return (
          <group key={s.name} position={[x, 0, -1]}>
            <group position={[0, 0.2, 0]} ref={(g) => { refs.current[i] = g }}>
              <Column width={0.84} height={(6 * s.v) / 100} color={C.model} />
            </group>
            <Label position={[0, 0.2 + 0.06 * s.v + 0.5, 0.5]} strong>{s.v.toFixed(1)}</Label>
            <Label position={[0, i % 2 ? -0.7 : -0.15, 0.9]} size={11} dim>{s.name}</Label>
          </group>
        )
      })}
    </Clickable>
  )
}

const SHIELD_R = 2.5
export function S10Evaluation() {
  const scan = useRef<THREE.Group>(null)
  useFrame(() => {
    if (scan.current) scan.current.position.y = Math.sin(simClock.t * 0.9) * 1.7
  })
  return (
    <group>
      <BenchBars />
      <Label position={[-8, 7.6, -1]} strong>DeepSeek-R1 test scores (%)</Label>

      <Clickable id="model-under-test" position={[0.6, 3.6, 0]}>
        <Ball r={1.4} color={C.model} />
        <group ref={scan}>
          <mesh rotation-x={Math.PI / 2}>
            <torusGeometry args={[2.1, 0.03, 6, 64]} />
            <meshBasicMaterial color={C.white} />
          </mesh>
        </group>
      </Clickable>
      <Label position={[0.6, 6.6, 0]}>The model</Label>

      {/* attack prompts bounce off the shield; a few get through */}
      <Clickable id="safety-shield" position={[6.4, 3.4, 0]}>
        <mesh>
          <sphereGeometry args={[SHIELD_R, 40, 28]} />
          <meshLambertMaterial color={C.white} transparent opacity={0.16} depthWrite={false} />
        </mesh>
        <Ball r={0.7} color={C.model} />
        <Swarm
          shape="sphere"
          count={34}
          update={(i, o, c, t) => {
            const raw = t * 0.22 + rnd(i, 1)
            const u = raw % 1
            const gen = Math.floor(raw)
            const leak = rnd(i, gen + 60) > 0.93
            const th = rnd(i, gen + 3) * 6.28
            const ph = Math.acos(rnd(i, gen + 4) * 1.6 - 0.8)
            const reach = u < 0.55 ? 6 - (6 - SHIELD_R) * (u / 0.55) : leak ? SHIELD_R * (1 - (u - 0.55) / 0.45) : SHIELD_R + (u - 0.55) * 5
            o.position.set(Math.sin(ph) * Math.cos(th) * reach, Math.cos(ph) * reach * 0.8, Math.sin(ph) * Math.sin(th) * reach)
            o.scale.setScalar(u > 0.55 && !leak ? 0.2 * (1 - (u - 0.55) / 0.45) + 0.001 : 0.2)
            c.setHex(u > 0.55 && !leak ? C.mid : C.bad)
          }}
        />
      </Clickable>
      <Label position={[6.4, 6.9, 0]} strong>Safety tests</Label>

      <Clickable id="contamination" position={[11.8, 3.2, -1]}>
        {[
          [-0.75, C.data],
          [0.75, C.bad],
        ].map(([x, col]) => (
          <mesh key={x} position={[x, 0, 0]}>
            <sphereGeometry args={[1.35, 40, 28]} />
            <meshLambertMaterial color={col} transparent opacity={0.45} depthWrite={false} />
          </mesh>
        ))}
      </Clickable>
      <Label position={[10.6, 5.1, -1]} size={12}>Training data</Label>
      <Label position={[13, 1.4, -1]} size={12}>Test questions</Label>
      <Label position={[11.8, 0.3, -1]} strong>Leaked questions</Label>

      <Clickable id="human-eval" position={[2.6, 0.6, 5]}>
        {[-1.6, 0, 1.6].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <Ball position={[0, 0.95, 0]} r={0.3} color={C.light} />
            <Block size={[0.7, 0.8, 0.4]} position={[0, 0.2, 0]} color={C.light} />
          </group>
        ))}
      </Clickable>
      <Label position={[2.6, 2.1, 5]} size={12}>People</Label>
    </group>
  )
}
