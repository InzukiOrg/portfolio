<script setup>
import { ref, computed, provide, onMounted, onUnmounted } from 'vue'
import XpSidebar from './XpSidebar.vue'
import XpClock from './XpClock.vue'
import PersonalizationWindow from './PersonalizationWindow.vue'
import MusicPlayer from './MusicPlayer.vue'
import { pageById, pageUrl, resolveAddress, views } from '../data/pages'
import {
  GRID,
  ICON_DEFAULTS,
  WIDGET_COLS,
  WIDGET_ROWS,
  getWidgetDefaultPosition,
  initDesktopLayout,
  areasOverlap,
} from '../composables/useDesktopState'
import { useDraggable } from '../composables/useDraggable'
import { useXpWindow } from '../composables/useXpWindow'
import { useDesktopStore } from '../stores/desktopStore'

const store = useDesktopStore()
const assetBase = import.meta.env.BASE_URL

const xpWindow = ref(null)
const titlebar = ref(null)
const browserShortcut = ref(null)
const recycleBinIcon = ref(null)
const desktopWidget = ref(null)
const rbWindow = ref(null)
const rbTitlebar = ref(null)
const startMenu = ref(null)
const startMenuOpen = ref(false)
const shuttingDown = ref(false)
const shutdownDone = ref(false)
const loggingIn = ref(false)

function shutdown() {
  startMenuOpen.value = false
  shuttingDown.value = true
  loggingIn.value = false
  setTimeout(() => { shutdownDone.value = true }, 1500)
}

function login() {
  loggingIn.value = true
  setTimeout(() => {
    loggingIn.value = false
    shutdownDone.value = false
    shuttingDown.value = false
  }, 1500)
}

const rbOpen = computed({
  get: () => store.windows.recycle.state === 'open',
  set: (v) => v ? store.openWindow('recycle') : store.closeWindow('recycle'),
})

const addressValue = ref('')
const statusMessage = ref('🔒 Done')
const statusError = ref(false)
const mainContent = ref(null)

const ctxMenu = ref(null)
const ctxVisible = ref(false)
const ctxX = ref(0)
const ctxY = ref(0)

const taskCtxMenu = ref(null)
const taskCtxVisible = ref(false)
const taskCtxX = ref(0)
const taskCtxY = ref(0)
const taskCtxId = ref('')

function onDesktopContextMenu(e) {
  if (e.target.closest('.xp-window') || e.target.closest('.recycle-bin-window') || e.target.closest('.taskbar') || e.target.closest('.start-menu')) return
  e.preventDefault()
  ctxX.value = e.clientX
  ctxY.value = e.clientY
  ctxVisible.value = true
}

function closeCtxMenu() {
  ctxVisible.value = false
  taskCtxVisible.value = false
}

function onTaskContextMenu(e, id) {
  e.preventDefault()
  e.stopPropagation()
  taskCtxX.value = e.clientX
  taskCtxY.value = e.clientY
  taskCtxId.value = id
  taskCtxVisible.value = true
}

function closeTaskWindow() {
  store.closeWindow(taskCtxId.value)
  taskCtxVisible.value = false
}

function onResetPositions() {
  store.resetAll()
  location.reload()
}

const perspOpen = computed({
  get: () => store.windows.personalization.state === 'open',
  set: (v) => v ? store.openWindow('personalization') : store.closeWindow('personalization'),
})

function applyBg() {
  document.body.style.background = ''
  document.body.style.backgroundImage = `url(${assetBase}img/${store.background}.png)`
  document.body.style.backgroundSize = 'cover'
  document.body.style.backgroundPosition = 'center'
}

const currentPage = ref('home')
const navHistory = ref(['home'])
const windowState = computed(() => store.windows.browser.state)

const {
  isMaximized,
  toggleMaximize,
  prepareDragFromMaximized,
  startResize,
  initFromSaved,
  persistGeometry,
  readRect,
} = useXpWindow(xpWindow, titlebar, (patch) => store.setPosBatch(patch))

const activeView = computed(() => views[currentPage.value])
const pageTitle = computed(() => pageById[currentPage.value]?.title || 'Homepage')

const windowClasses = computed(() => ({
  'xp-window': true,
  dragging: hasCustomGeometry.value,
  maximized: isMaximized.value,
  minimized: windowState.value === 'minimized',
  closed: windowState.value === 'closed',
}))

const hasCustomGeometry = ref(
  store.positions.winLeft != null || store.positions.winWidth != null || store.positions.winMaximized,
)

