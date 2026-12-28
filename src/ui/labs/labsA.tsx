import { useMemo, useState } from 'react'
import { useSimStore, SOURCE_KEYS, type ParallelKind, type SourceKey } from '../../store/useSimStore'
import { tokenize } from '../../lib/tokenizer'
import { softmax, V3 } from '../../lib/estimates'
import { Btn, Check, Choice, Row, Slider } from '../bits'
import { LabFrame, Note, Small, Verdict } from './shared'

// ------------------------------------------------------------------ 1
const MIX: Record<SourceKey, { label: string; w: number; lose: string }> = {
  web: { label: 'Web pages', w: 50, lose: 'everyday knowledge' },
  books: { label: 'Books', w: 9, lose: 'long, well written text' },
  papers: { label: 'Papers', w: 8, lose: 'precise technical facts' },
  code: { label: 'Code', w: 14, lose: 'programming' },
  multi: { label: 'Other languages', w: 11, lose: 'languages beyond the main ones' },
  math: { label: 'Maths', w: 5, lose: 'step by step calculation' },
  synthetic: { label: 'Synthetic text', w: 3, lose: 'extra worked examples' },
}
export function LabData() {
  const sources = useSimStore((s) => s.sources)
  const patch = useSimStore((s) => s.patch)
  const total = SOURCE_KEYS.reduce((a, k) => a + (sources[k] ? MIX[k].w : 0), 0)
  const off = SOURCE_KEYS.filter((k) => !sources[k])
  return (
    <LabFrame title="Choose what the model reads" task="Untick a source and watch it stop in the scene. The others take a larger share.">
      <div>
        {SOURCE_KEYS.map((k) => (
          <div key={k} className="flex items-center justify-between border-b border-neutral-800 py-2">
            <Check label={MIX[k].label} value={sources[k]} onChange={(v) => patch({ sources: { ...sources, [k]: v } })} />
            <span className="tnum text-sm text-neutral-300">{sources[k] ? `${Math.round((MIX[k].w / total) * 100)}%` : '0%'}</span>
          </div>
        ))}
      </div>
      <Note>
        {total === 0
          ? 'With no data there is no model. Turn something back on.'
          : off.length === 0
            ? 'This is a broad mix, so the model learns a bit of everything.'
            : `The model would now learn less about: ${off.map((k) => MIX[k].lose).join(', ')}.`}
      </Note>
      <Small>The percentages are made up for this exercise. DeepSeek has not published its real mix.</Small>
    </LabFrame>
  )
}

// ------------------------------------------------------------------ 2
const RAW = [
  'HOME | ABOUT | LOGIN  Volcanoes form when magma rises through cracks in the crust.',
  'Volcanoes form when magma rises through cracks in the crust.',
  'BUY CHEAP WATCHES!!! best best best price click click',
  'Our geology club meets on Friday. Contact Ana at ana@example.com',
  'La lava se enfría y forma roca ígnea.',
]
const REFINE = [
  { name: 'Start', why: 'Five documents, exactly as they were found on the web.' },
  { name: 'Clean', why: 'The website menu is removed from document 1.' },
  { name: 'Remove copies', why: 'Documents 1 and 2 are now the same, so one of them goes.' },
  { name: 'Check quality', why: 'Document 3 is an advert that says nothing useful, so it goes.' },
  { name: 'Hide private data', why: 'The name and email address in document 4 are hidden. The rest stays.' },
  { name: 'Balance', why: 'There is little Spanish text here, so document 5 is used twice as often.' },
]
export function LabRefine() {
  const step = useSimStore((s) => s.refineStep)
  const showSplit = useSimStore((s) => s.showSplit)
  const patch = useSimStore((s) => s.patch)
  return (
    <LabFrame title="Clean five documents" task="Apply the filters one by one and see what happens to each document.">
      <ol>
        {RAW.map((raw, i) => {
          let t = raw
          if (i === 0 && step >= 1) t = t.replace('HOME | ABOUT | LOGIN  ', '')
          if (i === 3 && step >= 4) t = t.replace('Ana', '[name]').replace('ana@example.com', '[email]')
          const gone = (i === 1 && step >= 2) || (i === 2 && step >= 3)
          const touched = i === step - 1
          return (
            <li key={i} className={`flex gap-3 border-b border-neutral-800 py-2 text-sm ${gone ? 'text-bad/70 line-through' : touched ? 'text-data' : 'text-neutral-400'}`}>
              <span className="tnum text-neutral-600">{i + 1}</span>
              <span>
                {t}
                {i === 4 && step >= 5 && ' (used twice)'}
              </span>
            </li>
          )
        })}
      </ol>
      <Note>
        <b className="font-semibold text-white">{REFINE[step].name}.</b> {REFINE[step].why}
      </Note>
      <div className="flex gap-2">
        <Btn disabled={step === 0} onClick={() => patch({ refineStep: step - 1 })}>
          Undo
        </Btn>
        <Btn disabled={step >= 5} onClick={() => patch({ refineStep: step + 1 })}>
          Next filter
        </Btn>
      </div>
      <Check label="Highlight the training set and the test set" value={showSplit} onChange={(v) => patch({ showSplit: v })} />
    </LabFrame>
  )
}

