/**
 * Teaching tokenizer: splits text into word pieces the way a BPE tokenizer tends to, using a small
 * list of common words and affixes. It is NOT DeepSeek's merge table and the IDs are made up
 * (a stable hash into a 128K range): it shows the mechanics only.
 */
export interface Tok {
  text: string
  id: number
}

const COMMON = new Set(
  'the a an and or but of to in on at by for with from as is are was were be been it its this that these those i you he she we they my your our their not no yes do does did can could will would should have has had what when where why how who which into inside model data raw becomes intelligence language word words text time people world like make know good new first more than then some about code learn train think read write cat dog sat mat hello how today'.split(' '),
)
const PREFIX = ['inter', 'trans', 'under', 'super', 'over', 'anti', 'auto', 'non', 'pre', 'sub', 'un', 're', 'de']
const SUFFIX = ['ization', 'ations', 'ation', 'ments', 'ment', 'ness', 'ings', 'ing', 'able', 'ible', 'ized', 'izer', 'ers', 'est', 'ful', 'ity', 'ive', 'ous', 'al', 'ed', 'er', 'ly', 'es', 's']

export function tokenId(piece: string) {
  let h = 2166136261
  for (const ch of piece) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619)
  return (h >>> 0) % 128000
}

function pieces(word: string): string[] {
  const low = word.toLowerCase()
  if (word.length <= 4 || COMMON.has(low)) return [word]
  for (const p of PREFIX) if (low.startsWith(p) && word.length - p.length >= 4) return [word.slice(0, p.length), ...pieces(word.slice(p.length))]
  for (const s of SUFFIX) if (low.endsWith(s) && word.length - s.length >= 3) return [...pieces(word.slice(0, -s.length)), word.slice(-s.length)]
  if (word.length <= 7) return [word]
  const out: string[] = []
  for (let i = 0; i < word.length; i += 5) out.push(word.slice(i, i + 5))
  return out
}

export function tokenize(text: string): Tok[] {
  const out: Tok[] = []
  // a leading space belongs to the word that follows it, as in most BPE vocabularies
  for (const m of text.matchAll(/( ?)([\p{L}\p{M}]+|\p{N}{1,3}|[^\s\p{L}\p{M}\p{N}])|\s+/gu)) {
    if (m[2] === undefined) {
      out.push({ text: m[0], id: tokenId(m[0]) })
      continue
    }
    const parts = /^[\p{L}\p{M}]/u.test(m[2]) ? pieces(m[2]) : [m[2]]
    parts.forEach((p, i) => {
      const t = i === 0 ? m[1] + p : p
      out.push({ text: t, id: tokenId(t) })
    })
  }
  return out
}
