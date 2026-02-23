import { createRouter, createWebHistory } from 'vue-router'

import KioskView from '../views/KioskView.vue'
import PanelView from '../views/PanelView.vue'
import SettingsView from '../views/SettingsView.vue'
import AttendView from '../views/AttendView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/kiosk' },
    { path: '/kiosk', name: 'kiosk', component: KioskView },
    { path: '/panel', name: 'panel', component: PanelView },
    { path: '/attend', name: 'attend', component: AttendView },
    { path: '/settings', name: 'settings', component: SettingsView },
    { path: '/:pathMatch(.*)*', redirect: '/kiosk' },
  ],
})

export default router
