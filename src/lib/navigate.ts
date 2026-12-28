import { STAGES, STAGE_COUNT } from '../config/stages'
import { getStore, setStore } from '../store/useStore'

const FADE = 200 // ms, matches the cover's CSS transition
export const FLIGHT = 1.8 // seconds between neighbouring stations
const STEPS = 3

let timer = 0
const later = (ms: number, fn: () => void) => {
  clearTimeout(timer)
  timer = window.setTimeout(fn, ms)
}

/** Fade to black, change what is on stage, fade back in. */
function cutTo(nearby: number[], view: 'scene' | 'map') {
  setStore({ fading: true })
  later(FADE, () => {
    setStore((s) => ({ nearby, view, cut: s.cut + 1 }))
    later(80, () => setStore({ fading: false }))
  })
}

/** Nothing else in the app changes the station: the viewer stays put until this is called. */
export function goToStage(i: number, beat = 0) {
  if (i < 0 || i >= STAGE_COUNT) return
  const s = getStore()
  const old = s.stage
  setStore({ stage: i, beat, selected: null, listOpen: false, ...(i !== old && { tab: 'explain' as const }) })
  if (s.view === 'map' || s.fading) cutTo([i], 'scene')
  else if (i === old) return
  else if (Math.abs(i - old) === 1 && !s.calm) {
    setStore({ nearby: [old, i] })
    later(FLIGHT * 1000 + 100, () => setStore({ nearby: [i] }))
  } else cutTo([i], 'scene')
}

export function nextStep() {
  const { stage, beat } = getStore()
  if (beat < STEPS - 1) goToStage(stage, beat + 1)
  else goToStage(stage + 1)
}

export function previousStep() {
  const { stage, beat } = getStore()
  if (beat > 0) goToStage(stage, beat - 1)
}

export const isLastStep = (stage: number, beat: number) => stage === STAGES.length - 1 && beat === STEPS - 1

export function toggleMap() {
  const s = getStore()
  setStore({ selected: null, listOpen: false, tour: false })
  cutTo([s.stage], s.view === 'map' ? 'scene' : 'map')
}

export function start(stage = 0, tour = false) {
  clearTimeout(timer)
  setStore((s) => ({ started: true, stage, beat: 0, nearby: [stage], view: 'scene', tour, playing: true, fading: false, selected: null, tab: 'explain', cut: s.cut + 1 }))
}

export function goHome() {
  clearTimeout(timer)
  setStore({ started: false, tour: false, selected: null, listOpen: false, glossaryOpen: false, fading: false, hoveredId: null })
}
