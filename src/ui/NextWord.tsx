import { useEffect, useState } from 'react'
import { useStore } from '../store/useStore'

const EXAMPLES = [
  { given: ['The', 'capital', 'of'], next: ['France', 'is', 'Paris'] },
  { given: ['Water', 'boils', 'when'], next: ['it', 'gets', 'hot', 'enough'] },
  { given: ['Once', 'upon', 'a'], next: ['time', 'there', 'was', 'a', 'robot'] },
]
const HOLD = 4 // extra beats to read the finished sentence

/** The idea of the whole site in one line: some words are given, the model adds the next ones. */
export function NextWord() {
  const calm = useStore((s) => s.calm)
  const [now, setNow] = useState({ example: 0, shown: 0 })
  const { given, next } = EXAMPLES[now.example]
  useEffect(() => {
    if (calm) return
    const timer = setInterval(
      () => setNow(({ example, shown }) => (shown < EXAMPLES[example].next.length + HOLD ? { example, shown: shown + 1 } : { example: (example + 1) % EXAMPLES.length, shown: 0 })),
      750,
    )
    return () => clearInterval(timer)
  }, [calm])
  const shown = calm ? next.length : now.shown
  return (
    <figure className="mt-10 border-y border-neutral-800 py-6">
      <p aria-hidden className="flex min-h-22 flex-wrap content-start gap-2 text-lg sm:min-h-10 md:text-xl">
        {given.map((w) => (
          <span key={w} className="h-10 rounded bg-data/15 px-3 py-1.5 leading-7 text-data">
            {w}
          </span>
        ))}
        {next.map((w, i) => (
          <span key={`${now.example}-${i}`} className={`h-10 rounded px-3 py-1.5 leading-7 transition-opacity duration-300 ${i < shown ? 'bg-model/15 text-model opacity-100' : 'opacity-0'}`}>
            {w}
          </span>
        ))}
      </p>
      <figcaption className="mt-4 text-[15px] leading-relaxed text-neutral-400">
        You give a model some <span className="text-data">words</span>, and it adds <span className="text-model">the next one</span>, again and again. Here you can see how it learns to do that.
      </figcaption>
    </figure>
  )
}
