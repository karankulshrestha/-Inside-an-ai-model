import { Canvas } from '@react-three/fiber'
import { useStore } from '../store/useStore'
import { World } from './World'

export function Experience() {
  const isMobile = useStore((s) => s.isMobile)
  const started = useStore((s) => s.started)
  return (
    <div className="fixed inset-0">
      <Canvas
        flat
        frameloop={started ? 'always' : 'demand'}
        dpr={isMobile ? [1, 1.5] : [1, 2]}
        gl={{ antialias: true, stencil: false, powerPreference: 'high-performance' }}
        camera={{ fov: 38, near: 0.5, far: 3000 }}
        style={{ touchAction: 'none' }}
      >
        <World />
      </Canvas>
    </div>
  )
}
