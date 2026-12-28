import { useEffect } from 'react'
import { getContent } from '../data/content'
import { goToStage, isLastStep, nextStep, toggleMap } from '../lib/navigate'
import { getStore, openGlossary, resetView, setStore, useStore } from '../store/useStore'

export function useKeyboard() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      const type = el.tagName === 'INPUT' ? (el as HTMLInputElement).type : ''
      const typing = el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || type === 'text'
      const s = getStore()
      if (!s.started || e.ctrlKey || e.metaKey || e.altKey || (typing && e.code !== 'Escape')) return
      if (type === 'range' && e.code.startsWith('Arrow')) return // sliders own the arrow keys
      if (s.glossaryOpen && e.code !== 'Escape') return
      switch (e.code) {
        case 'Space':
          if (el.tagName === 'BUTTON' || type === 'checkbox') return // Space presses the focused control
          e.preventDefault()
          setStore({ playing: !s.playing })
          break
        case 'ArrowRight':
          if (s.view === 'scene') goToStage(s.stage + 1)
          break
        case 'ArrowLeft':
          if (s.view === 'scene') goToStage(s.stage - 1)
          break
        case 'Escape':
          if (s.glossaryOpen || s.listOpen) setStore({ glossaryOpen: false, listOpen: false })
          else if (s.selected) setStore({ selected: null })
          else if (s.view === 'map') toggleMap()
          break
        case 'KeyN':
          setStore({ notesOpen: !s.notesOpen, selected: null })
          break
        case 'KeyV':
          resetView()
          break
        case 'KeyM':
          toggleMap()
          break
        case 'KeyG':
          e.preventDefault() // otherwise the g is typed into the search field
          openGlossary()
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

export function useCursor() {
  const hovered = useStore((s) => s.hoveredId)
  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : ''
  }, [hovered])
}

/** Optional automatic tour: turns the page after enough time to read it. */
export function useTour() {
  const { tour, playing, stage, beat, speed, selected, tab, glossaryOpen, listOpen, view, started } = useStore()
  useEffect(() => {
    if (!started || !tour || !playing || selected || glossaryOpen || listOpen || tab === 'try' || view === 'map') return
    const words = getContent(stage).beats[beat].beginner.split(' ').length
    const timer = setTimeout(
      () => {
        if (isLastStep(stage, beat)) setStore({ tour: false })
        else nextStep()
      },
      ((words / 3 + 4) * 1000) / speed,
    )
    return () => clearTimeout(timer)
  }, [tour, playing, stage, beat, speed, selected, tab, glossaryOpen, listOpen, view, started])
}
