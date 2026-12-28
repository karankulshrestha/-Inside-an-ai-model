import { create } from 'zustand'

export type SourceTag = 'documented' | 'general' | 'illustrative'

export interface ObjectStat {
  label: string
  value: string
}

/** What the notes panel shows when an object in the scene is clicked. */
export interface ObjectInfo {
  id: string
  name: string
  beginner: string
  engineer: string
  source: SourceTag
  /** link to the paper or config for documented facts */
  ref?: string
  glossary?: string[]
  stats?: ObjectStat[]
}

export const SOURCE_TEXT: Record<SourceTag, string> = {
  documented: 'From DeepSeek’s published reports.',
  general: 'General knowledge, not specific to one model.',
  illustrative: 'A simplified example. The numbers are for teaching.',
}

export const SPEEDS = [0.5, 1, 2]

interface AppState {
  started: boolean
  no3d: boolean
  isMobile: boolean
  /** the device asks for less motion: no hover turning, no flights */
  calm: boolean
  stage: number
  /** step of the explanation, 0 to 2 */
  beat: number
  /** stations whose scenes are mounted: one, or two while the camera moves between neighbours */
  nearby: number[]
  view: 'scene' | 'map'
  playing: boolean
  speed: number
  tour: boolean
  notesOpen: boolean
  tab: 'explain' | 'try'
  moreDetail: boolean
  selected: ObjectInfo | null
  hoveredId: string | null
  listOpen: boolean
  glossaryOpen: boolean
  glossaryTerm: string | null
  hintDone: boolean
  /** black cover used when jumping to a station that is not next door */
  fading: boolean
  /** bumped to place the camera instantly */
  cut: number
  /** bumped to return to the default view */
  viewEpoch: number
}

export const useStore = create<AppState>()(() => ({
  started: false,
  no3d: false,
  isMobile: false,
  calm: false,
  stage: 0,
  beat: 0,
  nearby: [0],
  view: 'scene',
  playing: true,
  speed: 1,
  tour: false,
  notesOpen: true,
  tab: 'explain',
  moreDetail: false,
  selected: null,
  hoveredId: null,
  listOpen: false,
  glossaryOpen: false,
  glossaryTerm: null,
  hintDone: false,
  fading: false,
  cut: 0,
  viewEpoch: 0,
}))

export const setStore = useStore.setState
export const getStore = useStore.getState

export const openGlossary = (term: string | null = null) => setStore({ glossaryOpen: true, glossaryTerm: term })
export const cycleSpeed = () => setStore((s) => ({ speed: SPEEDS[(SPEEDS.indexOf(s.speed) + 1) % SPEEDS.length] }))
export const resetView = () => setStore((s) => ({ viewEpoch: s.viewEpoch + 1 }))
