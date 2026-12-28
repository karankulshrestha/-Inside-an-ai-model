import { useMemo } from 'react'
import * as THREE from 'three'
import { useSimStore, type FeedbackKey } from '../../store/useSimStore'
import { Ball, Block, C, Clickable, curveFrom, Flow, Frame, Label, Rotator, Tube } from '../primitives'

const INPUTS: { k: FeedbackKey; label: string; p: [number, number, number] }[] = [
  { k: 'users', label: 'User feedback', p: [-11.5, 6.6, 0] },
  { k: 'evals', label: 'Failed tests', p: [-12, 2.2, 2.4] },
  { k: 'data', label: 'New data', p: [-7.8, 0.9, 4.4] },
  { k: 'research', label: 'Research', p: [-7.6, 8.9, -1.6] },
]
const VERSIONS = [0, 1, 2, 3]

export function S14Improvement() {
  const fb = useSimStore((s) => s.feedback)
  const on = Object.values(fb).filter(Boolean).length
  const curves = useMemo(() => INPUTS.map((i) => curveFrom([i.p, [(i.p[0] - 3.6) / 2 - 0.6, (i.p[1] + 4.4) / 2 + 0.6, i.p[2] / 2], [-3.6, 4.4, 0]])), [])
  const loop = useMemo(() => curveFrom([[12, 8.6, -2.5], [10, 11.6, -5], [0, 12.6, -7], [-9, 11.2, -5], [-13, 7, -2], [-11.5, 6.6, 0]]), [])
  const train = useMemo(() => curveFrom([[-2, 4.4, 0], [0, 4, 0.8], [2, 3.4, 1]]), [])
  const steps = useMemo(() => VERSIONS.map((v) => new THREE.Vector3(2.9 + v * 2.9, 2.6 + v * 1.65, 1 - v)), [])
  const climb = useMemo(() => curveFrom(steps.map((s) => [s.x, s.y, s.z] as [number, number, number])), [steps])
  return (
    <group>
      {INPUTS.map((s, i) => (
        <group key={s.k}>
          <Clickable id={`fb-${s.k}`} position={s.p}>
            <Block size={[1.5, 1.2, 1.2]} color={s.k === 'evals' ? C.bad : C.data} dim={!fb[s.k]} />
          </Clickable>
          <Label position={[s.p[0], s.p[1] + 1.15, s.p[2]]} dim={!fb[s.k]}>{s.label}</Label>
          {fb[s.k] && (
            <>
              <Tube curve={curves[i]} />
              <Flow curve={curves[i]} count={12} color={s.k === 'evals' ? C.bad : C.data} speed={0.16} />
            </>
          )}
        </group>
      ))}

      <Clickable id="training-run" position={[-2.8, 4.4, 0]}>
        <Rotator speed={0.8} axis="z">
          <mesh>
            <torusGeometry args={[1.6, 0.05, 8, 48, 5.2]} />
            <meshBasicMaterial color={C.model} />
          </mesh>
        </Rotator>
        <Ball r={0.9} color={on ? C.model : C.grey} />
      </Clickable>
      <Label position={[-2.8, 6.6, 0]} strong>New training run</Label>
      {on > 0 && <Flow curve={train} count={12} color={C.model} size={0.15} speed={0.12 + on * 0.05} />}

      <Tube curve={climb} radius={0.04} />
      {steps.map((p, v) => {
        const latest = v === 3
        const r = 0.7 + v * 0.22
        return (
          <group key={v} position={p}>
            <Clickable id={latest ? 'next-version' : 'frozen-model'}>
              <Ball r={r} color={latest ? C.model : 0x2b6e60} />
              {!latest && <Frame size={[r * 2.4, r * 2.4, r * 2.4]} />}
            </Clickable>
            <Label position={[0, latest ? r + 0.7 : -r - 0.75, 0.6]} strong={latest}>{latest ? 'Next version' : `Version ${v + 1}`}</Label>
          </group>
        )
      })}

      {/* the lifecycle closes: usage of the newest version becomes the next round of feedback */}
      <Clickable id="lifecycle-loop">
        <Tube curve={loop} radius={0.04} segments={90} />
      </Clickable>
      <Flow curve={loop} count={24} spread={0} speed={0.05} />
      <Label position={[7.6, 12.6, -5.6]}>People use it and the loop starts again</Label>
    </group>
  )
}
