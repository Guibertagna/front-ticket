<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import type { Socket } from 'socket.io-client'

import { ApiError } from '../api/http'
import { getState } from '../api/tickets'
import type { StateSnapshot, Ticket } from '../api/types'
import { connectSocket, type RealtimeEvents } from '../realtime/socket'
import { useSettingsStore } from '../stores/settings'

const settings = useSettingsStore()

const loading = ref(false)
const error = ref<string | null>(null)
const connected = ref(false)
const socketOk = ref<boolean | null>(null)
const lastUpdateAt = ref<string | null>(null)

const state = ref<StateSnapshot | null>(null)

const SOUND_KEY = 'service_ticket_sound_enabled'
const soundEnabled = ref(localStorage.getItem(SOUND_KEY) === 'true')
const soundReady = ref(false)
const soundError = ref<string | null>(null)

let socket: Socket<RealtimeEvents> | null = null
let audioCtx: AudioContext | null = null

const currentCode = computed(() => state.value?.currentCalled?.code ?? '—')

function formatTime(iso: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleTimeString()
}

async function loadSnapshot() {
  loading.value = true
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
    loading.value = false
  }
}

function upsertCalledTicket(ticket: Ticket) {
  if (!state.value) return
  state.value.currentCalled = { id: ticket.id, code: ticket.code, status: ticket.status }
  const next = [{ id: ticket.id, code: ticket.code, status: ticket.status }, ...(state.value.lastCalled ?? [])]
  const seen = new Set<string>()
  state.value.lastCalled = next.filter((t) => {
    if (seen.has(t.id)) return false
    seen.add(t.id)
    return true
  }).slice(0, 10)
}

async function ensureSoundReady() {
  soundError.value = null
  try {
    if (!audioCtx) {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext
      audioCtx = new Ctx()
    }
    await audioCtx.resume()
    soundReady.value = true
  } catch (e: any) {
    soundReady.value = false
    soundError.value = e?.message || 'Não foi possível habilitar o som.'
  }
}

function beep() {
  if (!audioCtx) return
  const ctx = audioCtx
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.value = 880
  gain.gain.value = 0.0001
  osc.connect(gain)
  gain.connect(ctx.destination)
  const now = ctx.currentTime
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(0.25, now + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18)
  osc.start(now)
  osc.stop(now + 0.22)
}

async function toggleSound() {
  soundEnabled.value = !soundEnabled.value
  localStorage.setItem(SOUND_KEY, String(soundEnabled.value))
  if (soundEnabled.value) await ensureSoundReady()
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
  socket.on('ticket.called', async ({ ticket }) => {
    upsertCalledTicket(ticket)
    lastUpdateAt.value = new Date().toISOString()
    if (soundEnabled.value) {
      if (!soundReady.value) await ensureSoundReady()
      if (soundReady.value) beep()
    }
  })
  socket.on('state.updated', ({ state: nextState }) => {
    state.value = nextState
    lastUpdateAt.value = new Date().toISOString()
  })
  socket.on('connect_error', (err: any) => {
    error.value = err?.message || 'Falha de conexão Socket.IO'
  })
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
  audioCtx?.close().catch(() => {})
  audioCtx = null
})
</script>

<template>
  <div class="panel">
    <div class="card">
      <div class="row">
        <div>
          <div style="font-weight: 800; font-size: 1.3rem">Painel</div>
          <div class="muted">
            Socket:
            <span :style="{ color: connected ? 'var(--ok)' : 'var(--danger)' }">
              {{ connected ? 'conectado' : 'desconectado' }}
            </span>
            <span v-if="socketOk !== null" class="muted"> (handshake: {{ socketOk ? 'ok' : 'erro' }})</span>
          </div>
        </div>
        <div style="display: flex; gap: 10px; flex-wrap: wrap">
          <button class="btn" type="button" :disabled="loading" @click="loadSnapshot">Recarregar</button>
          <button class="btn btnPrimary" type="button" @click="toggleSound">
            {{
              soundEnabled ? (soundReady ? 'Som: ligado (pronto)' : 'Som: ligado (toque para habilitar)') : 'Som: desligado'
            }}
          </button>
        </div>
      </div>

      <div v-if="error" class="noticeErr" style="margin-top: 12px" role="alert">{{ error }}</div>
      <div v-if="soundError" class="noticeErr" style="margin-top: 12px" role="alert">{{ soundError }}</div>
      <div v-if="soundEnabled && !soundReady" class="muted" style="margin-top: 10px">
        Por restrição do navegador, o som só funciona após uma interação do usuário (botão acima).
      </div>

      <div class="row" style="margin-top: 12px">
        <div>
          <div class="muted">Senha atual</div>
          <div class="ticketCode mono">{{ currentCode }}</div>
        </div>
        <div class="muted" style="text-align: right">
          <div>Última atualização</div>
          <div class="mono">{{ formatTime(lastUpdateAt) }}</div>
        </div>
      </div>
    </div>

    <div class="card" v-if="state">
      <div class="row">
        <div>
          <div style="font-weight: 750">Filas</div>
          <div class="muted">Aguardando por modalidade</div>
        </div>
        <div class="muted">
          Dia: <span class="mono">{{ state.serviceDay }}</span>
        </div>
      </div>

      <div style="margin-top: 12px; display: grid; gap: 10px">
        <div
          v-for="m in state.modes"
          :key="m.key"
          class="row"
          style="padding: 10px 12px; border-radius: 14px; border: 1px solid rgba(255, 255, 255, 0.1)"
        >
          <div>
            <div style="font-weight: 700">{{ m.name }}</div>
            <div class="muted mono">{{ m.key }} • {{ m.prefix }}</div>
          </div>
          <div style="font-weight: 900; font-size: 1.7rem" class="mono">{{ m.waitingCount }}</div>
        </div>
      </div>
    </div>

    <div class="card" v-if="state">
      <div style="font-weight: 750">Últimas chamadas</div>
      <div class="muted" style="margin-top: 6px" v-if="state.lastCalled.length === 0">—</div>
      <div v-else style="margin-top: 10px; display: grid; gap: 8px">
        <div
          v-for="t in state.lastCalled.slice(0, 8)"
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
.noticeErr {
  border: 1px solid rgba(251, 113, 133, 0.35);
  background: rgba(251, 113, 133, 0.12);
  border-radius: 14px;
  padding: 10px 12px;
}
</style>