function onPageChange() {
  document.title = `InZuKi — ${pageTitle.value}`
  addressValue.value = pageUrl(currentPage.value)
  if (mainContent.value) mainContent.value.scrollTop = 0
}

function goTo(pageId) {
  if (!pageById[pageId] || pageId === currentPage.value) return
  setWindowState('open')
  currentPage.value = pageId
  navHistory.value.push(pageId)
  onPageChange()
}

function goBack() {
  if (navHistory.value.length <= 1) return
  navHistory.value.pop()
  currentPage.value = navHistory.value[navHistory.value.length - 1]
  onPageChange()
}

provide('navigation', { currentPage, goTo })

function applySavedPosition(el, leftKey, topKey) {
  if (store.positions[leftKey] != null && store.positions[topKey] != null) {
    el.style.position = 'fixed'
    el.style.left = `${store.positions[leftKey]}px`
    el.style.top = `${store.positions[topKey]}px`
    return true
  }
  return false
}

function setupDesktopLayout() {
  initDesktopLayout(
    [
      {
        el: browserShortcut.value,
        leftKey: 'iconLeft',
        topKey: 'iconTop',
        defaults: ICON_DEFAULTS.browser,
        cols: 1,
        rows: 1,
      },
      {
        el: recycleBinIcon.value,
        leftKey: 'rbIconLeft',
        topKey: 'rbIconTop',
        defaults: ICON_DEFAULTS.recycle,
        cols: 1,
        rows: 1,
      },
      {
        el: desktopWidget.value,
        leftKey: 'widgetLeft',
        topKey: 'widgetTop',
        defaults: getWidgetDefaultPosition(),
        cols: WIDGET_COLS,
        rows: WIDGET_ROWS,
      },
    ],
    store.positions,
    (patch) => store.setPosBatch(patch),
  )
}

function getDesktopItemSize(el) {
  if (el === desktopWidget.value) {
    return { cols: WIDGET_COLS, rows: WIDGET_ROWS }
  }
  return { cols: 1, rows: 1 }
}

function isDesktopAreaOccupied(left, top, cols, rows, self) {
  const items = [browserShortcut.value, recycleBinIcon.value, desktopWidget.value].filter(Boolean)
  return items.some((item) => {
    if (item === self) return false
    const pos = {
      left: parseInt(item.style.left, 10) || 0,
      top: parseInt(item.style.top, 10) || 0,
    }
    const size = getDesktopItemSize(item)
    return areasOverlap({ left, top }, cols, rows, pos, size.cols, size.rows)
  })
}

function isIconCellOccupied(left, top, self) {
  return isDesktopAreaOccupied(left, top, 1, 1, self)
}

function isWidgetAreaOccupied(left, top, self) {
  return isDesktopAreaOccupied(left, top, WIDGET_COLS, WIDGET_ROWS, self)
}

function setWindowState(state) {
  if (state === 'open') store.openWindow('browser')
  else if (state === 'minimized') store.minimizeWindow('browser')
  else if (state === 'closed') store.closeWindow('browser')
}

function showError(target) {
  statusMessage.value = `⚠ Страница не найдена: ${target}`
  statusError.value = true
  setTimeout(() => {
    statusMessage.value = '🔒 Done'
    statusError.value = false
  }, 3000)
}

function navigateAddress() {
  const pageId = resolveAddress(addressValue.value)
  if (pageId != null) goTo(pageId)
  else showError(addressValue.value)
}

function onTaskClick(id) {
  store.focusWindow(id)
}

function onDocClick(e) {
  if (startMenu.value && !startMenu.value.contains(e.target) && !e.target.closest('.start-btn')) {
    startMenuOpen.value = false
  }
  if (ctxMenu.value && !ctxMenu.value.contains(e.target)) {
    closeCtxMenu()
  }
  if (taskCtxMenu.value && !taskCtxMenu.value.contains(e.target)) {
    taskCtxVisible.value = false
  }
}

function onWindowDragEnd() {
  hasCustomGeometry.value = true
  const geom = readRect()
  if (geom) persistGeometry(geom)
}

const storeSetPos = (patch) => store.setPosBatch(patch)

useDraggable(xpWindow, titlebar, {
  saveKey: 'win',
  windowDrag: true,
  minPeek: 36,
  maxOffscreenBottom: 320,
  disabled: isMaximized,
  onBeforeDrag: prepareDragFromMaximized,
  onDragEnd: onWindowDragEnd,
  onSave: storeSetPos,
})

