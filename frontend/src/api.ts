/** An API call that did not succeed. `status` is 0 when no answer arrived at all. */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

/** Calls the wallet API and returns the JSON body. Every failure is thrown as an ApiError. */
export async function request<T>(method: string, path: string, body?: unknown, token?: string): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let res: Response
  let data: unknown
  try {
    res = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    data = await res.json().catch(() => null)
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.')
  }

  if (!res.ok) throw new ApiError(res.status, errorMessage(res, data))
  if (data === null) throw new ApiError(res.status, 'The server sent an unexpected answer.')
  return data as T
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
