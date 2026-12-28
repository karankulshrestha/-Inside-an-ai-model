import { STAGES } from '../config/stages'
import { getObject } from '../data/objectsLookup'
import { goHome, goToStage, toggleMap } from '../lib/navigate'
import { mapLabelEls } from '../lib/state'
import { cycleSpeed, openGlossary, resetView, setStore, useStore } from '../store/useStore'
import { Btn, Link } from './bits'
import { Glossary } from './Glossary'
import { useCursor, useKeyboard, useTour } from './hooks'
import { Notes, StationList, stationLabel } from './Notes'

function TopBar() {
  const { stage, view, listOpen, no3d } = useStore()
  return (
    <header className="pointer-events-auto absolute inset-x-0 top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-neutral-800 bg-page px-3 md:px-6">
      <div className="flex min-w-0 items-baseline gap-3">
        <h1 className="truncate text-base font-semibold text-white md:text-lg">{view === 'map' ? 'Map of all stations' : STAGES[stage].title}</h1>
        {view === 'scene' && <span className="tnum hidden shrink-0 text-sm text-neutral-500 sm:inline">{stationLabel(stage)}</span>}
      </div>
      <nav className="flex shrink-0 gap-4 text-sm md:gap-6">
        <Link onClick={goHome} className="hidden md:inline">
          Home
        </Link>
        <Link active={listOpen} onClick={() => setStore({ listOpen: !listOpen })}>
          Stations
        </Link>
        {!no3d && (
          <Link active={view === 'map'} onClick={toggleMap} title="Map (M)">
            {view === 'map' ? 'Close map' : 'Map'}
          </Link>
        )}
        <Link onClick={() => openGlossary()} title="Glossary (G)">
          Glossary
        </Link>
      </nav>
    </header>
  )
}

function StationMenu() {
  const { listOpen, stage } = useStore()
  if (!listOpen) return null
  return (
    <div className="pointer-events-auto absolute inset-0 z-20" onClick={() => setStore({ listOpen: false })}>
      <div className="scroll-thin absolute top-14 right-0 max-h-[calc(100dvh-3.5rem)] w-full overflow-y-auto border-b border-l border-neutral-800 bg-panel px-6 py-4 sm:w-80" onClick={(e) => e.stopPropagation()}>
        <StationList current={stage} />
        <Link onClick={goHome} className="mt-4 text-sm underline decoration-neutral-600 underline-offset-4">
          Back to the first page
        </Link>
      </div>
    </div>
  )
}

function Controls() {
  const { stage, playing, speed, tour, view, isMobile, notesOpen, selected, no3d } = useStore()
  if (view === 'map') return null
  const shifted = !isMobile && !no3d && (notesOpen || selected)
  return (
    <div className={`pointer-events-auto absolute right-0 bottom-0 z-10 flex h-14 items-center justify-between gap-2 border-t border-neutral-800 bg-page px-3 md:px-6 ${shifted ? 'left-[380px]' : 'left-0'}`}>
      {no3d ? (
        <span className="text-sm text-neutral-500">This device cannot show the 3D scene, but every explanation works.</span>
      ) : (
        <div className="flex items-center gap-1.5 md:gap-2">
          <Btn onClick={() => setStore({ playing: !playing })} title="Pause or play the animation (Space)">
            {playing ? 'Pause' : 'Play'}
          </Btn>
          <Btn onClick={cycleSpeed} title="Animation speed">
            {isMobile ? `${speed}x` : `Speed ${speed}x`}
          </Btn>
          <Btn onClick={resetView} title="Back to the starting view (V)">
            {isMobile ? 'Reset' : 'Reset view'}
          </Btn>
          {tour && <Btn onClick={() => setStore({ tour: false })}>Stop tour</Btn>}
        </div>
      )}
      <div className="flex items-center gap-1.5 md:gap-2">
        <Btn disabled={stage === 0} onClick={() => goToStage(stage - 1)} title="Previous station (left arrow)">
          {isMobile ? 'Previous' : 'Previous station'}
        </Btn>
        <Btn disabled={stage === STAGES.length - 1} onClick={() => goToStage(stage + 1)} title="Next station (right arrow)">
          {isMobile ? 'Next' : 'Next station'}
        </Btn>
      </div>
    </div>
  )
}

/** How to move, until it has been done once. After that, the name of whatever the mouse points at. */
function Hint() {
  const { hintDone, hoveredId, view, isMobile, notesOpen, selected, no3d } = useStore()
  if ((hintDone && !hoveredId) || view === 'map' || no3d) return null
  const shifted = !isMobile && (notesOpen || selected)
  return (
    <p className={`absolute right-0 text-center text-sm ${hoveredId ? 'text-white' : 'text-neutral-400'} ${isMobile ? 'top-17' : 'bottom-18'} ${shifted ? 'left-[380px]' : 'left-0'}`}>
      {hoveredId ? `${getObject(hoveredId).name}. Click to read about it.` : isMobile ? 'Drag to turn. Pinch to zoom.' : 'Move the mouse to look around. Drag to turn, scroll to zoom.'}
    </p>
  )
}

function MapLabels() {
  const { view, isMobile, stage } = useStore()
  if (view !== 'map') return null
  return (
    <div className="absolute inset-0">
      {STAGES.map((s, i) => (
        <button
          key={s.id}
          ref={(el) => {
            mapLabelEls[i] = el
          }}
          onClick={() => goToStage(i)}
          title={s.title}
          className={`pointer-events-auto absolute top-0 left-0 cursor-pointer rounded px-2 py-1 bg-page text-sm whitespace-nowrap opacity-0 hover:bg-white hover:text-black ${i === stage ? 'font-semibold text-model' : 'text-neutral-300'}`}
        >
          {isMobile ? i + 1 : `${i + 1}. ${s.title}`}
        </button>
      ))}
      <p className="absolute inset-x-0 top-1/2 mx-auto max-w-56 -translate-y-1/2 text-center text-sm leading-relaxed text-neutral-400 md:max-w-72">Choose a station. The last one leads back to the first, because every new model starts with new data.</p>
    </div>
  )
}

export function UIOverlay() {
  const started = useStore((s) => s.started)
  const fading = useStore((s) => s.fading)
  useKeyboard()
  useCursor()
  useTour()
  return (
    <>
      <div className={`pointer-events-none fixed inset-0 bg-page transition-opacity duration-200 ${fading ? 'opacity-100' : 'opacity-0'}`} />
      {started && (
        <div className="pointer-events-none fixed inset-0 overflow-hidden select-none">
          <MapLabels />
          <Hint />
          <Notes />
          <Controls />
          <TopBar />
          <StationMenu />
          <Glossary />
        </div>
      )}
    </>
  )
}
