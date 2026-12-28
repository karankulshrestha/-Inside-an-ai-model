import type { CSSProperties, ReactNode } from 'react'
import type { Tone } from '../config/colors'

export const TEXT_TONE: Record<Tone, string> = { data: 'text-data', model: 'text-model', bad: 'text-bad' }

export function Btn({ children, onClick, active, primary, className = '', disabled, title }: { children: ReactNode; onClick?: () => void; active?: boolean; primary?: boolean; className?: string; disabled?: boolean; title?: string }) {
  return (
    <button
      title={title}
      disabled={disabled}
      onClick={onClick}
      aria-pressed={active}
      className={`cursor-pointer rounded border px-3 py-1.5 text-sm whitespace-nowrap transition-colors disabled:cursor-default disabled:opacity-35 ${
        primary
          ? 'border-model bg-model font-semibold text-black enabled:hover:border-white enabled:hover:bg-white'
          : active
            ? 'border-model bg-model/15 text-white'
            : 'border-neutral-700 text-neutral-200 enabled:hover:border-neutral-400 enabled:hover:text-white'
      } ${className}`}
    >
      {children}
    </button>
  )
}

/** Plain text button. */
export function Link({ children, onClick, className = '', title, active }: { children: ReactNode; onClick: () => void; className?: string; title?: string; active?: boolean }) {
  return (
    <button onClick={onClick} title={title} aria-pressed={active} className={`cursor-pointer transition-colors hover:text-white ${active ? 'text-white' : 'text-neutral-400'} ${className}`}>
      {children}
    </button>
  )
}

/** Pick one of several options. */
export function Choice<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <Btn key={o.value} active={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </Btn>
      ))}
    </div>
  )
}

export function Slider({ label, value, min, max, step = 1, onChange, format }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; format?: (v: number) => string }) {
  return (
    <label className="block text-sm">
      <span className="flex justify-between text-neutral-400">
        {label}
        <span className="tnum text-neutral-100">{format ? format(value) : value}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} style={{ '--filled': `${((value - min) / (max - min)) * 100}%` } as CSSProperties} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}

export function Check({ label, value, onChange }: { label: ReactNode; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-neutral-200">
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 cursor-pointer accent-model" />
      {label}
    </label>
  )
}

/** One line of a result: name on the left, number on the right. `share` (0 to 1) fills the line below it. */
export function Row({ label, value, share, strong, tone }: { label: ReactNode; value: ReactNode; share?: number; strong?: boolean; tone?: Tone }) {
  return (
    <div className="relative flex justify-between gap-3 border-b border-neutral-800 py-1.5 text-sm">
      <span className={strong ? 'text-white' : 'text-neutral-400'}>{label}</span>
      <span className={`tnum shrink-0 ${strong ? 'font-semibold' : ''} ${tone ? TEXT_TONE[tone] : strong ? 'text-white' : 'text-neutral-200'}`}>{value}</span>
      {share !== undefined && <span className={`absolute -bottom-px left-0 h-0.5 ${tone === 'model' ? 'bg-model' : 'bg-data'} transition-[width] duration-300`} style={{ width: `${Math.max(0, Math.min(1, share)) * 100}%` }} />}
    </div>
  )
}
