import { fetchJson } from './http'
import type { CallNextResponse, CreateTicketResponse, Mode, StateResponse } from './types'

function urlJoin(baseUrl: string, path: string): string {
  const b = baseUrl.replace(/\/+$/, '')
  const p = path.startsWith('/') ? path : `/${path}`
  return `${b}${p}`
}

export async function listModes(baseUrl: string): Promise<Mode[]> {
  return await fetchJson<Mode[]>(urlJoin(baseUrl, '/modes'))
}

export async function createTicket(baseUrl: string, modeKey: string): Promise<CreateTicketResponse> {
  return await fetchJson<CreateTicketResponse>(urlJoin(baseUrl, '/tickets'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ modeKey }),
    timeoutMs: 12000,
  })
}

export async function getState(baseUrl: string): Promise<StateResponse> {
  return await fetchJson<StateResponse>(urlJoin(baseUrl, '/state'))
}

export async function callNext(baseUrl: string): Promise<CallNextResponse> {
  return await fetchJson<CallNextResponse>(urlJoin(baseUrl, '/call/next'), {
    method: 'POST',
    timeoutMs: 12000,
  })
}

export async function callNextByMode(baseUrl: string, modeKey: string): Promise<CallNextResponse> {
  return await fetchJson<CallNextResponse>(urlJoin(baseUrl, `/call/next/${encodeURIComponent(modeKey)}`), {
    method: 'POST',
    timeoutMs: 12000,
  })
}

export async function recallTicket(baseUrl: string, ticketId: string): Promise<CallNextResponse> {
  return await fetchJson<CallNextResponse>(urlJoin(baseUrl, '/call/recall'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ticketId }),
    timeoutMs: 12000,
  })
}

export async function finishTicket(baseUrl: string, ticketId: string): Promise<unknown> {
  return await fetchJson<unknown>(urlJoin(baseUrl, `/tickets/${encodeURIComponent(ticketId)}/finish`), {
    method: 'POST',
    timeoutMs: 12000,
  })
}

