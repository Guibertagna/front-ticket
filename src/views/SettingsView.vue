<script setup lang="ts">
import { computed, ref } from 'vue'

import { ApiError } from '../api/http'
import { listModes } from '../api/tickets'
import { useSettingsStore } from '../stores/settings'

const settings = useSettingsStore()

const input = ref(settings.baseUrl)
const saving = ref(false)
const testing = ref(false)
const message = ref<string | null>(null)
const error = ref<string | null>(null)

function normalizeBaseUrl(raw: string): string {
  let v = raw.trim()
  if (!v) return v
  if (!/^https?:\/\//i.test(v)) v = `http://${v}`
  v = v.replace(/\/+$/, '')
  return v
}

const normalizedPreview = computed(() => normalizeBaseUrl(input.value))

async function onSave() {
  saving.value = true
  message.value = null
  error.value = null
  try {
    settings.setBaseUrl(input.value)
    message.value = 'Salvo.'
  } finally {
    saving.value = false
  }
}

async function onResetEnv() {
  message.value = null
  error.value = null
  settings.resetToEnv()
  input.value = settings.baseUrl
  message.value = 'Restaurado para o padrão do .env.'
}

async function onTest() {
  testing.value = true
  message.value = null
  error.value = null
  try {
    const baseUrl = normalizeBaseUrl(input.value)
    const modes = await listModes(baseUrl)
    message.value = `OK: /modes respondeu (${modes.length} modalidades).`
  } catch (e) {
    const err = e as unknown
    if (err instanceof ApiError) error.value = `${err.code ? `${err.code}: ` : ''}${err.message}`
    else error.value = 'Falha ao testar.'
  } finally {
    testing.value = false
  }
}

function useExample() {
  input.value = 'http://192.168.0.118:3000'
}
</script>

<template>
  <div class="panel">
    <div class="card">
      <div class="row">
        <div>
          <div style="font-weight: 750; font-size: 1.1rem">Configurações</div>
          <div class="muted">Defina o endereço do back-end (mesmo host/porta do Socket.IO).</div>
        </div>
        <button class="btn" type="button" @click="useExample">Usar exemplo</button>
      </div>

      <div style="margin-top: 12px; display: grid; gap: 10px">
        <label style="display: grid; gap: 6px">
          <span class="muted">API Base URL</span>
          <input
            v-model="input"
            class="input"
            inputmode="url"
            placeholder="http://192.168.0.118:3000"
            autocomplete="off"
            spellcheck="false"
          />
          <span class="muted">Prévia: <code class="mono">{{ normalizedPreview }}</code></span>
        </label>

        <div class="row">
          <div style="display: flex; gap: 10px; flex-wrap: wrap">
            <button class="btn btnPrimary" type="button" :disabled="saving" @click="onSave">
              Salvar
            </button>
            <button class="btn" type="button" :disabled="testing" @click="onTest">Testar</button>
            <button class="btn btnDanger" type="button" @click="onResetEnv">Reset (.env)</button>
          </div>
        </div>

        <div v-if="message" class="noticeOk" role="status">{{ message }}</div>
        <div v-if="error" class="noticeErr" role="alert">{{ error }}</div>
      </div>
    </div>

    <div class="card">
      <div style="font-weight: 700">Dica</div>
      <div class="muted" style="margin-top: 6px">
        Se você digitar só <code class="mono">192.168.0.118:3000</code>, o app adiciona
        <code class="mono">http://</code> automaticamente ao salvar.
      </div>
    </div>
  </div>
</template>

<style scoped>
.input {
  width: 100%;
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.06);
  color: rgba(255, 255, 255, 0.92);
  padding: 12px 14px;
  font-size: 1rem;
}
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