const iconDrag = useDraggable(browserShortcut, browserShortcut, {
  grid: GRID,
  saveKey: 'icon',
  ghost: true,
  isOccupied: isIconCellOccupied,
  onSave: storeSetPos,
})

const rbIconDrag = useDraggable(recycleBinIcon, recycleBinIcon, {
  grid: GRID,
  saveKey: 'rbIcon',
  ghost: true,
  isOccupied: isIconCellOccupied,
  onSave: storeSetPos,
})

useDraggable(desktopWidget, desktopWidget, {
  grid: GRID,
  saveKey: 'widget',
  ghost: true,
  isOccupied: isWidgetAreaOccupied,
  onSave: storeSetPos,
})

useDraggable(rbWindow, rbTitlebar, { saveKey: 'rbWin', onSave: storeSetPos })

function onBrowserDblClick() {
  if (!iconDrag.wasDragged.value) setWindowState('open')
}

function onRecycleDblClick() {
  if (!rbIconDrag.wasDragged.value) store.openWindow('recycle')
}

onMounted(() => {
  store.init()
  initFromSaved(store.positions)
  setupDesktopLayout()
  if (rbWindow.value && applySavedPosition(rbWindow.value, 'rbWinLeft', 'rbWinTop')) {
    rbWindow.value.style.transform = 'none'
  }
  onPageChange()
  applyBg()
  document.addEventListener('click', onDocClick)
  document.addEventListener('contextmenu', onDesktopContextMenu)
})

onUnmounted(() => {
  document.removeEventListener('click', onDocClick)
  document.removeEventListener('contextmenu', onDesktopContextMenu)
})
</script>

