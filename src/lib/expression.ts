/** Reads a line of maths the way a student writes it. Returns null instead of guessing. */
export type Env = Record<string, number>
type Token = { type: 'num'; value: number } | { type: 'name' | 'op'; value: string }

const SUBSCRIPT: Record<string, string> = { '₀': '0', '½': '(1/2)', '²': '^2', '³': '^3' }

function tokenize(text: string): Token[] | null {
  const src = text
    .replace(/[₀½²³]/g, (c) => SUBSCRIPT[c])
    .replace(/[−–]/g, '-')
    .replace(/[·×⋅]/g, '*')
    .replace(/[÷:]/g, '/')
    .replace(/(\d),(\d)/g, '$1.$2')
  const tokens: Token[] = []
  const re = /\s*(?:(\d+(?:\.\d+)?|\.\d+)|(v_?0|[vast])|([-+*/^()]))/y
  while (re.lastIndex < src.trimEnd().length) {
    const m = re.exec(src)
    if (!m) return null
    if (m[1]) tokens.push({ type: 'num', value: Number(m[1]) })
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
    while (tokens![i]?.type === 'name' || isOp('(')) left *= power()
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
    if (t?.type === 'name' && t.value in env) return env[t.value]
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

/** Value of `target` that makes the line true. Handles lines that are linear in target or in 1/target. */
export function solveFor(line: string, target: string, env: Env): number | null {
  const sides = line.split('=')
  if (sides.length > 2) return null
  const known = { ...env }
  delete known[target]
  // With v0 in the line, plain v is the final speed (0). Without it, v is the starting speed.
  known.v = /v\s*_?[0₀]/.test(line) ? 0 : env.v0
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
  return inverse ? 1 / inverse : null
}
