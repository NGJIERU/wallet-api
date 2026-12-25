/** An API call that did not succeed. `status` is 0 when no answer arrived at all. */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export interface RequestOptions {
  body?: unknown
  token?: string
  /** Required by the API for deposits, withdrawals and transfers. The same key never moves money twice. */
  idempotencyKey?: string
}

const TIMEOUT_MS = 20_000

/** Calls the wallet API and returns the JSON body. Every failure is thrown as an ApiError. */
export async function request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
  const { body, token, idempotencyKey } = options
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey

  let res: Response
  let data: unknown
  try {
    res = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    const text = await res.text()
    data = parseJson(text)
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.')
  }

  if (!res.ok) throw new ApiError(res.status, errorMessage(res, data))
  if (data === null) throw new ApiError(res.status, 'The server sent an unexpected answer.')
  return data as T
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

function errorMessage(res: Response, data: unknown): string {
  if (res.status === 429) {
    const seconds = Number(res.headers.get('Retry-After'))
    return seconds > 0
      ? `Too many attempts. Try again in ${seconds} ${seconds === 1 ? 'second' : 'seconds'}.`
      : 'Too many attempts. Try again in a moment.'
  }
  // Below 500 the API explains the problem in `detail` (RFC 9457).
  const detail = (data as { detail?: unknown } | null)?.detail
  if (res.status < 500 && typeof detail === 'string') return detail
  return 'Something went wrong on the server. Please try again.'
}
