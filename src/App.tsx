import { lazy, Suspense, useEffect } from 'react'
import { setStore, useStore } from './store/useStore'
import { UIOverlay } from './ui/UIOverlay'
import { Welcome } from './ui/Welcome'

// three.js is by far the largest download: let the first page appear before it arrives
const Experience = lazy(() => import('./three/Experience').then((m) => ({ default: m.Experience })))

function useEnvironment() {
  useEffect(() => {
    let no3d = false
    try {
      no3d = !document.createElement('canvas').getContext('webgl2')
    } catch {
      no3d = true
    }
    const small = window.matchMedia('(max-width: 768px), (pointer: coarse)')
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setStore({ no3d, isMobile: small.matches, calm: calm.matches })
    update()
    small.addEventListener('change', update)
    calm.addEventListener('change', update)
    return () => {
      small.removeEventListener('change', update)
      calm.removeEventListener('change', update)
    }
  }, [])
}

export default function App() {
  const no3d = useStore((s) => s.no3d)
  useEnvironment()
  return (
    <>
      {!no3d && (
        <Suspense fallback={null}>
          <Experience />
        </Suspense>
      )}
      <UIOverlay />
      <Welcome />
    </>
  )
}
