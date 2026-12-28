import { useEffect, useRef, type ReactNode } from 'react'
import { COLOR_KEY, type Tone } from '../config/colors'
import { STAGES, STAGE_COUNT } from '../config/stages'
import { getContent } from '../data/content'
import { goToStage, isLastStep, nextStep, previousStep } from '../lib/navigate'
import { insets } from '../lib/state'
import { openGlossary, setStore, SOURCE_TEXT, useStore, type ObjectInfo } from '../store/useStore'
import { Btn, Link, Row, TEXT_TONE } from './bits'
import { LABS } from './labs'

/** Tells the camera how much of the screen the notes cover. */
function useInset(isMobile: boolean) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      insets.left = isMobile ? 0 : el.offsetWidth
      insets.bottom = isMobile ? el.offsetHeight + 56 : 56
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => {
      ro.disconnect()
      insets.left = 0
      insets.bottom = 56
    }
  }, [isMobile])
  return ref
}

function Words({ terms }: { terms: string[] }) {
  if (!terms.length) return null
  return (
    <p className="text-sm leading-relaxed text-neutral-500">
      Words to know:{' '}
      {terms.map((t, i) => (
        <span key={t}>
          <Link onClick={() => openGlossary(t)} className="underline decoration-neutral-600 underline-offset-4">
            {t}
          </Link>
          {i < terms.length - 1 && ', '}
        </span>
      ))}
    </p>
  )
}

function MoreDetail({ text }: { text: string }) {
  const open = useStore((s) => s.moreDetail)
  return (
    <div>
      <Link onClick={() => setStore({ moreDetail: !open })} className="text-sm underline decoration-neutral-600 underline-offset-4">
        {open ? 'Less detail' : 'More detail'}
      </Link>
      {open && <p className="mt-2 text-sm leading-relaxed text-neutral-400">{text}</p>}
    </div>
  )
}

const Text = ({ children }: { children: ReactNode }) => <p className="text-base leading-relaxed text-neutral-200">{children}</p>

const A = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className="underline decoration-neutral-600 underline-offset-4 hover:text-white">
    {children}
  </a>
)

const TONES: { tone: Tone; name: string }[] = [
  { tone: 'data', name: 'Blue' },
  { tone: 'model', name: 'Green' },
  { tone: 'bad', name: 'Red' },
]

/** What the colours in this scene stand for. */
function ColorKey({ stage }: { stage: number }) {
  return (
    <dl className="space-y-1 text-sm leading-relaxed">
      {TONES.filter(({ tone }) => COLOR_KEY[stage][tone]).map(({ tone, name }) => (
        <div key={tone} className="flex gap-3">
          <dt className={`w-11 shrink-0 font-semibold ${TEXT_TONE[tone]}`}>{name}</dt>
          <dd className="text-neutral-400">{COLOR_KEY[stage][tone]}</dd>
        </div>
      ))}
    </dl>
  )
}

function Explain({ stage, beat }: { stage: number; beat: number }) {
  const content = getContent(stage)
  const b = content.beats[beat]
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-white">{b.title}</h2>
      <Text>{b.beginner}</Text>
      <ColorKey stage={stage} />
      <MoreDetail text={b.engineer} />
      <Words terms={content.glossary} />
      <p className="text-sm text-neutral-500">
        Source:{' '}
        {b.sources.map((s, i) => (
          <span key={s.url}>
            <A href={s.url}>{s.label}</A>
            {i < b.sources.length - 1 && ', '}
          </span>
        ))}
      </p>
    </div>
  )
}

function Details({ info }: { info: ObjectInfo }) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-white">{info.name}</h2>
      <Text>{info.beginner}</Text>
      {info.stats && (
        <div>
          {info.stats.map((s) => (
            <Row key={s.label} label={s.label} value={s.value} />
          ))}
        </div>
      )}
      <MoreDetail text={info.engineer} />
      <Words terms={info.glossary ?? []} />
      <p className="text-sm text-neutral-500">
        {SOURCE_TEXT[info.source]} {info.ref && <A href={info.ref}>Read the source</A>}
      </p>
    </div>
  )
}

