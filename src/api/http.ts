import type { ApiBusinessErrorBody } from './types'

export class ApiError extends Error {
  status?: number
  code?: string

  constructor(message: string, opts?: { status?: number; code?: string }) {
    super(message)
    this.name = 'ApiError'
    this.status = opts?.status
    this.code = opts?.code
  }
}

function isBusinessErrorBody(x: unknown): x is ApiBusinessErrorBody {
  if (!x || typeof x !== 'object') return false
  const anyX = x as any
  return (
    typeof anyX.error?.code === 'string' &&
    typeof anyX.error?.message === 'string'
  )
}

export async function fetchJson<T>(
  url: string,
  init?: RequestInit & { timeoutMs?: number },
): Promise<T> {
  const timeoutMs = init?.timeoutMs ?? 9000
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(init?.headers ?? {}),
      },
    })

    const contentType = res.headers.get('content-type') ?? ''
    const isJson = contentType.toLowerCase().includes('application/json')

    const body = isJson ? await res.json().catch(() => null) : await res.text().catch(() => '')

    if (!res.ok) {
      if (isBusinessErrorBody(body)) {
        throw new ApiError(body.error.message, { status: res.status, code: body.error.code })
      }
      const fallbackMessage =
        typeof body === 'string' && body.trim()
          ? body
          : `HTTP ${res.status} ao chamar API`
      throw new ApiError(fallbackMessage, { status: res.status })
    }

    return body as T
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw new ApiError('Timeout ao chamar API', { code: 'TIMEOUT' })
    }
    if (err instanceof ApiError) throw err
    throw new ApiError(err?.message || 'Falha ao chamar API', { code: 'NETWORK_ERROR' })
  } finally {
    clearTimeout(timeout)
  }
}

