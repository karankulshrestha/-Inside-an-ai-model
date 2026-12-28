import { useMemo } from 'react'
import { STUDENTS, TEACHER_AIME } from '../../data/students'
import { useSimStore } from '../../store/useSimStore'
import { Ball, C, Clickable, curveFrom, Label, rnd, Swarm, Tube, tint } from '../primitives'

const radius = (b: number) => 0.34 + Math.cbrt(b) * 0.26
const X = [2.9, 4.5, 6.2, 8, 10.1, 12.8]

const IDLE = 0x2b6e60 // the same green, darker

export function S09Distillation() {
  const sel = useSimStore((s) => s.student)
  const idx = Math.max(0, STUDENTS.findIndex((s) => s.b === sel))
  const curve = useMemo(() => curveFrom([[-5, 5.4, 0.8], [-1.5, 7.4, 1.6], [X[idx] - 1.4, 6.6, 1.4], [X[idx], 1.4 + radius(sel) * 2, 0]]), [idx, sel])
  return (
    <group>
      <Clickable id="teacher" position={[-8, 5, 0]}>
        <Ball r={3.3} color={C.model} />
      </Clickable>
      <Label position={[-8, 9.4, 0]} size={14} strong>Teacher: DeepSeek-R1</Label>

      {/* reasoning traces: long strips of thought ending in an answer */}
      <Clickable id="reasoning-traces">
        <Tube curve={curve} />
        <Swarm
          count={120}
          update={(i, o, c, t) => {
            const strip = Math.floor(i / 8)
            const k = i % 8
            const u = (strip / 15 + t * 0.06 + k * 0.0075) % 1
            curve.getPoint(u, o.position)
            o.position.y += (rnd(strip, 2) - 0.5) * 0.9
            o.position.z += (rnd(strip, 3) - 0.5) * 0.9
            const s = Math.min(1, Math.sin(u * Math.PI) * 3)
            o.scale.set(0.14 * s + 0.001, 0.26 * s + 0.001, 0.14 * s + 0.001)
            tint(c, k === 7 ? C.white : C.data, k === 7 ? 1 : 0.8)
          }}
        />
      </Clickable>
      <Label position={[-1.6, 8.7, 1.5]}>Worked solutions</Label>

      {STUDENTS.map((st, i) => {
        const r = radius(st.b)
        const on = st.b === sel
        return (
          <Clickable key={st.b} id="student" position={[X[i], 0, 0]}>
            <Ball position={[0, 1.2 + r, 0]} r={r} color={on ? C.model : IDLE} />
            <Label position={[0, 1.7 + r * 2, 0]} strong={on} dim={!on} tone={on ? 'model' : undefined} size={14}>{`${st.b}B`}</Label>
            <Label position={[0, 0.6, 0.6]} strong={on} dim={!on} tone={on ? 'model' : undefined}>{`${st.aime.toFixed(1)}%`}</Label>
          </Clickable>
        )
      })}
      <Label position={[7.8, -0.5, 1]} dim>{`Scores in a maths exam. Teacher: ${TEACHER_AIME}%`}</Label>
    </group>
  )
}