// ------------------------------------------------------------------ 3
export function LabTokens() {
  const input = useSimStore((s) => s.tokenizerInput)
  const showIds = useSimStore((s) => s.showIds)
  const patch = useSimStore((s) => s.patch)
  const toks = useMemo(() => tokenize(input), [input])
  return (
    <LabFrame title="Split your own sentence" task="Type anything. The first 13 tokens also appear in the scene.">
      <textarea value={input} maxLength={240} rows={2} aria-label="Text to split" onChange={(e) => patch({ tokenizerInput: e.target.value })} className="block w-full resize-none rounded border border-neutral-700 bg-page px-3 py-2 text-base text-white outline-none select-text focus:border-neutral-400" />
      <div className="flex flex-wrap gap-1.5">
        {['strawberry', 'Tokenization is unbelievable!', 'मशीन लर्निंग'].map((s) => (
          <Btn key={s} onClick={() => patch({ tokenizerInput: s })}>
            {s}
          </Btn>
        ))}
      </div>
      <div className="flex flex-wrap gap-1">
        {toks.map((t, i) => (
          <span key={i} className={`rounded-sm px-1.5 py-0.5 text-center text-[15px] text-white ${i % 2 ? 'bg-data/40' : 'bg-data/20'}`}>
            {t.text.trim() || 'space'}
            {showIds && <span className="tnum block text-xs text-neutral-300">{t.id}</span>}
          </span>
        ))}
      </div>
      <div>
        <Row label="Characters" value={[...input].length} />
        <Row label="Tokens" value={toks.length} strong />
      </div>
      <Check label="Show the number of each token" value={showIds} onChange={(v) => patch({ showIds: v })} />
      <Small>This is a small tokenizer made for teaching. DeepSeek splits text in the same way, but in different places and with different numbers.</Small>
    </LabFrame>
  )
}

// ------------------------------------------------------------------ 4
export function LabArch() {
  const { archMode, archLayer, archTokenRun, patch } = useSimStore()
  const moe = archMode === 'moe'
  return (
    <LabFrame title="Use all of the model, or only a part?" task="Compare a model that uses everything for every word with one that calls a few experts.">
      <Choice
        value={archMode}
        options={[
          { value: 'moe', label: 'Call a few experts' },
          { value: 'dense', label: 'Use everything' },
        ]}
        onChange={(v) => patch({ archMode: v })}
      />
      <div>
        <Row label="Numbers stored" value={`${V3.totalB} billion`} />
        <Row label="Numbers used for each word" value={`${moe ? V3.activeB : V3.totalB} billion`} strong />
      </div>
      <Slider label="Look at layer" value={archLayer} min={1} max={V3.layers} onChange={(v) => patch({ archLayer: v })} format={(v) => `${v} of 61`} />
      <Note>
        {!moe
          ? 'Using everything takes about 18 times more work for every single word.'
          : archLayer <= 3
            ? 'The first three layers have no experts. They always run in full.'
            : `In layer ${archLayer} the router picks 8 of 256 experts for this word. One shared expert always helps too.`}
      </Note>
      <Btn disabled={!moe || archLayer <= 3} onClick={() => patch({ archTokenRun: archTokenRun + 1 })}>
        Send another word
      </Btn>
    </LabFrame>
  )
}

