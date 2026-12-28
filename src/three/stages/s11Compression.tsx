import { useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useSimStore, type Precision } from '../../store/useSimStore'
import { fmtGB, offloadEstimate, weightsGB } from '../../lib/estimates'
import { simClock } from '../../lib/state'
import { Block, C, Clickable, Frame, Label, rnd, Swarm, tint } from '../primitives'

const N = 9
/** number of distinct levels drawn for each precision (visual only) */
const LEVELS: Record<Precision, number> = { fp32: 256, bf16: 64, fp16: 64, fp8: 12, int4: 4 }
const SCALE: Record<Precision, number> = { fp32: 1, bf16: 0.84, fp16: 0.84, fp8: 0.7, int4: 0.56 }

function WeightCube() {
  const precision = useSimStore((s) => s.precision)
  const sparsity = useSimStore((s) => s.sparsity)
  const size = useRef(1)
  const top = useRef<THREE.Group>(null)
  const bot = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    size.current += (SCALE[precision] - size.current) * (1 - Math.exp(-dt * 3))
    const y = 2.55 * size.current + 0.25 + Math.sin(simClock.t * 1.4) * 0.06
    if (top.current) top.current.position.y = y
    if (bot.current) bot.current.position.y = -y
  })
  return (
    <Clickable id="weights" position={[-5, 3.7, 0]}>
      <Swarm
        count={N * N * N}
        update={(i, o, c) => {
          const s = size.current
          const p = 0.56 * s
          const x = i % N
          const y = Math.floor(i / N) % N
          const z = Math.floor(i / (N * N))
          const raw = rnd(i, 7)
          const q = Math.round(raw * (LEVELS[precision] - 1)) / (LEVELS[precision] - 1)
          const pruned = rnd(i, 17) < sparsity
          o.position.set((x - 4) * p, (y - 4) * p, (z - 4) * p)
          o.scale.setScalar(pruned ? 0.03 : 0.4 * s)
          tint(c, C.model, 0.06 + q * 1.15)
        }}
      />
      <group ref={top}>
        <Block size={[6, 0.35, 6]} />
        <Block size={[0.7, 1.6, 0.7]} position={[0, 0.95, 0]} />
      </group>
      <group ref={bot}>
        <Block size={[6, 0.35, 6]} />
      </group>
    </Clickable>
  )
}

const TIER = [
  { id: 'tier-hbm', label: 'GPU memory', x: 3.2, w: 2.3, sub: 'very fast' },
  { id: 'tier-ram', label: 'Computer memory', x: 6.9, w: 2.9, sub: 'slow' },
  { id: 'tier-ssd', label: 'Disk', x: 11, w: 3.3, sub: 'very slow' },
]

export function S11Compression() {
  const { precision, paramsB, vram, sparsity } = useSimStore()
  const gb = weightsGB(paramsB, precision, sparsity)
  const e = offloadEstimate(gb, vram)
  const parts = [e.inGpu, e.inRam, e.onSsd]
  const fill = [e.inGpu / vram, e.inRam / 512, Math.min(1, e.onSsd / 2000)]
  return (
    <group>
      <WeightCube />
      <Label position={[-5, 9, 0]} size={14} strong>{`${precision.toUpperCase()}: ${fmtGB(gb)}`}</Label>
      <Label position={[-5, -0.4, 2.8]} dim size={12}>{`${paramsB} billion weights`}</Label>

      {TIER.map((t, i) => (
        <group key={t.id}>
          <Clickable id={t.id} position={[t.x, 2.6, 0]}>
            <Frame size={[t.w, 5, 2.4]} thick={0.05} />
            <Swarm
              count={5 * 4 * 16}
              update={(k, o, c, time) => {
                const row = Math.floor(k / 20)
                const on = (row + 0.5) / 16 <= fill[i]
                o.position.set(((k % 5) - 2) * (t.w / 5.6), -2.25 + row * 0.3, ((Math.floor(k / 5) % 4) - 1.5) * 0.52)
                o.scale.setScalar(on ? 0.2 : 0.001)
                tint(c, C.model, 0.7 + 0.3 * Math.sin(time * (i === 0 ? 4 : i === 1 ? 1.5 : 0.5) + row))
              }}
            />
          </Clickable>
          <Label position={[t.x, 5.9, 0]} strong>{t.label}</Label>
          <Label position={[t.x, -0.35, 1.5]} dim={parts[i] <= 0}>{parts[i] > 0 ? fmtGB(parts[i]) : 'empty'}</Label>
          <Label position={[t.x, -1.0, 1.5]} dim size={12}>{t.sub}</Label>
        </group>
      ))}
      {/* weights travelling back to the GPU for every token */}
      <Swarm
        shape="sphere"
        count={20}
        update={(i, o, c, t) => {
          const from = i % 2 ? 1 : 2
          const u = (t * (from === 1 ? 0.5 : 0.16) + rnd(i, 4)) % 1
          const a = TIER[from].x
          o.position.set(a + (TIER[0].x - a) * u, 5.3 + Math.sin(u * Math.PI) * (from === 1 ? 1.4 : 2.4), 1)
          o.scale.setScalar(parts[from] > 0 ? 0.2 : 0.001)
          c.setHex(C.model)
        }}
      />
    </group>
  )
}
