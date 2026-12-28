/**
 * Three colours, and each one always means the same thing. Everything else is grey.
 * The same values are in index.css for the panels: change both together.
 */
export const COLOR = {
  page: '#0a0c10',
  screen: '#0e1117',
  /** words, tokens, documents, requests: whatever goes in */
  data: '#6ba6ff',
  /** the model, what it writes, and results that are good */
  model: '#4fd1b0',
  /** errors, attacks and rejected items */
  bad: '#f2786b',
} as const

export type Tone = 'data' | 'model' | 'bad'

/** What each colour stands for at each station. Shown under the explanation. */
export const COLOR_KEY: Partial<Record<Tone, string>>[] = [
  { data: 'text collected from many sources', model: 'the check that lets good text through', bad: 'text that is rejected' },
  { data: 'documents, which get clearer with every filter', bad: 'documents that are removed' },
  { data: 'the tokens of your text', model: 'the answer written by the model' },
  { data: 'the token on its way in and the words it looks at', model: 'the layers and experts of the model' },
  { data: 'information travelling between the chips', model: 'the part of the model that each GPU holds' },
  { data: 'words moving forward to make a guess', model: 'the network that is learning', bad: 'the error, and the corrections moving back' },
  { data: 'answers waiting to be checked', model: 'good answers and the finished assistant', bad: 'answers that are thrown away' },
  { data: 'the question and the new answers', model: 'the model, and answers above average', bad: 'answers below average' },
  { data: 'the solutions written by the teacher', model: 'the teacher and its students' },
  { data: 'training data', model: 'the model and its scores', bad: 'attacks and leaked questions' },
  { model: 'the numbers inside the model, and where they are kept' },
  { data: 'your request and the memory of the conversation', model: 'the model and the words it writes' },
  { data: 'requests from users', model: 'the servers that run the model' },
  { data: 'feedback, research and new data', model: 'each version of the model', bad: 'failed tests' },
]
