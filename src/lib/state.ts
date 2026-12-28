/** Shared simulation clock. Advances only while playing; read by every animated scene. */
export const simClock = { t: 0 }

/** Drag tracking, so that turning the view never counts as a click on an object. */
export const dragState = { active: false, moved: false }

/** Pixels covered by the notes panel. The camera centres the scene in what is left. */
export const insets = { left: 0, bottom: 56 }

/** DOM labels of the map, positioned every frame by <MapMarkers> (index = station). */
export const mapLabelEls: (HTMLElement | null)[] = []
