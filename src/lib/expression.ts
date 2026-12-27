import type { Env } from './tasks'

/** Reads a line of maths the way a student writes it. Returns null instead of guessing. */
type Token = { type: 'num'; value: number } | { type: 'name' | 'op'; value: string }

const SPECIAL: Record<string, string> = { '₀': '0', '₁': '1', '₂': '2', '½': '(1/2)' }
const RAISED = '⁰¹²³⁴⁵⁶⁷⁸⁹'
/** Functions become one character, so their letters are never mistaken for quantities. Angles are in degrees. */
const FUNCTIONS: Record<string, (deg: number) => number> = {
  σ: (d) => Math.sin((d * Math.PI) / 180),
  κ: (d) => Math.cos((d * Math.PI) / 180),
  τ: (d) => Math.tan((d * Math.PI) / 180),
  λ: Math.log10,
}
const shortNames = (text: string) => text.replace(/sqrt/gi, '√').replace(/log(?:_?10(?=\s*\()|₁₀)?|lg/gi, 'λ').replace(/pi/gi, 'π').replace(/sin/gi, 'σ').replace(/cos/gi, 'κ').replace(/tan/gi, 'τ')
const V0 = /v\s*_?[0₀]/g

function tokenize(text: string): Token[] | null {
  const src = shortNames(text)
    .replace(/°/g, '')
    .replace(/⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (run) => `^${[...run].map((c) => (c === '⁻' ? '-' : RAISED.indexOf(c))).join('')}`)
    .replace(/[₀₁₂½]/g, (c) => SPECIAL[c])
    .replace(/[−–]/g, '-')
    .replace(/[·×⋅]/g, '*')
    .replace(/[÷:]/g, '/')
    .replace(/(\d),(\d)/g, '$1.$2')
  const tokens: Token[] = []
  const re = /\s*(?:(\d+(?:\.\d+)?|\.\d+)|(v_?0|[a-zA-Z][12]|[a-zA-Zρπ])|([-+*/^()√σκτλ]))/y
  while (re.lastIndex < src.trimEnd().length) {
    const m = re.exec(src)
    if (!m) return null
    if (m[1]) tokens.push({ type: 'num', value: /^3\.14\d*$/.test(m[1]) ? Math.PI : Number(m[1]) })
    else if (m[2]) tokens.push({ type: 'name', value: m[2].replace('_', '') })
    else tokens.push({ type: 'op', value: m[3] })
  }
  return tokens
}

export function evaluate(text: string, env: Env): number | null {
  const tokens = tokenize(text)
  if (!tokens?.length) return null
  let i = 0
  const isOp = (...ops: string[]) => tokens[i]?.type === 'op' && ops.includes(tokens[i].value as string)

  function sum(): number {
    let left = product()
    while (isOp('+', '-')) left = tokens![i++].value === '+' ? left + product() : left - product()
    return left
  }
  function product(): number {
    let left = signed()
    while (isOp('*', '/')) left = tokens![i++].value === '*' ? left * signed() : left / signed()
    return left
  }
  function signed(): number {
    if (isOp('-')) return i++, -signed()
    if (isOp('+')) return i++, signed()
    return adjacent()
  }
  // "2a" binds tighter than "/", so v²/2a means v²/(2a), as it does on paper.
  function adjacent(): number {
    let left = power()
    while (tokens![i]?.type === 'name' || isOp('(', '√', 'σ', 'κ', 'τ', 'λ')) left *= power()
    return left
  }
  function power(): number {
    const base = atom()
    if (!isOp('^')) return base
    i++
    if (isOp('-')) return i++, base ** -atom()
    return base ** atom()
  }
  function atom(): number {
    const t = tokens![i++]
    if (t?.type === 'num') return t.value
    if (t?.type === 'name' && t.value === 'π') return Math.PI
    if (t?.type === 'name' && t.value in env) return env[t.value]
    if (t?.type === 'op' && t.value === '√') return Math.sqrt(atom())
    if (t?.type === 'op' && t.value in FUNCTIONS) return FUNCTIONS[t.value](isOp('(') ? atom() : adjacent())
    if (t?.type === 'op' && t.value === '(') {
      const inner = sum()
      if (!isOp(')')) throw new SyntaxError()
      i++
      return inner
    }
    throw new SyntaxError()
  }

  try {
    const value = sum()
    return i === tokens.length && Number.isFinite(value) ? value : null
  } catch {
    return null
  }
}

/** Rewrites letters such as d for s, so every line uses the letters of the task. */
export function withLetters(line: string, aliases: Record<string, string>): string {
  let out = shortNames(line)
  for (const [from, to] of Object.entries(aliases)) out = from === 'v0' ? out.replace(V0, to) : out.replaceAll(from, to)
  return out
}

/** Value of `target` that makes the line true. Handles lines that are linear in target, 1/target or target². */
export function solveFor(line: string, target: string, env: Env): number | null {
  const sides = line.split('=')
  if (sides.length > 2) return null
  const known = { ...env }
  delete known[target]
  // With v0 in the line, plain v is the final speed (0). Without it, v is the starting speed.
  if ('v0' in known && target !== 'v') known.v = line.search(V0) >= 0 ? 0 : known.v0
  if (sides.length === 1) return evaluate(line, known)

  const gap = (x: number) => {
    const left = evaluate(sides[0], { ...known, [target]: x })
    const right = evaluate(sides[1], { ...known, [target]: x })
    return left === null || right === null ? null : left - right
  }
  const root = (f: (x: number) => number | null) => {
    const [a, b, c] = [f(1), f(2), f(3)]
    if (a === null || b === null || c === null) return null
    const slope = b - a
    const scale = Math.max(Math.abs(a), Math.abs(b), Math.abs(c))
    if (Math.abs(slope) <= 1e-12 * scale || Math.abs(c - b - slope) > 1e-9 * scale) return null
    return 1 - a / slope
  }
  const direct = root(gap)
  if (direct !== null) return direct
  const inverse = root((u) => gap(1 / u))
  if (inverse) return 1 / inverse
  const squared = root((u) => gap(Math.sqrt(u)))
  return squared !== null && squared > 0 ? Math.sqrt(squared) : null
}

/** Values along a line such as "s = 400/10 = 40": [40, 40]. */
export function chain(line: string, target: string, env: Env): number[] | null {
  const sides = line.split('=')
  const known = { ...env }
  delete known[target]
  const parts = sides[0].trim() === target ? sides.slice(1) : sides
  const values = parts.map((p) => evaluate(p, known))
  if (values.length && values.every((v) => v !== null)) return values
  const solved = sides.length === 2 ? solveFor(line, target, env) : null
  return solved === null ? null : [solved]
}
