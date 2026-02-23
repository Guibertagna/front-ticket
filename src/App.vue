<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, RouterView } from 'vue-router'

import { useSettingsStore } from './stores/settings'

const settings = useSettingsStore()
const apiBaseUrl = computed(() => settings.baseUrl)
</script>

<template>
  <div class="appShell">
    <header class="appHeader">
      <div class="appTitle">Senhas</div>
      <nav class="appNav" aria-label="Navegação">
        <RouterLink class="appNavLink" to="/kiosk">Retirar senha</RouterLink>
        <RouterLink class="appNavLink" to="/panel">Painel</RouterLink>
        <RouterLink class="appNavLink" to="/attend">Atendimento</RouterLink>
        <RouterLink class="appNavLink" to="/settings">Config</RouterLink>
      </nav>
    </header>

    <main class="appMain">
      <RouterView />
    </main>

    <footer class="appFooter">
      <span class="muted">API</span>
      <code class="mono">{{ apiBaseUrl }}</code>
    </footer>
  </div>
</template>
