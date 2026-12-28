import { useEffect, useRef, useState } from 'react'
import { STAGES } from '../config/stages'
import { GLOSSARY } from '../data/glossary'
import { goToStage } from '../lib/navigate'
import { setStore, useStore } from '../store/useStore'
import { Link } from './bits'

const close = () => setStore({ glossaryOpen: false })

export function Glossary() {
  const open = useStore((s) => s.glossaryOpen)
  const term = useStore((s) => s.glossaryTerm)
  if (!open) return null
  return <Sheet key={term ?? ''} term={term ?? ''} />
}

function Sheet({ term }: { term: string }) {
  const [q, setQ] = useState(term)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => input.current?.focus(), [])
  const query = q.trim().toLowerCase()
  const has = (s: string) => s.toLowerCase().includes(query)
  const results = GLOSSARY.filter((t) => has(t.name) || (t.aka ?? []).some(has) || has(t.def))
    // names that match come before definitions that only mention the word
    .map((t) => ({ t, rank: t.name.toLowerCase() === query || (t.aka ?? []).some((a) => a.toLowerCase() === query) ? 0 : has(t.name) ? 1 : 2 }))
    .sort((a, b) => a.rank - b.rank || a.t.name.localeCompare(b.t.name))
  return (
    <div className="pointer-events-auto absolute inset-0 z-40 flex justify-center bg-black/80 md:p-8" onClick={close}>
      <div role="dialog" aria-label="Glossary" className="flex h-full w-full max-w-2xl flex-col border-neutral-800 bg-panel md:rounded md:border" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 pt-5 md:px-8 md:pt-7">
          <h2 className="text-xl font-semibold text-white">Glossary</h2>
          <Link onClick={close} className="text-sm">
            Close
          </Link>
        </div>
        <div className="px-5 py-4 md:px-8">
          <input ref={input} type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for a word" aria-label="Search the glossary" className="w-full rounded border border-neutral-700 bg-page px-3 py-2 text-base text-white outline-none placeholder:text-neutral-500 focus:border-neutral-400" />
        </div>
        <dl className="scroll-thin flex-1 overflow-y-auto px-5 pb-6 md:px-8">
          {results.map(({ t }) => (
            <div key={t.id} className="border-t border-neutral-800 py-4">
              <dt className="font-semibold text-white">{t.name}</dt>
              <dd className="mt-1 text-[15px] leading-relaxed text-neutral-300">
                {t.def} {t.more && <span className="text-neutral-500">{t.more}</span>}
              </dd>
              {t.stage !== undefined && t.stage >= 0 && (
                <dd className="mt-1.5 text-sm">
                  <Link
                    className="underline decoration-neutral-600 underline-offset-4"
                    onClick={() => {
                      close()
                      goToStage(t.stage!)
                    }}
                  >
                    See it in {STAGES[t.stage].title}
                  </Link>
                </dd>
              )}
            </div>
          ))}
          {results.length === 0 && <p className="border-t border-neutral-800 py-6 text-neutral-400">No word matches “{q}”.</p>}
        </dl>
      </div>
    </div>
  )
}
