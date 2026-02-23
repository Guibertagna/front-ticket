<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import type { Socket } from 'socket.io-client'

import { ApiError } from '../api/http'
import { callNext, callNextByMode, finishTicket, getState, recallTicket } from '../api/tickets'
import type { StateSnapshot } from '../api/types'
import { connectSocket, type RealtimeEvents } from '../realtime/socket'
import { useSettingsStore } from '../stores/settings'

const settings = useSettingsStore()

const loadingSnapshot = ref(false)
const actionBusy = ref(false)
const error = ref<string | null>(null)
const notice = ref<string | null>(null)

const connected = ref(false)
const socketOk = ref<boolean | null>(null)
const lastUpdateAt = ref<string | null>(null)

const state = ref<StateSnapshot | null>(null)

let socket: Socket<RealtimeEvents> | null = null

const currentCalledId = computed(() => state.value?.currentCalled?.id ?? null)
const currentCode = computed(() => state.value?.currentCalled?.code ?? '—')
const lastCalledCode = computed(() => state.value?.lastCalled?.[0]?.code ?? '—')

function formatTime(iso: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleTimeString()
}

async function loadSnapshot() {
  loadingSnapshot.value = true
  error.value = null
  try {
    const res = await getState(settings.baseUrl)
    state.value = res.state
    lastUpdateAt.value = new Date().toISOString()
  } catch (e) {
    const err = e as unknown
    if (err instanceof ApiError) error.value = `${err.code ? `${err.code}: ` : ''}${err.message}`
    else error.value = 'Falha ao carregar /state.'
  } finally {
    loadingSnapshot.value = false
  }
}

function connect() {
  error.value = null
  connected.value = false
  socketOk.value = null

  socket?.disconnect()
  socket = connectSocket(settings.baseUrl)

  socket.on('connect', () => {
    connected.value = true
  })
  socket.on('disconnect', () => {
    connected.value = false
  })
  socket.on('connected', ({ ok }) => {
    socketOk.value = ok
  })
  socket.on('state.updated', ({ state: nextState }) => {
    state.value = nextState
    lastUpdateAt.value = new Date().toISOString()
  })
  socket.on('connect_error', (err: any) => {
    error.value = err?.message || 'Falha de conexão Socket.IO'
  })
}

async function doCallGeneral() {
  actionBusy.value = true
  error.value = null
  notice.value = null
  try {
    const res = await callNext(settings.baseUrl)
    if (!res.ticket) {
      notice.value = 'Ninguém aguardando.'
      return
    }
    notice.value = `Chamou: ${res.ticket.code}`
  } catch (e) {
    const err = e as unknown
    if (err instanceof ApiError) error.value = `${err.code ? `${err.code}: ` : ''}${err.message}`
    else error.value = 'Falha ao chamar próxima.'
  } finally {
    actionBusy.value = false
  }
}

async function doCallMode(modeKey: 'RETIRADA' | 'LEVAR' | 'COMER') {
  actionBusy.value = true
  error.value = null
  notice.value = null
  try {
    const res = await callNextByMode(settings.baseUrl, modeKey)
    if (!res.ticket) {
      notice.value = `Sem senhas aguardando em ${modeKey}.`
      return
    }
    notice.value = `Chamou: ${res.ticket.code}`
  } catch (e) {
    const err = e as unknown
    if (err instanceof ApiError) error.value = `${err.code ? `${err.code}: ` : ''}${err.message}`
    else error.value = 'Falha ao chamar por modalidade.'
  } finally {
    actionBusy.value = false
  }
}

async function doRecall() {
  const ticketId = currentCalledId.value
  if (!ticketId) return

  actionBusy.value = true
  error.value = null
  notice.value = null
  try {
    const res = await recallTicket(settings.baseUrl, ticketId)
    notice.value = res.ticket ? `Rechamou: ${res.ticket.code}` : 'Rechamada enviada.'
  } catch (e) {
    const err = e as unknown
    if (err instanceof ApiError) error.value = `${err.code ? `${err.code}: ` : ''}${err.message}`
    else error.value = 'Falha ao rechamar.'
  } finally {
    actionBusy.value = false
  }
}

async function doFinish() {
  const ticketId = currentCalledId.value
  if (!ticketId) return

  actionBusy.value = true
  error.value = null
  notice.value = null
  try {
    await finishTicket(settings.baseUrl, ticketId)
    notice.value = 'Finalizado.'
  } catch (e) {
    const err = e as unknown
    if (err instanceof ApiError) error.value = `${err.code ? `${err.code}: ` : ''}${err.message}`
    else error.value = 'Falha ao finalizar.'
  } finally {
    actionBusy.value = false
  }
}

