import * as THREE from 'three'
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { STAGES } from '../config/stages'
import { dirToWorld, STATION_RADIUS, stationTransform } from '../config/layout'
import { COLOR } from '../config/colors'
import { useStore } from '../store/useStore'
import { mapLabelEls, simClock } from '../lib/state'
import { CameraRig } from './CameraRig'
import { LabelSpacing } from './primitives'
import { SCENES } from './stages'

/** Advances the shared simulation clock while playing. */
function SimulationClock() {
  useFrame((_, dt) => {
    const s = useStore.getState()
    if (s.playing) simClock.t += Math.min(dt, 0.1) * s.speed
  })
  return null
}

/** The map: one thin ring and fourteen plain markers. The names are DOM buttons in the UI layer. */
function MapMarkers() {
  const v = useMemo(() => new THREE.Vector3(), [])
  const current = useStore((s) => s.stage)
  useFrame(({ camera, size }) => {
    STAGES.forEach((_, i) => {
      const el = mapLabelEls[i]
      if (!el) return
      const t = stationTransform(i)
      v.set(t.pos[0], 0, t.pos[2]).project(camera)
      el.style.transform = `translate(-50%, 12px) translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px)`
      el.style.opacity = '1'
    })
  })
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2}>
        <ringGeometry args={[STATION_RADIUS - 0.35, STATION_RADIUS + 0.35, 180]} />
        <meshBasicMaterial color="#4a4a4a" fog={false} />
      </mesh>
      {STAGES.map((s, i) => (
        <mesh key={s.id} position={stationTransform(i).pos} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[4, 40]} />
          <meshBasicMaterial color={i === current ? COLOR.model : '#cfcfcf'} fog={false} depthTest={false} />
        </mesh>
      ))}
    </group>
  )
}

/** Plain dark floor under a station. */
function Platform() {
  return (
    <group rotation-x={-Math.PI / 2} position-y={-0.05}>
      <mesh>
        <circleGeometry args={[21, 96]} />
        <meshBasicMaterial color="#11151c" />
      </mesh>
      <mesh position-z={0.01}>
        <ringGeometry args={[20.92, 21, 128]} />
        <meshBasicMaterial color="#2c3440" />
      </mesh>
    </group>
  )
}

function Stations() {
  const nearby = useStore((s) => s.nearby)
  return (
    <>
      {nearby.map((i) => {
        const Scene = SCENES[i]
        const t = stationTransform(i)
        return (
          <group key={i} position={t.pos} rotation-y={t.rotY}>
            <Platform />
            <Scene />
          </group>
        )
      })}
    </>
  )
}

/** Key light from the viewer's upper left. Only its direction matters, so it aims at the origin. */
function Lights() {
  const stage = useStore((s) => s.stage)
  return (
    <>
      <ambientLight intensity={1.5} />
      <directionalLight position={dirToWorld(stage, [-14, 26, 22])} intensity={2.1} />
    </>
  )
}

export function World() {
  const map = useStore((s) => s.view === 'map')
  return (
    <>
      <color attach="background" args={[COLOR.page]} />
      <fog attach="fog" args={[COLOR.page, 50, 240]} />
      <Lights />
      {map ? <MapMarkers /> : <Stations />}
      <SimulationClock />
      <CameraRig />
      <LabelSpacing />
    </>
  )
}
