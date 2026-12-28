import { start } from '../lib/navigate'
import { useStore } from '../store/useStore'
import { Btn } from './bits'
import { NextWord } from './NextWord'
import { StationList } from './Notes'

export function Welcome() {
  const started = useStore((s) => s.started)
  if (started) return null
  return (
    <main className="scroll-thin fixed inset-0 z-50 overflow-y-auto bg-page">
      <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-center px-6 py-12 md:py-16">
        <h1 className="text-4xl font-semibold tracking-tight text-white md:text-5xl">Inside an AI model</h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-neutral-300">See how a language model is built, step by step, from collecting text to answering your questions. You do not need any background.</p>
        <NextWord />
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Btn primary onClick={() => start()} className="px-7 py-2.5 text-base">
            Start
          </Btn>
          <Btn onClick={() => start(0, true)} className="px-5 py-2.5 text-base">
            Watch it as a tour
          </Btn>
        </div>
        <h2 className="mt-14 text-sm text-neutral-500">Or go straight to a station</h2>
        <StationList onPick={start} className="mt-2 gap-x-12 sm:columns-2" />
        <p className="mt-10 max-w-xl text-sm leading-relaxed text-neutral-500">The example throughout is DeepSeek, because its makers published how it was trained. Where something is simplified, the notes say so.</p>
      </div>
    </main>
  )
}
