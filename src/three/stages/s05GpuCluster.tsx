import { useMemo } from 'react'
import * as THREE from 'three'
import { useSimStore, type ParallelKind } from '../../store/useSimStore'
import { Beams, Block, C, Clickable, ease, Frame, Label, rnd, Swarm, tint } from '../primitives'

const RACKS: [number, number][] = []
for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) RACKS.push([-13 + c * 2.35 + (c > 5 ? 0.8 : 0), -8 - r * 2.7])

function RackField() {
  return (
    <Clickable id="rack">
      <Swarm
        count={RACKS.length}
        update={(i, o, c) => {
          o.position.set(RACKS[i][0], 2.4, RACKS[i][1])
          o.scale.set(1.5, 4.6, 1.5)
          tint(c, C.mid, 0.2)
        }}
      />
      <Swarm
        count={RACKS.length * 8}
        update={(i, o, c, t) => {
          const [x, z] = RACKS[Math.floor(i / 8)]
          o.position.set(x, 0.6 + (i % 8) * 0.52, z + 0.76)
          o.scale.set(1.3, 0.05, 0.04)
          tint(c, C.data, rnd(i, Math.floor(t * 1.5 + rnd(i, 4) * 5)) > 0.4 ? 0.7 : 0.2)
        }}
      />
    </Clickable>
  )
}

const GPU_POS: [number, number, number][] = Array.from({ length: 8 }, (_, i) => [-10.2 + (i % 4) * 2.3, 1.3, i < 4 ? -0.6 : 2.2])

function ServerNode() {
  const links = useMemo(() => {
    const p: [THREE.Vector3, THREE.Vector3][] = []
    for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) p.push([new THREE.Vector3(...GPU_POS[i]).setY(2), new THREE.Vector3(...GPU_POS[j]).setY(2)])
    return p
  }, [])
  return (
    <group>
      <Block size={[10.6, 0.3, 5.6]} position={[-6.7, 0.35, 0.8]} color={C.grey} />
      {GPU_POS.map((p, i) => (
        <Clickable key={i} id="gpu" position={p}>
          <Block size={[1.7, 0.7, 1.7]} />
          <Block size={[0.7, 0.25, 0.7]} position={[0, 0.47, 0]} color={C.white} />
          {[-0.62, 0.62].map((x) => (
            <Block key={x} size={[0.25, 0.3, 1.3]} position={[x, 0.45, 0]} color={C.light} />
          ))}
        </Clickable>
      ))}
      <Clickable id="nvlink">
        <Beams pairs={links} color={C.grey} width={0.03} />
        <Swarm
          shape="sphere"
          count={56}
          update={(i, o, c, t) => {
            const [a, b] = links[i % links.length]
            const u = (t * 0.9 + rnd(i, 5)) % 1
            o.position.copy(i > 27 ? b : a).lerp(i > 27 ? a : b, u)
            o.scale.setScalar(0.16)
            c.setHex(C.data)
          }}
        />
      </Clickable>
      <Label position={[-6.7, 3.6, 0.8]} strong>One server with 8 GPUs</Label>
    </group>
  )
}

const DEV_X = [2.6, 5.6, 8.6, 11.6]
const MODES: Record<ParallelKind, { title: string; sub: string }> = {
  data: { title: 'Data parallelism', sub: 'Every GPU has the full model and its own data' },
  tensor: { title: 'Tensor parallelism', sub: 'Every GPU holds a slice of every layer' },
  pipeline: { title: 'Pipeline parallelism', sub: 'Every GPU holds a few whole layers' },
  expert: { title: 'Expert parallelism', sub: 'Tokens travel to the GPU that holds their expert' },
}
const LAYER_SHADE = [0.95, 0.65, 0.4, 0.22]

/** Four devices holding a 4-layer toy model; the split and the traffic follow the selected mode. */
function ParallelDemo() {
  const kind = useSimStore((s) => s.parallel)
  return (
    <Clickable id="parallelism">
      {DEV_X.map((x, d) => (
        <group key={x}>
          <Frame size={[2.3, 4.2, 1.6]} position={[x, 2.4, 1]} />
          <Label position={[x, 0.05, 2]} size={12}>{`GPU ${d + 1}`}</Label>
        </group>
      ))}
      <Swarm
        key={kind}
        count={64}
        update={(i, o, c, t) => {
          const d = i % 4
          const layer = Math.floor(i / 4) % 4
          const slice = Math.floor(i / 16)
          const y = 1 + layer * 0.92
          tint(c, C.model, LAYER_SHADE[layer])
          let vis = true
          let x = DEV_X[d] - 0.68 + slice * 0.45
          let w = 0.4
          if (kind === 'tensor') {
            vis = slice === d
            x = DEV_X[d]
            w = 0.5
          } else if (kind === 'pipeline') vis = layer === d
          else if (kind === 'expert') {
            const holds = (layer * 4 + slice) % 4 === d
            vis = holds
            w = 0.55
            x = DEV_X[d]
            tint(c, C.model, 0.7)
          }
          o.position.set(x, kind === 'pipeline' ? 2.4 : y, 1)
          o.scale.set(w, kind === 'pipeline' ? 2.4 : 0.62, 0.9)
          if (kind === 'pipeline') {
            const k = (t * 0.8) % 4
            tint(c, C.model, Math.floor(k) === d ? 1.1 : 0.35)
          }
          if (!vis) o.scale.setScalar(0.001)
        }}
      />
      <Swarm
        key={`${kind}-traffic`}
        shape="sphere"
        count={36}
        update={(i, o, c, t) => {
          const u = (t * 0.45 + rnd(i, 8)) % 1
          const d = i % 4
          o.scale.setScalar(0.2)
          c.setHex(C.data)
          if (kind === 'data') {
            // gradients rise to the all-reduce bar, averages come back down
            const up = u < 0.5
            const k = ease(up ? u * 2 : (u - 0.5) * 2)
            o.position.set(DEV_X[d] + (up ? -0.4 : 0.4), up ? 4.6 + k * 1.2 : 5.8 - k * 1.2, 1 + (rnd(i, 3) - 0.5))
            c.setHex(up ? C.data : C.model)
          } else if (kind === 'tensor') {
            const e = (d + 1) % 4
            o.position.set(DEV_X[d] + (DEV_X[e] - DEV_X[d]) * u, 1 + (i % 4) * 0.92, 1.9)
          } else if (kind === 'pipeline') {
            o.position.set(DEV_X[0] - 1.6 + u * 12.4, 2.4 + (rnd(i, 2) - 0.5) * 1.2, 2)
          } else {
            const e = Math.floor(rnd(i, 13 + Math.floor(t * 0.45 + rnd(i, 8))) * 4)
            o.position.set(DEV_X[d] + (DEV_X[e] - DEV_X[d]) * ease(u), 4.7 + Math.sin(u * Math.PI) * (0.5 + Math.abs(e - d) * 0.45), 1)
          }
        }}
      />
      {kind === 'data' && <Block size={[11.2, 0.25, 0.8]} position={[7.1, 6, 1]} color={C.light} />}
      <Label position={[7.1, 7.4, 1]} size={14} strong>{MODES[kind].title}</Label>
      <Label position={[7.1, 6.65, 1]} dim>{MODES[kind].sub}</Label>
    </Clickable>
  )
}

export function S05GpuCluster() {
  return (
    <group>
      <RackField />
      <Label position={[-7, 6.6, -9]}>256 servers, 2,048 GPUs in total</Label>
      <ServerNode />
      <ParallelDemo />
    </group>
  )
}
