<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

import { ApiError } from '../api/http'
import { createTicket, listModes } from '../api/tickets'
import type { Mode, Ticket } from '../api/types'
import { useSettingsStore } from '../stores/settings'

const settings = useSettingsStore()

const loading = ref(false)
const emittingKey = ref<string | null>(null)
const modes = ref<Mode[]>([])
const ticket = ref<Ticket | null>(null)
const error = ref<string | null>(null)

const activeModes = computed(() => modes.value.filter((m) => m.active))
const hasActiveModes = computed(() => activeModes.value.length > 0)

function shortLabel(m: Mode): string {
  if (m.key === 'RETIRADA') return 'Retirada'
  if (m.key === 'LEVAR') return 'Levar'
  if (m.key === 'COMER') return 'Comer'
  return m.name
}

function formatDateTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString()
}

async function load() {
  loading.value = true
  error.value = null
  try {
    modes.value = await listModes(settings.baseUrl)
  } catch (e) {
    const err = e as unknown
    if (err instanceof ApiError) error.value = `${err.code ? `${err.code}: ` : ''}${err.message}`
    else error.value = 'Falha ao carregar modalidades.'
  } finally {
    loading.value = false
  }
}

async function emit(modeKey: string) {
  emittingKey.value = modeKey
  error.value = null
  try {
    const res = await createTicket(settings.baseUrl, modeKey)
    ticket.value = res.ticket
  } catch (e) {
    const err = e as unknown
    if (err instanceof ApiError) error.value = `${err.code ? `${err.code}: ` : ''}${err.message}`
    else error.value = 'Falha ao emitir senha.'
  } finally {
    emittingKey.value = null
  }
}

function emitAnother() {
  ticket.value = null
}

onMounted(load)
</script>

<template>
  <div class="panel">
    <div class="card">
      <div class="row">
        <div>
          <div style="font-weight: 800; font-size: 1.3rem">Retirar senha</div>
          <div class="muted">Escolha uma modalidade.</div>
        </div>
        <button class="btn" type="button" :disabled="loading" @click="load">Atualizar</button>
      </div>

      <div v-if="error" class="noticeErr" style="margin-top: 12px" role="alert">{{ error }}</div>

      <div v-if="loading" class="muted" style="margin-top: 12px">Carregando modalidades…</div>

      <div v-else style="margin-top: 12px">
        <div v-if="!hasActiveModes" class="muted">
          Nenhuma modalidade ativa retornou da API. Verifique o back-end em <span class="mono">{{ settings.baseUrl }}</span>.
        </div>

        <div v-else class="grid3">
          <button
            v-for="m in activeModes"
            :key="m.key"
            class="btn btnPrimary bigButton"
            type="button"
            :disabled="!!emittingKey"
            @click="emit(m.key)"
          >
            <div style="display: grid; gap: 6px">
              <div>{{ shortLabel(m) }}</div>
              <div class="muted mono" style="font-weight: 600">{{ m.prefix }}</div>
            </div>
          </button>
        </div>
      </div>

      <div v-if="emittingKey" class="muted" style="margin-top: 12px">
        Emitindo senha…
      </div>
    </div>

    <div v-if="ticket" class="card">
      <div class="muted">Sua senha</div>
      <div class="ticketCode mono" style="margin-top: 6px" aria-live="polite">{{ ticket.code }}</div>
      <div class="muted" style="margin-top: 6px">
        Emitida em <span class="mono">{{ formatDateTime(ticket.created_at) }}</span>
      </div>
      <div class="muted" style="margin-top: 6px">Aguarde ser chamado no painel.</div>

      <div class="row" style="margin-top: 12px">
        <button class="btn" type="button" @click="emitAnother">Emitir outra</button>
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