<template>
  <div
    ref="browserShortcut"
    class="desktop-shortcut visible desktop-shortcut--browser"
    @dblclick="onBrowserDblClick"
  >
    <div class="desktop-shortcut-icon"><i class="fa-solid fa-globe"></i></div>
    <div class="desktop-shortcut-label">Народный Браузер</div>
  </div>

  <div
    ref="recycleBinIcon"
    class="desktop-shortcut visible desktop-shortcut--recycle"
    @dblclick="onRecycleDblClick"
  >
    <div class="desktop-shortcut-icon"><i class="fa-solid fa-trash-can"></i></div>
    <div class="desktop-shortcut-label">Корзина</div>
  </div>

  <div ref="desktopWidget" class="desktop-widget visible">
    <div class="desktop-widget-title"><i class="fa-solid fa-music"></i> Плеер</div>
    <div class="desktop-widget-body">
      <MusicPlayer />
    </div>
  </div>

  <div ref="xpWindow" :class="windowClasses" :style="{ zIndex: store.getZ('browser') }" @mousedown="store.focusWindow('browser')">
    <div ref="titlebar" class="titlebar">
      <span class="titlebar-text">
        <i class="fa-solid fa-globe"></i> {{ pageTitle }} — Народный Браузер
      </span>
      <div class="titlebar-btns">
        <div class="tb tb-min" @click="setWindowState('minimized')">&#9644;</div>
        <div
          class="tb tb-max"
          @click="toggleMaximize"
          v-html="isMaximized ? '&#10697;' : '&#9723;'"
        ></div>
        <div class="tb tb-close" @click="setWindowState('closed')">&#10005;</div>
      </div>
    </div>

    <div class="addressbar">
      <label>Address</label>
      <input
        v-model="addressValue"
        type="text"
        @focus="($event.target.select())"
        @keydown.enter="navigateAddress"
      >
      <button class="back-btn" @click="goBack">&#9664; Back</button>
      <button class="go-btn" @click="navigateAddress">Go</button>
    </div>

    <div class="xp-body">
      <XpSidebar />
      <div ref="mainContent" class="main-content">
        <component :is="activeView" />
      </div>
    </div>

    <div class="statusbar">
      <div class="left" :style="{ color: statusError ? '#c00' : '' }">{{ statusMessage }}</div>
      <div class="right">&#127760; Internet | best viewed 1024x768</div>
    </div>

    <template v-if="!isMaximized">
      <div class="resize-handle resize-n" @mousedown="startResize('n', $event)"></div>
      <div class="resize-handle resize-s" @mousedown="startResize('s', $event)"></div>
      <div class="resize-handle resize-e" @mousedown="startResize('e', $event)"></div>
      <div class="resize-handle resize-w" @mousedown="startResize('w', $event)"></div>
      <div class="resize-handle resize-ne" @mousedown="startResize('ne', $event)"></div>
      <div class="resize-handle resize-nw" @mousedown="startResize('nw', $event)"></div>
      <div class="resize-handle resize-se" @mousedown="startResize('se', $event)"></div>
      <div class="resize-handle resize-sw" @mousedown="startResize('sw', $event)"></div>
    </template>
  </div>

  <div
    ref="rbWindow"
    class="recycle-bin-window"
    :class="{ open: store.windows.recycle.state === 'open' }"
    :style="{ left: '50%', top: '80px', transform: 'translateX(-50%)', zIndex: store.getZ('recycle') }"
    @mousedown="store.focusWindow('recycle')"
  >
    <div ref="rbTitlebar" class="recycle-bin-titlebar">
      <span><i class="fa-solid fa-trash-can"></i> Корзина</span>
      <div class="recycle-bin-close" @click="store.closeWindow('recycle')">&#10005;</div>
    </div>
    <div class="recycle-bin-toolbar">Объектов: 1</div>
    <div class="recycle-bin-body">
      <div class="recycle-bin-item">
        <i class="fa-solid fa-file-shield"></i>
        <div class="recycle-bin-item-info">
          <div class="recycle-bin-item-name">vpn.exe</div>
          <div class="recycle-bin-item-meta">Размер: 4.2 MB | Удалён: 01.03.2026</div>
        </div>
      </div>
    </div>
    <div class="recycle-bin-statusbar">Корзина: 1 объект (4.2 MB)</div>
  </div>

  <div class="taskbar">
    <button class="start-btn" @click.stop="startMenuOpen = !startMenuOpen">
      <i class="fa-brands fa-windows"></i> Start
    </button>
    <div
      v-for="task in store.taskItems"
      :key="task.id"
      class="task-item"
      :class="{ active: task.focused, minimized: task.state === 'minimized' }"
      @click="onTaskClick(task.id)"
      @contextmenu="onTaskContextMenu($event, task.id)"
    >
      <i :class="task.icon"></i> {{ task.title }}
    </div>
    <XpClock />
  </div>

  <div
    ref="ctxMenu"
    class="xp-context-menu"
    v-show="ctxVisible"
    :style="{ left: ctxX + 'px', top: ctxY + 'px' }"
    @click.stop
  >
    <div class="xp-ctx-item" @click="perspOpen = true; closeCtxMenu()">
      <i class="fa-solid fa-palette"></i> Персонализация
    </div>
    <div class="xp-ctx-sep"></div>
    <div class="xp-ctx-item" @click="onResetPositions">
      <i class="fa-solid fa-arrows-rotate"></i> Сбросить
    </div>
    <div class="xp-ctx-sep"></div>
    <div class="xp-ctx-item xp-ctx-disabled">
      <i class="fa-solid fa-display"></i> Свойства
    </div>
  </div>

  <div
    ref="taskCtxMenu"
    class="xp-context-menu"
    v-show="taskCtxVisible"
    :style="{ left: taskCtxX + 'px', top: taskCtxY + 'px' }"
    @click.stop
  >
    <div class="xp-ctx-item" @click="closeTaskWindow">
      <i class="fa-solid fa-xmark"></i> Закрыть
    </div>
  </div>

  <PersonalizationWindow
    v-model="perspOpen"
    @select="applyBg"
  />

  <div ref="startMenu" class="start-menu" :class="{ open: startMenuOpen }">
    <div class="start-menu-header">
      <img :src="`${assetBase}img/photo.png`" alt="InZuKi">
      <span>InZuKi</span>
    </div>
    <div class="start-menu-body">
      <div class="start-menu-programs">
        <div class="start-menu-item" @click="startMenuOpen = false; store.openWindow('browser')">
          <i class="fa-solid fa-globe" style="color:#0984e3"></i> Народный Браузер
        </div>
      </div>
    </div>
    <div class="start-menu-footer">
      <button class="shutdown-btn" @click="shutdown()">
        <i class="fa-solid fa-power-off"></i> Выключение
      </button>
    </div>
  </div>

  <Transition name="shutdown">
    <div v-if="shuttingDown" class="shutdown-screen">
      <div class="shutdown-content">
        <template v-if="!shutdownDone">
          <div class="shutdown-text">Завершение работы...</div>
          <div class="shutdown-sub">Сохранение данных</div>
        </template>
        <template v-else-if="!loggingIn">
          <button class="shutdown-login" @click="login">
            <i class="fa-solid fa-right-to-bracket"></i> Войти
          </button>
        </template>
        <template v-else>
          <div class="shutdown-loader"></div>
        </template>
      </div>
    </div>
  </Transition>
</template>
