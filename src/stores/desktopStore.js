import { defineStore } from 'pinia'

const POS_KEY = 'xp-desktop-state'
const BG_KEY = 'xp-desktop-bg'
const VOL_KEY = 'xp-desktop-volume'

function loadJson(key) {
  try { return JSON.parse(localStorage.getItem(key)) || {} } catch { return {} }
}

function loadStr(key) {
  return localStorage.getItem(key)
}

let nextZ = 100

export const useDesktopStore = defineStore('desktop', {
  state: () => ({
    positions: loadJson(POS_KEY),
    background: loadStr(BG_KEY) || 'bg-1',
    volume: parseFloat(localStorage.getItem(VOL_KEY)) || 0.8,
    windows: {
      browser: { state: 'open', focused: true, title: 'Народный Браузер', icon: 'fa-solid fa-globe' },
      recycle: { state: 'closed', focused: false, title: 'Корзина', icon: 'fa-solid fa-trash-can' },
      personalization: { state: 'closed', focused: false, title: 'Персонализация', icon: 'fa-solid fa-palette' },
    },
    focusedId: 'browser',
  }),

  getters: {
    pos: (s) => s.positions,
    openWindows: (s) => Object.entries(s.windows).filter(([, w]) => w.state !== 'closed'),
    taskItems() {
      return this.openWindows.map(([id, w]) => ({
        id,
        title: w.title,
        icon: w.icon,
        state: w.state,
        focused: id === this.focusedId,
      }))
    },
  },

  actions: {
    init() {
      this.$subscribe((_mutation, state) => {
        localStorage.setItem(POS_KEY, JSON.stringify(state.positions))
        localStorage.setItem(BG_KEY, state.background)
        localStorage.setItem(VOL_KEY, String(state.volume))
      })
    },

    openWindow(id) {
      const w = this.windows[id]
      if (!w) return
      w.state = 'open'
      this.focusWindow(id)
    },

    minimizeWindow(id) {
      const w = this.windows[id]
      if (!w) return
      w.state = 'minimized'
      if (this.focusedId === id) {
        this.focusedId = this.openWindows.find(([wid, win]) => wid !== id && win.state === 'open')?.[0] || null
      }
    },

    closeWindow(id) {
      const w = this.windows[id]
      if (!w) return
      w.state = 'closed'
      w.focused = false
      if (this.focusedId === id) {
        this.focusedId = this.openWindows.find(([wid, win]) => win.state === 'open')?.[0] || null
      }
    },

    focusWindow(id) {
      const w = this.windows[id]
      if (!w || w.state === 'closed') return
      if (w.state === 'minimized') w.state = 'open'
      this.focusedId = id
      nextZ++
      this.positions[`_${id}Z`] = nextZ
    },

    getZ(id) {
      return this.positions[`_${id}Z`] ?? 100
    },

    setPos(key, value) {
      this.positions[key] = value
    },

    setPosBatch(pairs) {
      Object.assign(this.positions, pairs)
    },

    setBackground(id) {
      this.background = id
    },

    resetAll() {
      this.positions = {}
      this.background = 'bg-1'
      this.volume = 0.8
      localStorage.removeItem(POS_KEY)
      localStorage.removeItem(BG_KEY)
      localStorage.removeItem(VOL_KEY)
    },
  },
})
