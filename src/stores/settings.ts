import { defineStore } from 'pinia'

const STORAGE_KEY = 'service_ticket_base_url'

function normalizeBaseUrl(raw: string): string {
  let v = raw.trim()
  if (!v) return v

  if (!/^https?:\/\//i.test(v)) v = `http://${v}`
  v = v.replace(/\/+$/, '')
  return v
}

function loadInitialBaseUrl(): string {
  const fromStorage = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null
  if (fromStorage) return normalizeBaseUrl(fromStorage)

  const fromEnv = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? ''
  return normalizeBaseUrl(fromEnv) || 'http://192.168.0.118:3000'
}

export const useSettingsStore = defineStore('settings', {
  state: () => ({
    baseUrl: loadInitialBaseUrl(),
  }),
  actions: {
    setBaseUrl(next: string) {
      this.baseUrl = normalizeBaseUrl(next)
      localStorage.setItem(STORAGE_KEY, this.baseUrl)
    },
    resetToEnv() {
      const fromEnv = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? ''
      this.baseUrl = normalizeBaseUrl(fromEnv) || 'http://192.168.0.118:3000'
      localStorage.setItem(STORAGE_KEY, this.baseUrl)
    },
  },
})
