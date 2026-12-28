import type { ReactNode } from 'react'

/** Standard frame for a "Try it" exercise: what to do, then the controls. */
export function LabFrame({ title, task, children }: { title: string; task: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-white">{title}</h2>
        <p className="mt-1 text-[15px] leading-relaxed text-neutral-400">{task}</p>
      </div>
      {children}
    </div>
  )
}

/** What the current settings mean. */
export const Note = ({ children }: { children: ReactNode }) => <p className="text-[15px] leading-relaxed text-neutral-200">{children}</p>

/** The verdict on an answer, in the colour for good or bad. */
export const Verdict = ({ ok, children }: { ok: boolean; children: ReactNode }) => <b className={`font-semibold ${ok ? 'text-model' : 'text-bad'}`}>{children}</b>

export const Small = ({ children }: { children: ReactNode }) => <p className="text-[13px] leading-relaxed text-neutral-500">{children}</p>
