<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useDesktopStore } from '../stores/desktopStore'

const store = useDesktopStore()

const clockEl = ref(null)
const popupOpen = ref(false)
const popupTime = ref('')
const popupDay = ref('')
const popupDate = ref('')
const volOpen = ref(false)
const volIconEl = ref(null)
const volLeft = ref(0)
const muted = ref(false)

const days = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота']
const months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']

let clockInterval = null
let popupInterval = null

function pad(n) {
  return String(n).padStart(2, '0')
}

function updateClock() {
  const d = new Date()
  if (clockEl.value) {
    clockEl.value.textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}`
  }
}

function updatePopup() {
  const d = new Date()
  popupTime.value = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
  popupDay.value = days[d.getDay()]
  popupDate.value = `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`
}

function togglePopup(e) {
  e.stopPropagation()
  popupOpen.value = !popupOpen.value

  if (popupOpen.value) {
    updatePopup()
    popupInterval = setInterval(updatePopup, 1000)
  } else {
    clearInterval(popupInterval)
  }
}

function toggleVolPopup(e) {
  e.stopPropagation()
  if (!volOpen.value && volIconEl.value) {
    const rect = volIconEl.value.getBoundingClientRect()
    volLeft.value = rect.left + rect.width / 2
  }
  volOpen.value = !volOpen.value
}

function toggleMute() {
  muted.value = !muted.value
  if (muted.value) store.volume = 0
}

function onVolumeInput(e) {
  muted.value = false
  store.volume = parseFloat(e.target.value)
}

function volIcon() {
  if (muted.value || store.volume === 0) return 'fa-solid fa-volume-xmark'
  if (store.volume < 0.5) return 'fa-solid fa-volume-low'
  return 'fa-solid fa-volume-high'
}

function onDocClick(e) {
  const clockPopup = document.querySelector('.clock-popup')
  const volPopup = document.querySelector('.taskbar-vol-popup')

  if (popupOpen.value && clockPopup && !clockPopup.contains(e.target) && e.target !== clockEl.value) {
    popupOpen.value = false
    clearInterval(popupInterval)
  }
  if (volOpen.value && volPopup && !volPopup.contains(e.target) && !e.target.closest('.taskbar-vol')) {
    volOpen.value = false
  }
}

defineExpose({ closePopup: () => { popupOpen.value = false } })

onMounted(() => {
  updateClock()
  clockInterval = setInterval(updateClock, 1000)
  document.addEventListener('click', onDocClick)
})

onUnmounted(() => {
  clearInterval(clockInterval)
  clearInterval(popupInterval)
  document.removeEventListener('click', onDocClick)
})
</script>

<template>
  <div class="taskbar-right">
    <div ref="volIconEl" class="taskbar-vol" @click="toggleVolPopup">
      <i :class="volIcon()"></i>
    </div>
    <span ref="clockEl" style="cursor: pointer" @click="togglePopup"></span>
  </div>

  <div class="taskbar-vol-popup" :class="{ open: volOpen }" :style="{ left: volLeft + 'px' }">
    <i :class="volIcon()" class="vol-popup-icon"></i>
    <input
      type="range"
      class="taskbar-vol-slider"
      min="0"
      max="1"
      step="0.01"
      :value="muted ? 0 : store.volume"
      @input="onVolumeInput"
    >
  </div>

  <div class="clock-popup" :class="{ open: popupOpen }">
    <div class="clock-popup-time">{{ popupTime }}</div>
    <div class="clock-popup-separator"></div>
    <div class="clock-popup-day">{{ popupDay }}</div>
    <div class="clock-popup-date">{{ popupDate }}</div>
  </div>
</template>
