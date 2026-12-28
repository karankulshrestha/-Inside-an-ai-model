/** DeepSeek-R1 distilled models: AIME 2024 pass@1 from the R1 report. */
export const STUDENTS = [
  { b: 1.5, name: 'Qwen 1.5B', aime: 28.9 },
  { b: 7, name: 'Qwen 7B', aime: 55.5 },
  { b: 8, name: 'Llama 8B', aime: 50.4 },
  { b: 14, name: 'Qwen 14B', aime: 69.7 },
  { b: 32, name: 'Qwen 32B', aime: 72.6 },
  { b: 70, name: 'Llama 70B', aime: 70.0 },
]
export const TEACHER_AIME = 79.8

/** Scores reported for DeepSeek-R1 in its technical report. */
export const R1_SCORES = [
  { name: 'MATH-500', v: 97.3, what: 'Maths competition problems' },
  { name: 'AIME 2024', v: 79.8, what: 'A hard maths contest for high school students' },
  { name: 'GPQA', v: 71.5, what: 'Science questions at graduate level' },
  { name: 'MMLU', v: 90.8, what: 'Exam questions across 57 subjects' },
  { name: 'LiveCode', v: 65.9, what: 'Recent programming problems' },
  { name: 'SWE-bench', v: 49.2, what: 'Fixing real problems in real software' },
]
