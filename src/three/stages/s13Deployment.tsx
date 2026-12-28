import { useCallback, useMemo } from 'react'
import * as THREE from 'three'
import { MAX_SERVERS, RPS_PER_SERVER, serversFor } from '../../lib/estimates'
import { useSimStore } from '../../store/useSimStore'
import { COLOR } from '../../config/colors'
import { Ball, Beams, Block, C, Clickable, curveFrom, Flow, ink, Label, rnd, Rotator, Screen, Swarm, Tube, type Draw } from '../primitives'

const GR = 3.6
const ll = (lat: number, lon: number, r = GR) => {
  const a = THREE.MathUtils.degToRad(lat)
  const b = THREE.MathUtils.degToRad(lon)
  return new THREE.Vector3(Math.cos(a) * Math.sin(b) * r, Math.sin(a) * r, Math.cos(a) * Math.cos(b) * r)
}
const REGIONS = [ll(39, -77), ll(45, -120), ll(50, 9), ll(1, 104), ll(35, 139), ll(-23, -46), ll(19, 73), ll(-33, 151)]
class Arc extends THREE.Curve<THREE.Vector3> {
  constructor(
    public a: THREE.Vector3,
    public b: THREE.Vector3,
  ) {
    super()
  }
  getPoint(u: number, v = new THREE.Vector3()) {
    return v.copy(this.a).lerp(this.b, u).normalize().multiplyScalar(GR * (1 + 0.28 * Math.sin(u * Math.PI)))
  }
}

function Globe() {
  const arcs = useMemo(() => [[0, 2], [2, 6], [6, 3], [3, 4], [4, 1], [1, 0], [0, 5], [3, 7]].map(([a, b]) => new Arc(REGIONS[a], REGIONS[b])), [])
  return (
    <Clickable id="regions" position={[-8.6, 5.6, -1]}>
      <Rotator speed={0.12}>
        <mesh>
          <sphereGeometry args={[GR * 0.985, 40, 28]} />
          <meshLambertMaterial color="#2a3342" />
        </mesh>
        <Swarm
          shape="sphere"
          count={REGIONS.length}
          update={(i, o) => {
            o.position.copy(REGIONS[i])
            o.scale.setScalar(0.34)
          }}
        />
        {arcs.map((a, i) => (
          <group key={i}>
            <Tube curve={a} color={C.grey} />
            <Flow curve={a} count={5} size={0.09} speed={0.25} spread={0} offset={i * 0.13} />
          </group>
        ))}
      </Rotator>
    </Clickable>
  )
}

const slot = (i: number): [number, number, number] => [5.6 + (i % 4) * 2.1, 0.9 + Math.floor(i / 8) * 2.1, 1.2 - (Math.floor(i / 4) % 2) * 2.4]

export function S13Deployment() {
  const rps = useSimStore((s) => s.deployRps)
  const mode = useSimStore((s) => s.deployMode)
  const local = mode === 'local'
  const n = local ? 1 : serversFor(rps)
  const load = Math.min(1, rps / (n * RPS_PER_SERVER))
  const fan = useMemo(() => Array.from({ length: n }, (_, i) => [new THREE.Vector3(1.9, 3, 0), new THREE.Vector3(slot(i)[0] - 0.8, slot(i)[1], slot(i)[2])] as [THREE.Vector3, THREE.Vector3]), [n])
  const inC = useMemo(() => curveFrom([[-5.2, 5, 0], [-4, 4.4, 0.4], [-2.4, 3, 0]]), [])
  const midC = useMemo(() => curveFrom([[-2.4, 3, 0], [0, 3.2, 0], [1.9, 3, 0]]), [])
  const monitor = useCallback<Draw>(
    (ctx, w, h, t) => {
      ink(ctx, 'Monitoring', 18, 24, 19, '#ffffff')
      ink(ctx, 'example', w - 14, 24, 14, '#8a8a8a', 'right')
      const hot = load > 0.9 ? 1.9 : 1
      const rows: [string, string, number][] = [
        ['First word after', `${(0.35 * hot).toFixed(2)} s`, 0.3 * hot],
        ['Load', `${Math.round(load * 100)}%`, load * 0.8],
        ['Servers', `${n}`, n / MAX_SERVERS],
      ]
      rows.forEach(([k, v, lvl], r) => {
        const y = 52 + r * ((h - 60) / 3)
        ink(ctx, k, 18, y + 12, 16, '#9a9a9a')
        ink(ctx, v, 18, y + 38, 23, '#ffffff')
        ctx.strokeStyle = load > 0.9 && r < 2 ? COLOR.bad : r === 2 ? COLOR.model : COLOR.data
        ctx.lineWidth = 2
        ctx.beginPath()
        for (let i = 0; i <= 60; i++) {
          const noise = (rnd(i + Math.floor(t * 4), r + 2) - 0.5) * 0.18
          const yy = y + 48 - Math.max(0.03, Math.min(1, lvl + noise)) * 42
          const x = w * 0.38 + (i / 60) * (w * 0.58)
          if (i) ctx.lineTo(x, yy)
          else ctx.moveTo(x, yy)
        }
        ctx.stroke()
      })
    },
    [n, load],
  )
  return (
    <group>
      <Globe />
      <Label position={[-8.6, 10, -1]} strong>Users around the world</Label>
      <Tube curve={inC} />
      <Flow curve={inC} count={12} size={0.12} speed={0.25} />

      <Clickable id="gateway" position={[-2.4, 3, 0]}>
        <Block size={[0.5, 3, 2.4]} dim={local} />
      </Clickable>
      <Label position={[-2.4, 5, 0]}>Gateway</Label>
      <Flow curve={midC} count={10} size={0.12} speed={0.3} />
      <Clickable id="load-balancer" position={[1.9, 3, 0]}>
        <Ball r={0.75} color={C.light} />
      </Clickable>
      <Label position={[1.9, 4.6, 0]}>Load balancer</Label>
      <Beams pairs={fan} color={C.dark} />
      <Swarm
        shape="sphere"
        count={40}
        update={(i, o, c, t) => {
          const u = (t * 0.7 + rnd(i, 1)) % 1
          const s = Math.floor(rnd(i, 7 + Math.floor(t * 0.7 + rnd(i, 1))) * n) % n
          o.position.copy(fan[s][0]).lerp(fan[s][1], u)
          o.scale.setScalar(i < 6 + load * 34 ? 0.16 : 0.001)
          c.setHex(C.data)
        }}
      />
      <Clickable id="inference-cluster">
        {Array.from({ length: MAX_SERVERS }, (_, i) => (
          <Block key={i} size={[1.5, 1.5, 1.7]} position={slot(i)} color={C.model} dim={i >= n} />
        ))}
        <Swarm
          count={MAX_SERVERS * 5}
          update={(i, o, c, t) => {
            const s = Math.floor(i / 5)
            const [x, y, z] = slot(s)
            o.position.set(x - 0.5 + (i % 5) * 0.25, y + 0.45, z + 0.87)
            o.scale.setScalar(s < n ? 0.12 : 0.001)
            c.setHex((i % 5) / 5 < load && rnd(i, Math.floor(t * 2)) > 0.2 ? C.model : C.dark)
          }}
        />
      </Clickable>
      <Label position={[8.8, 4.7, 0]} strong>{local ? 'One machine of your own' : `${n} of ${MAX_SERVERS} servers running`}</Label>
      <Clickable id="monitoring">
        <Screen size={[6, 4]} position={[9.4, 7.4, -3]} rotation={[0, -0.25, 0]} draw={monitor} />
      </Clickable>
    </group>
  )
}
