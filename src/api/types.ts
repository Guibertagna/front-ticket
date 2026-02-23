export type Mode = {
  key: string
  name: string
  prefix: string
  active: boolean
}

export type Ticket = {
  id: string
  service_day: string
  mode_id: number
  seq: number
  code: string
  status: 'WAITING' | 'CALLED' | 'DONE' | string
  created_at: string
  called_at: string | null
  last_called_at: string | null
  done_at: string | null
  call_count: number
  counter_number: number | null
  mode_key: string
  mode_name: string
  mode_prefix: string
}

export type CreateTicketResponse = {
  ticket: Ticket
}

export type CallNextResponse = {
  ticket: Ticket | null
}

export type PanelModeState = {
  key: string
  name: string
  prefix: string
  waitingCount: number
}

export type StateSnapshot = {
  serviceDay: string
  modes: PanelModeState[]
  currentCalled: { id: string; code: string; status: string } | null
  lastCalled: Array<{ id: string; code: string; status: string }>
}

export type StateResponse = {
  state: StateSnapshot
}

export type ApiBusinessErrorBody = {
  error: { code: string; message: string }
}
