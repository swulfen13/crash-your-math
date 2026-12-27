import { setUp } from './problems'
import { readNotes } from './notes'
import { parseEquation } from './tasks'
import { reactions } from '../library/reactions'

const TIMEOUT_MS = 40_000

export interface DeviceReading {
  text: string
  /** 0 to 100, as the recognition rates itself. */
  confidence: number
}

/** Reads printed text in the browser. Loaded only when somebody uses a photo. Null when it does not work here. */
export async function readOnDevice(picture: string): Promise<DeviceReading | null> {
  let stop = () => {}
  const work = async (): Promise<DeviceReading> => {
    const { createWorker } = await import('tesseract.js')
    const base = `${location.origin}${import.meta.env.BASE_URL}ocr`
    const worker = await createWorker(['eng', 'deu'], 1, { workerPath: `${base}/worker.min.js`, corePath: base, langPath: base })
    stop = () => void worker.terminate()
    const { data } = await worker.recognize(picture)
    return { text: tidy(data.text), confidence: data.confidence }
  }
  const timeout = new Promise<null>((r) => setTimeout(() => r(null), TIMEOUT_MS))
  try {
    return await Promise.race([work(), timeout])
  } catch {
    return null
  } finally {
    stop()
  }
}

const formulas = (line: string) => {
  const e = parseEquation(line)
  return e && [...e.reactants, ...e.products].map((m) => m.formula).join()
}

/** A small 2 is often read as a comma, an arrow as a dash. Repaired only if a reaction from our library comes out, otherwise it would be a guess. */
function repairEquation(line: string): string {
  if (!line.includes('+')) return line
  const guess = line.replace(/(?<=[A-Za-z]),/g, '2').replace(/\s[-—–]+\s/, ' -> ')
  const found = formulas(guess)
  return found && reactions.some((r) => formulas(r.equation) === found) ? guess : line
}

/** Repairs what recognition typically gets wrong in formulas, and joins the lines of a paragraph. */
export function tidy(text: string): string {
  const density = /g\s?\/\s?cm/.test(text)
  const lines = text
    .split('\n')
    .map(repairEquation)
    .join('\n')
    // The number of the problem in the book.
    .replace(/^\s*[=\d]{1,3}[.)]\s+(?=\p{L})/u, '')
    .replace(/(\d\s?)Q(?!\w)/g, '$1Ω')
    .replace(/(?<=\p{Ll})B(?=\p{Ll})/gu, 'ß')
    // The raised plus of an ion.
    .replace(/^(?!.*=).*$/gm, (l) => l.replace(/\b([A-Z][a-z]?\d?)\*(?!\w|\s*[\d(])/g, '$1+'))
    .replace(/(?<=\/\s?)cm[?*”"“°®’'‘3]{1,2}/g, 'cm³')
    .replace(/(?<=\d\s?)cm[?*”"“°®’'‘](?=[?.,])/g, (m) => (density ? 'cm³' : m))
    .replace(/[—–−]/g, '-')
    .replace(/[|]/g, 'l')
    .replace(/\bk(?:m|rn)\s?\/\s?[hn]\b/g, 'km/h')
    // A raised 2 after m/s turns into all kinds of marks.
    .replace(/\bm\s?\/\s?s(?:[2?*”"“°’'‘]|\^2)(?!\w)/g, 'm/s²')
    .replace(/\b(cm|m)(?:3|\^3)(?!\w)/g, '$1³')
    .replace(/\s*(?:->|-->|=>|→)\s*/g, ' -> ')
    .split('\n')
    .map((l) => l.trim())
  const out: string[] = []
  let open = false
  for (const line of lines) {
    const maths = /=|->/.test(line) && !/\p{L}{4,}.*\p{L}{4,}/u.test(line)
    if (line && !maths && open) out[out.length - 1] += ` ${line}`
    else if (line) out.push(line)
    open = line !== '' && !maths
  }
  return out.join('\n')
}

/**
 * Good enough to show without asking the AI. A missing ² could turn 5 m/s² into a speed,
 * so a problem only counts when no number had to be assumed, apart from gravity and the best angle.
 */
export function trustworthy({ text, confidence }: DeviceReading): boolean {
  if (confidence < 60) return false
  const notes = readNotes(text)
  if (notes?.type === 'counts') return true
  if (notes?.type === 'problem') {
    const setup = setUp(notes.problem)
    if (setup) return setup.inputs.every((i) => i.said || ['g', 'w'].includes(i.quantity.symbol))
  }
  // Clearly printed, only not a problem we know. The AI would not change that.
  return confidence >= 85 && text.split(/\s+/).length >= 6 && notes === null
}