onMounted(async () => {
  await loadSnapshot()
  connect()
})

watch(
  () => settings.baseUrl,
  async () => {
    await loadSnapshot()
    connect()
  },
)

onUnmounted(() => {
  socket?.disconnect()
  socket = null
})
</script>

<template>
  <div class="panel">
    <div class="card">
      <div class="row">
        <div>
          <div style="font-weight: 800; font-size: 1.3rem">Atendimento</div>
          <div class="muted">
            Socket:
            <span :style="{ color: connected ? 'var(--ok)' : 'var(--danger)' }">
              {{ connected ? 'conectado' : 'desconectado' }}
            </span>
            <span v-if="socketOk !== null" class="muted"> (handshake: {{ socketOk ? 'ok' : 'erro' }})</span>
          </div>
        </div>
        <div style="display: flex; gap: 10px; flex-wrap: wrap">
          <button class="btn" type="button" :disabled="loadingSnapshot" @click="loadSnapshot">Recarregar</button>
        </div>
      </div>

      <div v-if="error" class="noticeErr" style="margin-top: 12px" role="alert">{{ error }}</div>
      <div v-if="notice" class="noticeOk" style="margin-top: 12px" role="status">{{ notice }}</div>

      <div class="row" style="margin-top: 14px">
        <div>
          <div class="muted">Senha atual</div>
          <div class="ticketCode mono">{{ currentCode }}</div>
        </div>
        <div class="muted" style="text-align: right">
          <div>Última chamada</div>
          <div class="mono" style="font-weight: 900; font-size: 1.35rem">{{ lastCalledCode }}</div>
          <div style="margin-top: 4px">Atualizado: <span class="mono">{{ formatTime(lastUpdateAt) }}</span></div>
        </div>
      </div>
    </div>

    <div class="card">
      <div style="font-weight: 750">Chamar próxima</div>
      <div class="muted" style="margin-top: 6px">Use geral ou por modalidade (R/L/C).</div>

      <div style="margin-top: 12px; display: grid; gap: 12px">
        <div class="row" style="justify-content: flex-start">
          <button class="btn btnPrimary bigButton" type="button" :disabled="actionBusy" @click="doCallGeneral">
            Chamar geral
          </button>
        </div>

        <div class="grid3">
          <button class="btn btnPrimary bigButton" type="button" :disabled="actionBusy" @click="doCallMode('RETIRADA')">
            Chamar R (Retirada)
          </button>
          <button class="btn btnPrimary bigButton" type="button" :disabled="actionBusy" @click="doCallMode('LEVAR')">
            Chamar L (Levar)
          </button>
          <button class="btn btnPrimary bigButton" type="button" :disabled="actionBusy" @click="doCallMode('COMER')">
            Chamar C (Comer)
          </button>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="row">
        <div>
          <div style="font-weight: 750">Ações</div>
          <div class="muted">Usa a senha atual (CALLED).</div>
        </div>
        <div class="muted">
          TicketId: <span class="mono">{{ currentCalledId ?? '—' }}</span>
        </div>
      </div>

      <div style="margin-top: 12px; display: flex; gap: 10px; flex-wrap: wrap">
        <button class="btn" type="button" :disabled="actionBusy || !currentCalledId" @click="doRecall">
          Rechamar
        </button>
        <button class="btn btnDanger" type="button" :disabled="actionBusy || !currentCalledId" @click="doFinish">
          Finalizar
        </button>
      </div>
    </div>

    <div class="card" v-if="state">
      <div style="font-weight: 750">Últimas chamadas</div>
      <div class="muted" style="margin-top: 6px" v-if="state.lastCalled.length === 0">—</div>
      <div v-else style="margin-top: 10px; display: grid; gap: 8px">
        <div
          v-for="t in state.lastCalled.slice(0, 10)"
          :key="t.id"
          class="row"
          style="padding: 10px 12px; border-radius: 14px; border: 1px solid rgba(255, 255, 255, 0.1)"
        >
          <div class="mono" style="font-weight: 900; font-size: 1.25rem">{{ t.code }}</div>
          <div class="muted mono">{{ t.status }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.noticeOk {
  border: 1px solid rgba(52, 211, 153, 0.35);
  background: rgba(52, 211, 153, 0.12);
  border-radius: 14px;
  padding: 10px 12px;
}
.noticeErr {
  border: 1px solid rgba(251, 113, 133, 0.35);
  background: rgba(251, 113, 133, 0.12);
  border-radius: 14px;
  padding: 10px 12px;
}
</style>