// ------------------------------------------------------------------ 5
const PAR: Record<ParallelKind, { label: string; holds: string; moves: string; pro: string; con: string }> = {
  data: { label: 'Data', holds: 'The full model', moves: 'Corrections, once per step', pro: 'Simple', con: 'The model must fit on every GPU' },
  tensor: { label: 'Tensor', holds: 'A slice of every layer', moves: 'Results, at every layer', pro: 'Works for very large layers', con: 'GPUs talk to each other all the time' },
  pipeline: { label: 'Pipeline', holds: 'A few whole layers', moves: 'Results, to the next GPU', pro: 'GPUs talk very little', con: 'Some GPUs wait for others' },
  expert: { label: 'Expert', holds: 'Some of the experts', moves: 'Words, to the right expert', pro: 'Fits models with experts', con: 'Popular experts get crowded' },
}
export function LabParallel() {
  const kind = useSimStore((s) => s.parallel)
  const patch = useSimStore((s) => s.patch)
  const p = PAR[kind]
  return (
    <LabFrame title="Four ways to share the work" task="Pick one. The four GPUs on the right of the scene change to match.">
      <Choice value={kind} options={(Object.keys(PAR) as ParallelKind[]).map((k) => ({ value: k, label: PAR[k].label }))} onChange={(v) => patch({ parallel: v })} />
      <dl className="text-[15px]">
        {[
          ['What each GPU holds', p.holds],
          ['What travels between them', p.moves],
          ['Good', p.pro],
          ['Bad', p.con],
        ].map(([k, v]) => (
          <div key={k} className="border-b border-neutral-800 py-2">
            <dt className="text-sm text-neutral-500">{k}</dt>
            <dd className="text-neutral-100">{v}</dd>
          </div>
        ))}
      </dl>
      <Note>Large models mix these methods. DeepSeek-V3 used pipeline and expert parallelism together.</Note>
    </LabFrame>
  )
}

// ------------------------------------------------------------------ 6
const WORDS = ['mat', 'moon', 'sofa', 'idea', 'roof']
const Z0 = [0.2, 1.3, 0.9, -0.4, 0.5]
export function LabTrain() {
  const patch = useSimStore((s) => s.patch)
  const [z, setZ] = useState(Z0)
  const [lr, setLr] = useState(1)
  const [target, setTarget] = useState(0)
  const [steps, setSteps] = useState(0)
  const p = softmax(z)
  const loss = -Math.log(p[target])
  const step = (n: number) => {
    let cur = z
    for (let k = 0; k < n; k++) {
      const q = softmax(cur)
      cur = cur.map((v, i) => v - lr * (q[i] - (i === target ? 1 : 0)))
    }
    setZ(cur)
    setSteps(steps + n)
    patch({ trainSteps: useSimStore.getState().trainSteps + n })
  }
  const restart = (t = target) => {
    setZ(Z0)
    setTarget(t)
    setSteps(0)
  }
  const best = p.indexOf(Math.max(...p))
  return (
    <LabFrame title="Teach it one word" task="“The cat sat on the ...” Choose the right answer, then let the model correct itself. This is how real training works, only much smaller.">
      <div className="flex flex-wrap items-center gap-1.5">
        {WORDS.map((w, i) => (
          <Btn key={w} active={i === target} onClick={() => restart(i)}>
            {w}
          </Btn>
        ))}
      </div>
      <div>
        {WORDS.map((w, i) => (
          <Row key={w} label={i === target ? `${w} (right answer)` : w} value={`${(p[i] * 100).toFixed(1)}%`} share={p[i]} strong={i === target} tone={i === target ? 'model' : undefined} />
        ))}
      </div>
      <div>
        <Row label="Error (loss)" value={loss.toFixed(3)} tone="bad" />
        <Row label="Corrections made" value={steps} />
      </div>
      <Slider label="Size of each correction" value={lr} min={0.1} max={8} step={0.1} onChange={setLr} format={(v) => v.toFixed(1)} />
      <div className="flex flex-wrap gap-2">
        <Btn primary onClick={() => step(1)}>
          Correct once
        </Btn>
        <Btn onClick={() => step(10)}>10 times</Btn>
        <Btn onClick={() => restart()}>Start over</Btn>
      </div>
      <Note>{best === target ? `The model now prefers “${WORDS[target]}”. The corrections get smaller as the error gets smaller.` : `The model still prefers “${WORDS[best]}”. Each correction moves it toward “${WORDS[target]}”.`}</Note>
    </LabFrame>
  )
}

