import { useMemo, useState } from 'react'
import { useSimStore, PRECISIONS, type FeedbackKey, type Precision } from '../../store/useSimStore'
import { fmtGB, MAX_SERVERS, offloadEstimate, RPS_PER_SERVER, serversFor, servingEstimate, softmax, weightsGB } from '../../lib/estimates'
import { R1_SCORES, STUDENTS, TEACHER_AIME } from '../../data/students'
import { Btn, Check, Choice, Row, Slider } from '../bits'
import { LabFrame, Note, Small, Verdict } from './shared'

// ------------------------------------------------------------------ 8
const ANSWERS = [
  { t: 'Shows its work, says 5 cents', correct: true, format: true },
  { t: 'Shows its work, says 10 cents', correct: false, format: true },
  { t: 'Only says 5 cents', correct: true, format: false },
  { t: 'Only says 10 cents', correct: false, format: false },
]
const RL0 = [0.1, 1.1, 0.3, 0.9]
export function LabRl() {
  const [z, setZ] = useState(RL0)
  const [n, setN] = useState(0)
  const [useAcc, setAcc] = useState(true)
  const [useFmt, setFmt] = useState(true)
  const p = softmax(z)
  const r = ANSWERS.map((a) => (useAcc && a.correct ? 1 : 0) + (useFmt && a.format ? 0.5 : 0))
  const mean = r.reduce((a, b) => a + b, 0) / 4
  const std = Math.sqrt(r.reduce((a, b) => a + (b - mean) ** 2, 0) / 4)
  // policy gradient on the logits; the advantages sum to 0, so the softmax baseline term cancels
  const update = () => {
    setZ(z.map((v, i) => v + 0.35 * ((r[i] - mean) / std)))
    setN(n + 1)
  }
  return (
    <LabFrame title="Reward good answers" task="A bat and a ball cost $1.10 together. The bat costs $1 more than the ball. How much is the ball? The right answer is 5 cents. Decide what earns points, then let the model learn.">
      <div className="space-y-2">
        <Check label="1 point for the right answer" value={useAcc} onChange={setAcc} />
        <Check label="Half a point for showing its work" value={useFmt} onChange={setFmt} />
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-neutral-500">
            <th className="pb-1.5 font-normal">Answer</th>
            <th className="w-14 pb-1.5 text-right font-normal">Points</th>
            <th className="w-16 pb-1.5 text-right font-normal">Chance</th>
          </tr>
        </thead>
        <tbody>
          {ANSWERS.map((a, i) => (
            <tr key={i} className="border-t border-neutral-800">
              <td className="py-1.5 pr-2 text-neutral-300">{a.t}</td>
              <td className="tnum py-1.5 text-right text-neutral-300">{r[i].toFixed(1)}</td>
              <td className={`tnum py-1.5 text-right ${i === 0 || i === 2 ? 'text-model' : 'text-bad'}`}>{(p[i] * 100).toFixed(0)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div>
        <Row label="Chance of a right answer" value={`${((p[0] + p[2]) * 100).toFixed(0)}%`} strong tone="model" />
        <Row label="Rounds of learning" value={n} />
      </div>
      <div className="flex gap-2">
        <Btn primary onClick={update} disabled={std < 1e-6}>
          Learn from this
        </Btn>
        <Btn
          onClick={() => {
            setZ(RL0)
            setN(0)
          }}
        >
          Start over
        </Btn>
      </div>
      <Note>
        {!useAcc && !useFmt
          ? 'Without points there is nothing to learn from.'
          : !useAcc
            ? 'This is cheating the score. The model only learns to look careful, even when the answer is wrong.'
            : !useFmt
              ? 'Only the right answer counts now. A lucky guess earns as much as careful work.'
              : 'The right answer with its work shown earns the most. Repeat a few times and it takes over.'}
      </Note>
    </LabFrame>
  )
}

// ------------------------------------------------------------------ 9
export function LabDistill() {
  const { student, patch } = useSimStore()
  const s = STUDENTS.find((x) => x.b === student) ?? STUDENTS[4]
  const gb = weightsGB(s.b, 'int4')
  const fits = gb < 5 ? 'any laptop or a recent phone' : gb < 12 ? 'a gaming laptop' : gb < 22 ? 'one good graphics card' : 'a workstation or a server'
  return (
    <LabFrame title="Pick a student" task="Each student learned from the same teacher. Compare their size and their score.">
      <Choice value={String(s.b)} options={STUDENTS.map((x) => ({ value: String(x.b), label: `${x.b}B` }))} onChange={(v) => patch({ student: Number(v) })} />
      <div>
        <Row label="Teacher’s score" value={`${TEACHER_AIME}%`} />
        <Row label={`${s.name} score`} value={`${s.aime.toFixed(1)}%`} strong tone="model" />
        <Row label="Size compared with the teacher" value={`${((s.b / 671) * 100).toFixed(1)}%`} />
        <Row label="Memory needed (4 bits per weight)" value={fmtGB(gb)} />
      </div>
      <Note>
        It should run on {fits}.{' '}
        {s.b === 70 ? 'Bigger is not always better: the 32B student scores a little higher, because the two started from different models.' : s.b === 1.5 ? 'The smallest student copies the style of reasoning but often gets lost.' : ''}
      </Note>
      <Small>B means billion weights. Scores are from the DeepSeek-R1 report and cover one maths exam, AIME 2024.</Small>
    </LabFrame>
  )
}

// ------------------------------------------------------------------ 10
const CLAIMS = [
  { t: 'DeepSeek-V3 has 61 layers.', ok: true, why: 'This one is true. It is in the published settings of the model.' },
  { t: 'According to its paper, DeepSeek-R1 was trained on 40,000 GPUs for nine months.', ok: false, why: 'This is the invented one. It sounds exact and names a source, and that is what makes such mistakes convincing.' },
  { t: 'DeepSeek-V2 introduced Multi-head Latent Attention.', ok: true, why: 'This one is true. It is described in the V2 paper.' },
]
export function LabEval() {
  const [sel, setSel] = useState(1)
  const [guess, setGuess] = useState<number | null>(null)
  const s = R1_SCORES[sel]
  return (
    <LabFrame title="Read the scores, spot the lie" task="Click a test to see what it measures.">
      <div>
        {R1_SCORES.map((x, i) => (
          <button key={x.name} onClick={() => setSel(i)} className="block w-full cursor-pointer text-left hover:bg-neutral-900">
            <Row label={x.name} value={`${x.v.toFixed(1)}%`} strong={i === sel} />
          </button>
        ))}
      </div>
      <Note>
        {s.name}: {s.what}.
      </Note>
      <p className="border-t border-neutral-800 pt-4 text-[15px] leading-relaxed text-neutral-400">Models sometimes invent facts. One of these three is invented. Which one?</p>
      <div className="space-y-2">
        {CLAIMS.map((c, i) => (
          <button key={i} onClick={() => setGuess(i)} className={`block w-full cursor-pointer rounded border p-3 text-left text-sm leading-relaxed hover:border-neutral-400 ${guess === i ? `${c.ok ? 'border-bad' : 'border-model'} text-white` : 'border-neutral-700 text-neutral-300'}`}>
            {c.t}
            {guess === i && <span className="mt-1 block text-neutral-400">{c.why}</span>}
          </button>
        ))}
      </div>
    </LabFrame>
  )
}

// ------------------------------------------------------------------ 11
const SIZES = [
  { v: 671, l: 'DeepSeek-V3 (671B)' },
  { v: 70, l: '70B' },
  { v: 32, l: '32B' },
  { v: 7, l: '7B' },
]
const SAMPLE = [0.7312, -0.2841, 0.0523]
/** Round a value the way each format would (INT4: 15 symmetric levels over ±1). */
function roundTo(v: number, p: Precision) {
  if (p === 'fp32') return v
  if (p === 'int4') return Math.round(v * 7) / 7
  const bits = p === 'fp16' ? 11 : p === 'bf16' ? 8 : 4 // significand bits; FP8 here is E4M3
  const e = Math.floor(Math.log2(Math.abs(v)))
  const q = 2 ** (e - bits + 1)
  return Math.round(v / q) * q
}
export function LabCompress() {
  const { precision, paramsB, sparsity, vram, patch } = useSimStore()
  const gb = weightsGB(paramsB, precision, sparsity)
  const e = offloadEstimate(gb, vram)
  return (
    <LabFrame title="Make it fit" task="Store each number with fewer bits until the model fits in GPU memory.">
      <div className="space-y-1.5">
        <p className="text-sm text-neutral-400">Model size</p>
        <Choice value={String(paramsB)} options={SIZES.map((s) => ({ value: String(s.v), label: s.l }))} onChange={(v) => patch({ paramsB: Number(v) })} />
      </div>
      <div className="space-y-1.5">
        <p className="text-sm text-neutral-400">Number format, from exact to rough</p>
        <Choice value={precision} options={PRECISIONS.map((p) => ({ value: p.id, label: p.label }))} onChange={(v) => patch({ precision: v })} />
      </div>
      <Slider label="GPU memory" value={vram} min={8} max={1128} step={8} onChange={(v) => patch({ vram: v })} format={(v) => `${v} GB`} />
      <Slider label="Weights removed" value={sparsity} min={0} max={0.6} step={0.05} onChange={(v) => patch({ sparsity: v })} format={(v) => `${Math.round(v * 100)}%`} />
      <div>
        <Row label="Size of the model" value={fmtGB(gb)} strong />
        <Row label="Estimated speed" value={e.tps >= 1 ? `${e.tps.toFixed(0)} tokens per second` : `${(1 / e.tps).toFixed(0)} seconds per token`} />
        {SAMPLE.map((v) => (
          <Row key={v} label={`${v.toFixed(4)} is stored as`} value={roundTo(v, precision).toFixed(4)} />
        ))}
      </div>
      <Note>{e.inRam === 0 ? 'Everything fits in GPU memory, so it runs fast.' : e.onSsd > 0 ? 'Part of the model sits on the disk, and every word has to wait for it.' : 'Part of the model sits in normal computer memory, which slows everything down.'}</Note>
      <Small>A rough estimate that reads every weight once per token. A model with experts, such as V3, reads far fewer.</Small>
    </LabFrame>
  )
}

// ------------------------------------------------------------------ 12
const NEXT = [
  { w: 'blue', z: 3.2 },
  { w: 'clear', z: 2.4 },
  { w: 'grey', z: 1.9 },
  { w: 'falling', z: 1.3 },
  { w: 'the', z: 0.4 },
  { w: 'banana', z: -1.2 },
]
export function LabInference() {
  const { infPromptLen, infBatch, infCtx, infMem, infQuant, infTemp, infTopK, patch } = useSimStore()
  const [tab, setTab] = useState<'sample' | 'serve'>('sample')
  const [out, setOut] = useState<string[]>([])
  const est = servingEstimate({ prompt: infPromptLen, batch: infBatch, ctx: infCtx, mem: infMem, quant: infQuant })
  const topK = Math.min(infTopK, NEXT.length)
  const probs = useMemo(() => {
    const p = softmax(NEXT.slice(0, topK).map((x) => x.z), infTemp)
    return NEXT.map((x, i) => ({ w: x.w, p: i < topK ? p[i] : 0 }))
  }, [infTemp, topK])
  const sample = () =>
    setOut(
      Array.from({ length: 12 }, () => {
        let r = Math.random()
        for (const x of probs) if ((r -= x.p) <= 0) return x.w
        return probs[0].w
      }),
    )
  return (
    <LabFrame title="Run the model" task={tab === 'sample' ? '“The sky is ...” See how the next word is chosen.' : 'Serve a model as large as DeepSeek-V3 to many people at once.'}>
      <Choice
        value={tab}
        options={[
          { value: 'sample', label: 'Choose a word' },
          { value: 'serve', label: 'Serve many users' },
        ]}
        onChange={setTab}
      />
      {tab === 'sample' ? (
        <>
          <div>
            {probs.map((x) => (
              <Row key={x.w} label={x.w} value={x.p ? `${(x.p * 100).toFixed(1)}%` : 'not allowed'} share={x.p} />
            ))}
          </div>
          <Slider label="Temperature" value={infTemp} min={0.1} max={2} step={0.1} onChange={(v) => patch({ infTemp: v })} format={(v) => v.toFixed(1)} />
          <Slider label="Words it may choose from (top-k)" value={topK} min={1} max={NEXT.length} onChange={(v) => patch({ infTopK: v })} />
          <Btn primary onClick={sample}>
            Pick a word 12 times
          </Btn>
          {out.length > 0 && <Note>{out.join(', ')}</Note>}
          <Small>A low temperature gives safe, repeated answers. A high temperature gives surprising ones.</Small>
        </>
      ) : (
        <>
          <Slider label="Length of the question" value={infPromptLen} min={128} max={32768} step={128} onChange={(v) => patch({ infPromptLen: v, infCtx: Math.max(infCtx, v) })} format={(v) => `${v.toLocaleString('en')} tokens`} />
          <Slider label="Users at once" value={infBatch} min={1} max={128} onChange={(v) => patch({ infBatch: v })} />
          <Slider label="Room kept for each user" value={infCtx} min={4096} max={131072} step={4096} onChange={(v) => patch({ infCtx: v, infPromptLen: Math.min(infPromptLen, v) })} format={(v) => `${v.toLocaleString('en')} tokens`} />
          <Slider label="GPU memory" value={infMem} min={320} max={2256} step={8} onChange={(v) => patch({ infMem: v })} format={(v) => `${v} GB`} />
          <Choice
            value={infQuant}
            options={[
              { value: 'bf16', label: 'BF16' },
              { value: 'fp8', label: 'FP8' },
              { value: 'int4', label: 'INT4' },
            ]}
            onChange={(v) => patch({ infQuant: v })}
          />
          <div>
            <Row label="Memory for the model" value={fmtGB(est.weights)} />
            <Row label="Memory for conversations" value={fmtGB(est.kv)} />
            <Row label={est.fits ? 'Memory left' : 'Memory missing'} value={fmtGB(Math.abs(est.free))} strong={!est.fits} tone={est.fits ? undefined : 'bad'} />
          </div>
          {est.fits ? (
            <div>
              <Row label="Wait for the first word" value={`${est.ttft.toFixed(2)} s`} />
              <Row label="Speed for each user" value={`${est.tpsUser.toFixed(0)} tokens per second`} />
              <Row label="Speed for everyone together" value={`${Math.round(est.tpsTotal).toLocaleString('en')} tokens per second`} />
            </div>
          ) : (
            <Note>This does not fit. Use fewer bits, keep less room for each user, serve fewer users or add memory.</Note>
          )}
          <Small>More users means more work done in total, but a slower answer for each person. These are rough estimates.</Small>
        </>
      )}
    </LabFrame>
  )
}

// ------------------------------------------------------------------ 13
export function LabDeploy() {
  const { deployMode, deployRps, patch } = useSimStore()
  const [price, setPrice] = useState(2)
  const [toks, setToks] = useState(300)
  const cloud = deployMode === 'cloud'
  const n = cloud ? serversFor(deployRps) : 1
  const cap = n * RPS_PER_SERVER
  const load = Math.min(1, deployRps / cap)
  const perM = (n * 16 * price) / ((Math.min(deployRps, cap) * toks * 3600) / 1e6)
  return (
    <LabFrame title="Keep up with demand" task="Raise the number of requests and watch more servers start.">
      <Choice
        value={deployMode}
        options={[
          { value: 'cloud', label: 'Rented servers' },
          { value: 'local', label: 'One machine of your own' },
        ]}
        onChange={(v) => patch({ deployMode: v })}
      />
      <Slider label="Requests per second" value={deployRps} min={1} max={250} onChange={(v) => patch({ deployRps: v })} />
      <Slider label="Price of one GPU per hour" value={price} min={0.5} max={6} step={0.25} onChange={setPrice} format={(v) => `$${v.toFixed(2)}`} />
      <Slider label="Length of an answer" value={toks} min={50} max={1000} step={50} onChange={setToks} format={(v) => `${v} tokens`} />
      <div>
        <Row label="Servers running" value={cloud ? `${n} of ${MAX_SERVERS}` : '1'} />
        <Row label="How busy they are" value={`${Math.round(load * 100)}%`} tone={load > 0.9 ? 'bad' : undefined} />
        <Row label="Cost of one million tokens" value={`$${perM < 100 ? perM.toFixed(2) : perM.toFixed(0)}`} strong />
      </div>
      <Note>
        {deployRps > cap
          ? `Too busy: ${Math.round(deployRps - cap)} requests every second have to wait or are refused.`
          : load < 0.4
            ? 'The servers are mostly idle, so every answer is expensive.'
            : 'The servers are busy, but there is still room for more.'}
      </Note>
      <Small>
        This example assumes 16 GPUs in a server and {RPS_PER_SERVER} requests per second for each server.
      </Small>
    </LabFrame>
  )
}

// ------------------------------------------------------------------ 14
const FB: { k: FeedbackKey; label: string; gives: string }[] = [
  { k: 'users', label: 'User feedback', gives: 'more helpful answers' },
  { k: 'evals', label: 'Failed tests', gives: 'fewer mistakes' },
  { k: 'data', label: 'New data', gives: 'newer knowledge' },
  { k: 'research', label: 'Research', gives: 'lower cost' },
]
const QUIZ = [
  { q: 'You correct the model in a chat. Does the model itself change?', a: false, why: 'The correction only exists in this conversation.' },
  { q: 'Can an app know yesterday’s news without new training?', a: true, why: 'It can look the news up and add it to your question.' },
]
export function LabImprove() {
  const { feedback, patch } = useSimStore()
  const [ans, setAns] = useState<(boolean | null)[]>([null, null])
  const on = FB.filter((f) => feedback[f.k])
  return (
    <LabFrame title="Plan the next version" task="Choose what goes into the next training run.">
      <div className="space-y-2">
        {FB.map((f) => (
          <Check key={f.k} label={f.label} value={feedback[f.k]} onChange={(v) => patch({ feedback: { ...feedback, [f.k]: v } })} />
        ))}
      </div>
      <Note>{on.length ? `The next version can bring: ${on.map((f) => f.gives).join(', ')}.` : 'With nothing new to learn from, the next version would be the same.'}</Note>
      <p className="border-t border-neutral-800 pt-4 text-[15px] text-neutral-400">Two questions to finish</p>
      {QUIZ.map((q, i) => (
        <div key={i} className="space-y-2">
          <p className="text-[15px] leading-relaxed text-white">{q.q}</p>
          <div className="flex gap-2">
            {[true, false].map((v) => (
              <Btn key={String(v)} active={ans[i] === v} onClick={() => setAns(ans.map((x, k) => (k === i ? v : x)))}>
                {v ? 'Yes' : 'No'}
              </Btn>
            ))}
          </div>
          {ans[i] !== null && (
            <Note>
              <Verdict ok={ans[i] === q.a}>{ans[i] === q.a ? 'Right.' : 'Not quite.'}</Verdict> {q.why}
            </Note>
          )}
        </div>
      ))}
    </LabFrame>
  )
}
