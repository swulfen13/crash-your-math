import { keyFor, recall, remember } from './cache'

export type ApiErrorKind =
  | 'rate_limit'
  | 'invalid'
  | 'upstream'
  | 'config'
  | 'network'
  | 'too_large'
  | 'bad_request'

export class ApiError extends Error {
  kind: ApiErrorKind
  constructor(kind: ApiErrorKind) {
    super(kind)
    this.kind = kind
  }
}

const KNOWN: ApiErrorKind[] = ['rate_limit', 'invalid', 'upstream', 'config', 'too_large']
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** The same picture is only ever sent once from this browser. */
export async function readOnce<T>(path: string, body: object): Promise<T> {
  const key = await keyFor(path, JSON.stringify(body))
  const known = recall(key)
  if (known !== undefined) return known as T
  const fresh = await postJson<T>(path, body)
  remember(key, fresh)
  return fresh
}

export async function postJson<T>(
  path: string,
  body: unknown,
  opts: { onRetry?: (attempt: number) => void; retryDelayMs?: number } = {},
): Promise<T> {
  const delay = opts.retryDelayMs ?? 4000
  for (let attempt = 0; ; attempt++) {
    let res: Response
    try {
      res = await fetch(path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      })
    } catch {
      throw new ApiError('network')
    }
    if (res.ok) return (await res.json()) as T
    if (res.status === 429 && attempt < 1) {
      opts.onRetry?.(attempt + 1)
      await sleep(delay)
      continue
    }
    let kind: ApiErrorKind = res.status === 413 ? 'too_large' : res.status === 400 ? 'bad_request' : 'upstream'
    try {
      const data = await res.json()
      if (KNOWN.includes(data?.error)) kind = data.error
    } catch {
      /* non-JSON body */
    }
    throw new ApiError(kind)
  }
}

export function friendlyMessage(e: unknown): string {
  switch (e instanceof ApiError ? e.kind : 'upstream') {
    case 'rate_limit':
      return 'Too many sheets at once. Wait a minute and try again, or type your answer.'
    case 'network':
      return 'No connection. You can still type your answer.'
    case 'too_large':
      return 'This picture is too big. Try a smaller one.'
    case 'config':
      return 'Reading sheets is not set up here. Type your answer or try the example sheet.'
    default:
      return 'I could not read the sheet. Try again with a sharper picture, or type your answer.'
  }
}
