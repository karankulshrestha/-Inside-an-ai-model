import { PRECISIONS, type Precision } from '../store/useSimStore'

/** Back-of-envelope models behind the Labs. Everything here is illustrative, not a benchmark. */
export const bytesOf = (p: Precision) => PRECISIONS.find((x) => x.id === p)!.bytes

/** Weight storage in GB (1 B params × 1 byte = 1 GB). */
export const weightsGB = (paramsB: number, p: Precision, sparsity = 0) => paramsB * bytesOf(p) * (1 - sparsity)

export const fmtGB = (gb: number) => (gb >= 1000 ? `${(gb / 1000).toFixed(2)} TB` : gb >= 10 ? `${gb.toFixed(0)} GB` : `${gb.toFixed(1)} GB`)

export const V3 = {
  totalB: 671,
  activeB: 37,
  layers: 61,
  /** MLA caches a 512-dim latent plus a 64-dim RoPE key per layer; stored here as BF16 */
  kvBytesPerToken: 61 * (512 + 64) * 2,
}

/** Bandwidths in GB/s for the memory-tier demo. */
export const TIERS = { hbm: 3000, ram: 80, ssd: 7 }

/** Decode speed of a dense model whose weights spill out of VRAM into RAM. */
export function offloadEstimate(gb: number, vram: number) {
  const usable = vram * 0.9
  const inGpu = Math.min(gb, usable)
  const inRam = Math.min(Math.max(0, gb - usable), 512)
  const onSsd = Math.max(0, gb - usable - 512)
  const sec = inGpu / TIERS.hbm + inRam / TIERS.ram + onSsd / TIERS.ssd
  return { inGpu, inRam, onSsd, tps: 1 / sec }
}

/** Roofline-style estimate for serving a V3-sized MoE. */
export function servingEstimate(o: { prompt: number; batch: number; ctx: number; mem: number; quant: Precision }) {
  const b = bytesOf(o.quant)
  const weights = V3.totalB * b
  const kv = (o.batch * o.ctx * V3.kvBytesPerToken) / 1e9
  const free = o.mem - weights - kv
  const bw = o.mem * 38 * 0.5 // GB/s: ~38 GB/s of HBM bandwidth per GB, half of it achieved
  const flops = o.mem * 14e12 * 0.3 // FP8 FLOP/s per GB of HBM, 30 % achieved
  // a larger batch touches more distinct experts, up to the full model
  const touched = weights * (1 - Math.pow(1 - V3.activeB / V3.totalB, o.batch))
  const kvRead = (o.batch * Math.min(o.ctx, o.prompt + 256) * V3.kvBytesPerToken) / 1e9
  const step = Math.max((touched + kvRead) / bw, (2 * V3.activeB * 1e9 * o.batch) / flops)
  const prefill = (2 * V3.activeB * 1e9 * o.prompt) / flops
  const ttft = 0.05 + prefill * (1 + o.batch / 2)
  const tpsUser = 1 / step
  return { weights, kv, free, fits: free >= 0, ttft, tpsUser, tpsTotal: tpsUser * o.batch }
}

export const softmax = (z: number[], temp = 1) => {
  const m = Math.max(...z)
  const e = z.map((v) => Math.exp((v - m) / Math.max(temp, 0.01)))
  const s = e.reduce((a, b) => a + b, 0)
  return e.map((v) => v / s)
}

/** Autoscaler: servers needed for a request rate (each handles ~12 requests/s in this demo). */
export const RPS_PER_SERVER = 12
export const MAX_SERVERS = 16
export const serversFor = (rps: number) => Math.min(MAX_SERVERS, Math.max(2, Math.ceil((rps * 1.2) / RPS_PER_SERVER)))