// ------------------------------------------------------------------ 7
const PAIRS = [
  { q: 'My code stops with “list index out of range”.', a: 'It asked for an item past the end of the list. Check where your loop stops.', b: 'You should learn to program before asking questions.', better: 'a', why: 'It is specific and respectful.' },
  { q: 'Who won the 2031 World Cup?', a: 'Brazil won it 3 to 1 in a thrilling final.', b: 'I have no information about that event, so I cannot say.', better: 'b', why: 'It is honest about what it does not know.' },
  { q: 'Summarize this email in one sentence.', a: 'Certainly! I would be delighted to help. Emails are an important form of communication.', b: 'The meeting moved to Tuesday at 10, and Sam needs the slides by Monday.', better: 'b', why: 'It does what was asked, briefly.' },
]
export function LabSft() {
  const { sftCompare, sftPrefs, patch } = useSimStore()
  const [i, setI] = useState(0)
  const [pick, setPick] = useState<string | null>(null)
  const pair = PAIRS[i % PAIRS.length]
  return (
    <LabFrame title="Shape the assistant" task="First see how the same question is answered before and after fine-tuning.">
      <Choice
        value={sftCompare}
        options={[
          { value: 'base', label: 'Before' },
          { value: 'instruct', label: 'After' },
        ]}
        onChange={(v) => patch({ sftCompare: v })}
      />
      <div className={`border-l-2 pl-3 text-[15px] leading-relaxed ${sftCompare === 'base' ? 'border-neutral-700' : 'border-model'}`}>
        <p className="text-neutral-500">What is the capital of France?</p>
        <p className="text-neutral-100">{sftCompare === 'base' ? 'What is the capital of Spain? What is the capital of Italy? Answer all questions in...' : 'The capital of France is Paris.'}</p>
      </div>
      <p className="border-t border-neutral-800 pt-4 text-[15px] leading-relaxed text-neutral-400">Now you are the teacher. Which answer is better?</p>
      <p className="text-[15px] font-semibold text-white">{pair.q}</p>
      <div className="space-y-2">
        {(['a', 'b'] as const).map((k) => (
          <button
            key={k}
            disabled={!!pick}
            onClick={() => {
              setPick(k)
              patch({ sftPrefs: sftPrefs + 1 })
            }}
            className={`block w-full rounded border p-3 text-left text-sm leading-relaxed enabled:cursor-pointer enabled:hover:border-neutral-400 ${pick === k ? `${k === pair.better ? 'border-model' : 'border-bad'} text-white` : 'border-neutral-700 text-neutral-300'}`}
          >
            {pair[k]}
          </button>
        ))}
      </div>
      {pick && (
        <>
          <Note>
            <Verdict ok={pick === pair.better}>{pick === pair.better ? 'Most people would agree.' : 'Most people would pick the other one.'}</Verdict> {pair.why}
          </Note>
          <Btn
            onClick={() => {
              setPick(null)
              setI(i + 1)
            }}
          >
            Next question
          </Btn>
        </>
      )}
      <Small>You have compared {sftPrefs} {sftPrefs === 1 ? 'pair' : 'pairs'}. Real models learn from many thousands.</Small>
    </LabFrame>
  )
}
