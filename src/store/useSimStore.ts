import { create } from 'zustand'

export type SourceKey = 'web' | 'books' | 'papers' | 'code' | 'multi' | 'math' | 'synthetic'
export const SOURCE_KEYS: SourceKey[] = ['web', 'books', 'papers', 'code', 'multi', 'math', 'synthetic']
export type ParallelKind = 'data' | 'tensor' | 'pipeline' | 'expert'
export type Precision = 'fp32' | 'bf16' | 'fp16' | 'fp8' | 'int4'
export const PRECISIONS: { id: Precision; label: string; bytes: number }[] = [
  { id: 'fp32', label: 'FP32', bytes: 4 },
  { id: 'bf16', label: 'BF16', bytes: 2 },
  { id: 'fp16', label: 'FP16', bytes: 2 },
  { id: 'fp8', label: 'FP8', bytes: 1 },
  { id: 'int4', label: 'INT4', bytes: 0.5 },
]
export type FeedbackKey = 'users' | 'evals' | 'data' | 'research'

export const SIM_DEFAULTS = {
  sources: { web: true, books: true, papers: true, code: true, multi: true, math: true, synthetic: true } as Record<SourceKey, boolean>,
  refineStep: 0,
  showSplit: false,
  tokenizerInput: 'Inside an AI model, raw data becomes intelligence.',
  showIds: true,
  archMode: 'moe' as 'moe' | 'dense',
  archLayer: 20,
  archTokenRun: 0,
  parallel: 'data' as ParallelKind,
  trainSteps: 0,
  trainTarget: 0,
  sftCompare: 'base' as 'base' | 'instruct',
  sftKept: 0,
  sftPrefs: 0,
  student: 32,
  precision: 'bf16' as Precision,
  paramsB: 671,
  sparsity: 0,
  vram: 80,
  infPromptLen: 2048,
  infBatch: 32,
  infCtx: 32768,
  infMem: 1128,
  infQuant: 'fp8' as Precision,
  infTemp: 0.7,
  infTopK: 40,
  deployMode: 'cloud' as 'cloud' | 'local',
  deployRps: 50,
  feedback: { users: true, evals: true, data: true, research: true } as Record<FeedbackKey, boolean>,
}

export type SimState = typeof SIM_DEFAULTS & {
  epoch: number
  patch: (p: Partial<typeof SIM_DEFAULTS>) => void
}

export const useSimStore = create<SimState>()((set) => ({
  ...SIM_DEFAULTS,
  sources: { ...SIM_DEFAULTS.sources },
  feedback: { ...SIM_DEFAULTS.feedback },
  epoch: 0,
  patch: (p) => set(p),
}))
