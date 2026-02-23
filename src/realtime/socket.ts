import { io, type Socket } from 'socket.io-client'

import type { StateSnapshot, Ticket } from '../api/types'

export type ConnectedPayload = { ok: boolean }
export type TicketPayload = { ticket: Ticket }
export type StateUpdatedPayload = { state: StateSnapshot }

export type RealtimeEvents = {
  connected: (payload: ConnectedPayload) => void
  'ticket.created': (payload: TicketPayload) => void
  'ticket.called': (payload: TicketPayload) => void
  'ticket.recalled': (payload: TicketPayload) => void
  'ticket.finished': (payload: TicketPayload) => void
  'state.updated': (payload: StateUpdatedPayload) => void
}

export function connectSocket(baseUrl: string): Socket<RealtimeEvents> {
  return io(baseUrl, {
    transports: ['websocket', 'polling'],
    timeout: 8000,
    reconnection: true,
    reconnectionDelayMax: 5000,
  })
}

