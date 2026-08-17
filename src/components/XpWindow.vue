<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useDesktopStore } from '../stores/desktopStore'

const props = defineProps({
  title: { type: String, default: '' },
  icon: { type: String, default: '' },
  width: { type: Number, default: 420 },
  height: { type: Number, default: 360 },
  modelValue: { type: Boolean, default: true },
  windowId: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue'])

const store = useDesktopStore()
const winEl = ref(null)
const titlebarEl = ref(null)

function close() {
  emit('update:modelValue', false)
}

function onFocus() {
  if (props.windowId) store.focusWindow(props.windowId)
}

let dragCleanup = null

onMounted(() => {
  if (!winEl.value || !titlebarEl.value) return

  const el = winEl.value
  const handle = titlebarEl.value

  let origLeft, origTop, startX, startY, grabX, grabY, dragging

  function onMouseDown(e) {
    if (e.target.closest('.tb')) return
    e.preventDefault()
    onFocus()
    const rect = el.getBoundingClientRect()
    origLeft = rect.left
    origTop = rect.top
    startX = e.clientX
    startY = e.clientY
    grabX = e.clientX - rect.left
    grabY = e.clientY - rect.top
    dragging = false

    document.addEventListener('mousemove', onMouseMove)
    document.addEventListener('mouseup', onMouseUp)
  }

  function onMouseMove(e) {
    const dx = e.clientX - startX
    const dy = e.clientY - startY
    if (!dragging && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) {
      dragging = true
      el.style.position = 'fixed'
      el.style.transform = 'none'
    }
    if (!dragging) return

    let newLeft = e.clientX - grabX
    let newTop = e.clientY - grabY

    newLeft = Math.max(0, Math.min(newLeft, window.innerWidth - el.offsetWidth))
    newTop = Math.max(0, Math.min(newTop, window.innerHeight - 36 - el.offsetHeight))

    el.style.left = `${newLeft}px`
    el.style.top = `${newTop}px`
  }

  function onMouseUp() {
    document.removeEventListener('mousemove', onMouseMove)
    document.removeEventListener('mouseup', onMouseUp)
  }

  handle.addEventListener('mousedown', onMouseDown)
  dragCleanup = () => handle.removeEventListener('mousedown', onMouseDown)
})

onUnmounted(() => {
  dragCleanup?.()
})
</script>

<template>
  <div
    v-show="modelValue"
    ref="winEl"
    class="xp-window xp-window--popup"
    :style="{
      width: width + 'px',
      height: height + 'px',
      zIndex: windowId ? store.getZ(windowId) : 500,
    }"
  >
    <div ref="titlebarEl" class="titlebar">
      <span class="titlebar-text">
        <template v-if="icon"><i :class="icon"></i> </template>{{ title }}
      </span>
      <div class="titlebar-btns">
        <div class="tb tb-close" @click="close">&#10005;</div>
      </div>
    </div>

    <div class="xp-window-popup-body">
      <slot />
    </div>
  </div>
</template>
