/**
 * Which local models should run well on this computer, from its memory and
 * graphics card (`readSystemInfo`). A starting point, not a verdict: sizes
 * are for the usual 4-bit downloads, and new models come out all the time.
 */
import type { SystemInfo } from '@/lib/platform/systemInfo'

/** A model worth suggesting for writing. */
export interface LocalModel {
  name: string
  /** Its name in Ollama (`ollama pull <tag>`). */
  ollama: string
  /** What to search for in LM Studio. */
  lmStudio: string
  /** Memory it needs at 4-bit, in GB. */
  size: number
  note: string
}

/** Models suggested for writing, smallest first. */
export const LOCAL_MODELS: readonly LocalModel[] = [
  { name: 'Llama 3.2 3B', ollama: 'llama3.2:3b', lmStudio: 'llama-3.2-3b-instruct', size: 2.0, note: 'Small and quick. Fine for chat; thin on prose.' },
  { name: 'Gemma 3 4B', ollama: 'gemma3:4b', lmStudio: 'gemma-3-4b', size: 3.3, note: 'The best of the small ones for writing help.' },
  { name: 'Llama 3.1 8B', ollama: 'llama3.1:8b', lmStudio: 'llama-3.1-8b-instruct', size: 4.9, note: 'A dependable all-rounder.' },
  { name: 'Qwen3 8B', ollama: 'qwen3:8b', lmStudio: 'qwen3-8b', size: 5.2, note: 'Follows instructions well; good at doing things for you.' },
  { name: 'Mistral Nemo 12B', ollama: 'mistral-nemo', lmStudio: 'mistral-nemo-instruct', size: 7.1, note: 'A favorite for fiction, with a long memory for the chapter.' },
  { name: 'Gemma 3 12B', ollama: 'gemma3:12b', lmStudio: 'gemma-3-12b', size: 8.1, note: 'Natural prose and thoughtful feedback.' },
  { name: 'Qwen3 14B', ollama: 'qwen3:14b', lmStudio: 'qwen3-14b', size: 9.3, note: 'Sharp at structure and consistency.' },
  { name: 'Mistral Small 24B', ollama: 'mistral-small:24b', lmStudio: 'mistral-small-24b', size: 14, note: 'Close to the cloud models for most writing help.' },
  { name: 'Gemma 3 27B', ollama: 'gemma3:27b', lmStudio: 'gemma-3-27b', size: 17, note: 'Rich, careful prose; needs a big graphics card.' },
  { name: 'Qwen3 32B', ollama: 'qwen3:32b', lmStudio: 'qwen3-32b', size: 20, note: 'The strongest here; needs a big graphics card.' },
]

/** Room left beside a model for the conversation itself (its context), in GB. */
const HEADROOM_GB = 1.5

/** Least graphics memory worth running a model on, in GB. */
const MIN_VRAM_GB = 3.5

const GB = 1024 ** 3

/** Where a model would run, and how much memory it would have. */
export interface ModelBudget {
  /** On the graphics card (fast), or the processor and main memory (slower). */
  on: 'gpu' | 'cpu'
  gb: number
  /** The graphics card, when `on` is 'gpu'. */
  gpu?: string
}

/**
 * The memory a model could use: the largest graphics card's own memory if it
 * has enough, else half the main memory (the rest is for the system and
 * Inkwell). Null when neither is known.
 */
export function modelBudget(info: SystemInfo): ModelBudget | null {
  const best = [...info.gpus].sort((a, b) => b.vram - a.vram)[0]
  if (best && best.vram / GB >= MIN_VRAM_GB) return { on: 'gpu', gb: best.vram / GB, gpu: best.name }
  if (info.memory) return { on: 'cpu', gb: info.memory / GB / 2 }
  return null
}

/**
 * Up to `max` models that fit the budget, largest first. If none fit, the
 * smallest, so there's always something to try.
 */
export function suggestModels(budget: ModelBudget | null, max = 3): LocalModel[] {
  if (!budget) return LOCAL_MODELS.filter((m) => ['gemma3:4b', 'qwen3:8b', 'gemma3:12b'].includes(m.ollama))
  const fits = LOCAL_MODELS.filter((m) => m.size + HEADROOM_GB <= budget.gb)
  return fits.length ? fits.slice(-max).reverse() : [LOCAL_MODELS[0]]
}

/** A size in GB for people: "12 GB", "7.5 GB". */
export function formatGb(gb: number): string {
  return `${gb >= 10 ? Math.round(gb) : Math.round(gb * 10) / 10} GB`
}

/** One line about the computer: "32 GB memory · NVIDIA GeForce RTX 4070 (12 GB)". */
export function describeSystem(info: SystemInfo): string {
  const parts: string[] = []
  if (info.memory) parts.push(`${info.memoryAtLeast ? 'at least ' : ''}${formatGb(info.memory / GB)} memory`)
  for (const g of info.gpus) parts.push(g.vram ? `${g.name} (${formatGb(g.vram / GB)})` : g.name)
  return parts.join(' · ') || "Couldn't read this computer's memory or graphics card."
}