export function Notes() {
  const { stage, beat, tab, selected, view, notesOpen, isMobile, no3d } = useStore()
  if (view === 'map') return null
  if (!notesOpen && !selected)
    return (
      <Btn onClick={() => setStore({ notesOpen: true })} className="pointer-events-auto absolute top-18 left-3 bg-page md:left-5" title="Show the notes (N)">
        Show notes
      </Btn>
    )
  return <Panel key={isMobile ? 'm' : 'd'} {...{ stage, beat, tab, selected, isMobile, no3d }} />
}

const TAB_ON = 'font-semibold underline decoration-model decoration-2 underline-offset-8'

function Panel({ stage, beat, tab, selected, isMobile, no3d }: { stage: number; beat: number; tab: 'explain' | 'try'; selected: ObjectInfo | null; isMobile: boolean; no3d: boolean }) {
  const ref = useInset(isMobile)
  const body = useRef<HTMLDivElement>(null)
  const Lab = LABS[stage]
  useEffect(() => {
    body.current?.scrollTo(0, 0)
  }, [stage, beat, tab, selected])
  const place = isMobile ? 'inset-x-0 bottom-14 max-h-[46dvh] border-t' : no3d ? 'inset-x-0 top-14 bottom-14 mx-auto max-w-2xl' : 'top-14 bottom-0 left-0 w-[380px] border-r'
  return (
    <aside ref={ref} aria-label="Notes" className={`pointer-events-auto absolute flex flex-col border-neutral-800 bg-panel ${place}`}>
      <div className="flex shrink-0 items-center justify-between gap-3 px-4 pt-3 pb-2 text-sm md:px-6 md:pt-5">
        {selected ? (
          <Link onClick={() => setStore({ selected: null })} className="underline decoration-neutral-600 underline-offset-4">
            Back to the lesson
          </Link>
        ) : (
          <div className="flex gap-5" role="group" aria-label="Notes view">
            <Link active={tab === 'explain'} onClick={() => setStore({ tab: 'explain' })} className={tab === 'explain' ? TAB_ON : ''}>
              Explain
            </Link>
            <Link active={tab === 'try'} onClick={() => setStore({ tab: 'try', tour: false })} className={tab === 'try' ? TAB_ON : ''}>
              Try it
            </Link>
          </div>
        )}
        {!no3d && (
          <Link onClick={() => setStore({ notesOpen: false, selected: null })} title="Hide the notes (N)">
            Hide notes
          </Link>
        )}
      </div>

      <div ref={body} className="scroll-thin min-h-0 flex-1 overflow-y-auto px-4 py-2 md:px-6 md:py-4">
        {selected ? <Details info={selected} /> : tab === 'try' ? <Lab key={stage} /> : <Explain stage={stage} beat={beat} />}
      </div>

      {!selected && tab === 'explain' && (
        <div className="flex shrink-0 items-center justify-between border-t border-neutral-800 px-4 py-2.5 text-sm md:px-6 md:py-3.5">
          <Btn disabled={beat === 0} onClick={previousStep}>
            Back
          </Btn>
          <span className="tnum text-neutral-500">Part {beat + 1} of 3</span>
          <Btn primary disabled={isLastStep(stage, beat)} onClick={nextStep}>
            {beat < 2 ? 'Continue' : 'Next station'}
          </Btn>
        </div>
      )}
    </aside>
  )
}

/** The plain list of stations used on the first page and in the menu. */
export function StationList({ current, onPick = goToStage, className = '' }: { current?: number; onPick?: (i: number) => void; className?: string }) {
  return (
    <ol className={className}>
      {STAGES.map((s, i) => (
        <li key={s.id} className="break-inside-avoid border-b border-neutral-900">
          <button onClick={() => onPick(i)} aria-current={i === current ? 'step' : undefined} className={`flex w-full group cursor-pointer gap-3 py-2 text-left text-[15px] transition-colors hover:text-white ${i === current ? 'font-semibold text-white' : 'text-neutral-400'}`}>
            <span className={`tnum w-6 transition-colors group-hover:text-model ${i === current ? 'text-model' : 'text-neutral-500'}`}>{i + 1}</span>
            {s.title}
          </button>
        </li>
      ))}
    </ol>
  )
}

export const stationLabel = (i: number) => `Station ${i + 1} of ${STAGE_COUNT}`
