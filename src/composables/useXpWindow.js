import { ref, onMounted, onUnmounted } from 'vue'

const TASKBAR_H = 36
const MIN_W = 480
const CHROME_H = 80
const MIN_CONTENT_H = 480
const MIN_H = CHROME_H + MIN_CONTENT_H
const DEFAULT_W = 800
const DEFAULT_H = MIN_H

export function useXpWindow(elRef, titlebarRef, onSave) {
  const isMaximized = ref(false)
  const restoreGeom = ref(null)
  const saveState = onSave ?? (() => {})

  function readRect() {
    const el = elRef.value
    if (!el) return null
    const rect = el.getBoundingClientRect()
    return {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    }
  }

  function normalizeHeight(height) {
    return Math.max(MIN_H, height || DEFAULT_H)
  }

  function applyGeometry(geom) {
    const el = elRef.value
    if (!el || !geom) return

    el.style.position = 'fixed'
    el.style.transform = 'none'
    el.style.left = `${geom.left}px`
    el.style.top = `${geom.top}px`
    el.style.width = `${geom.width}px`
    el.style.height = `${normalizeHeight(geom.height)}px`
    el.classList.add('dragging')
  }

  function applyMaximizedLayout() {
    const el = elRef.value
    if (!el) return

    el.classList.add('maximized')
    el.style.position = 'fixed'
    el.style.transform = 'none'
    el.style.left = '0'
    el.style.top = '0'
    el.style.width = '100%'
    el.style.height = `${window.innerHeight - TASKBAR_H}px`
  }

  function clearMaximizedLayout() {
    elRef.value?.classList.remove('maximized')
  }

  function persistGeometry(geom, prefix = 'win') {
    if (!geom) return
    saveState({
      [`${prefix}Left`]: Math.round(geom.left),
      [`${prefix}Top`]: Math.round(geom.top),
      [`${prefix}Width`]: Math.round(geom.width),
      [`${prefix}Height`]: Math.round(geom.height),
    })
  }

  function capturePreMaxGeometry() {
    if (isMaximized.value) return
    const current = readRect()
    if (!current) return
    restoreGeom.value = current
    persistGeometry(current, 'winRestore')
  }

  function restoreWindowGeometry() {
    const geom = restoreGeom.value
    if (!geom) return false
    applyGeometry(geom)
    return true
  }

  function prepareDragFromMaximized(e) {
    if (!isMaximized.value) return false

    const geom = restoreGeom.value
    if (!geom) return false

    isMaximized.value = false
    clearMaximizedLayout()
    saveState({ winMaximized: false })

    const ratio = e.clientX / window.innerWidth
    let left = e.clientX - geom.width * ratio
    left = Math.max(0, Math.min(left, window.innerWidth - geom.width))

    applyGeometry({
      left,
      top: geom.top,
      width: geom.width,
      height: geom.height,
    })

    return true
  }

  function toggleMaximize() {
    if (isMaximized.value) {
      isMaximized.value = false
      clearMaximizedLayout()
      restoreWindowGeometry()
      saveState({ winMaximized: false })
      return
    }

    capturePreMaxGeometry()

    isMaximized.value = true
    applyMaximizedLayout()
    saveState({ winMaximized: true })
  }

  function onMaximizeResize() {
    if (!isMaximized.value) return
    applyMaximizedLayout()
  }

  function startResize(direction, e) {
    if (isMaximized.value) return

    e.preventDefault()
    e.stopPropagation()

    const el = elRef.value
    if (!el) return

    const rect = el.getBoundingClientRect()
    const startX = e.clientX
    const startY = e.clientY
    const startLeft = rect.left
    const startTop = rect.top
    const startW = rect.width
    const startH = rect.height

    el.style.position = 'fixed'
    el.style.transform = 'none'
    el.classList.add('dragging')

    function clampGeometry(left, top, width, height) {
      const maxW = window.innerWidth - left
      const maxH = window.innerHeight - TASKBAR_H - top

      width = Math.max(MIN_W, Math.min(width, maxW))
      height = Math.max(MIN_H, Math.min(height, maxH))

      if (direction.includes('n')) {
        const bottom = startTop + startH
        if (height < MIN_H) {
          height = MIN_H
          top = bottom - MIN_H
        }
      }

      if (left < 0) left = 0
      if (top < 0) top = 0
      if (left + width > window.innerWidth) left = window.innerWidth - width
      if (top + height > window.innerHeight - TASKBAR_H) {
        top = window.innerHeight - TASKBAR_H - height
      }

      return { left, top, width, height }
    }

    function onMove(ev) {
      let left = startLeft
      let top = startTop
      let width = startW
      let height = startH
      const dx = ev.clientX - startX
      const dy = ev.clientY - startY

      if (direction.includes('e')) width = startW + dx
      if (direction.includes('w')) {
        width = startW - dx
        left = startLeft + dx
      }
      if (direction.includes('s')) height = startH + dy
      if (direction.includes('n')) {
        height = startH - dy
        top = startTop + dy
      }

      const geom = clampGeometry(left, top, width, height)
      el.style.left = `${geom.left}px`
      el.style.top = `${geom.top}px`
      el.style.width = `${geom.width}px`
      el.style.height = `${geom.height}px`
    }

    function onUp() {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
      const geom = readRect()
      if (geom) persistGeometry(geom)
    }

    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  }

  function initFromSaved(saved) {
    const el = elRef.value
    if (!el) return

    if (saved.winRestoreWidth != null) {
      restoreGeom.value = {
        left: saved.winRestoreLeft,
        top: saved.winRestoreTop,
        width: saved.winRestoreWidth,
        height: saved.winRestoreHeight,
      }
    }

    if (saved.winMaximized) {
      isMaximized.value = true
      applyMaximizedLayout()
      return
    }

    if (saved.winLeft != null && saved.winTop != null) {
      applyGeometry({
        left: saved.winLeft,
        top: saved.winTop,
        width: saved.winWidth || DEFAULT_W,
        height: saved.winHeight || DEFAULT_H,
      })
      return
    }

    if (saved.winWidth != null && saved.winHeight != null) {
      const left = Math.max(0, (window.innerWidth - saved.winWidth) / 2)
      applyGeometry({
        left,
        top: 30,
        width: saved.winWidth,
        height: saved.winHeight,
      })
    }
  }

  function onTitlebarDblClick(e) {
    if (e.target.closest('.tb')) return
    toggleMaximize()
  }

  onMounted(() => {
    titlebarRef.value?.addEventListener('dblclick', onTitlebarDblClick)
    window.addEventListener('resize', onMaximizeResize)
  })

  onUnmounted(() => {
    titlebarRef.value?.removeEventListener('dblclick', onTitlebarDblClick)
    window.removeEventListener('resize', onMaximizeResize)
  })

  return {
    isMaximized,
    toggleMaximize,
    prepareDragFromMaximized,
    startResize,
    initFromSaved,
    persistGeometry,
    readRect,
    TASKBAR_H,
  }
}

export { DEFAULT_W, DEFAULT_H, MIN_W, MIN_H, TASKBAR_H }
