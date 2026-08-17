<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useDesktopStore } from '../stores/desktopStore'

const assetBase = import.meta.env.BASE_URL
const store = useDesktopStore()

const tracks = [
  { title: 'Summer Car Ride', artist: '| e s c p |', src: `${assetBase}music/fsm-team-escp-summer-car-ride.mp3` },
  { title: 'Field Of Fireflies', artist: 'Purrple Cat', src: `${assetBase}music/purrple-cat-field-of-fireflies.mp3` },
]

const currentTrack = ref(0)
const playing = ref(false)
const progress = ref(0)
const currentTime = ref('0:00')
const duration = ref('0:00')
const muted = ref(false)
const seeking = ref(false)

let audio = null

onMounted(() => {
  audio = new Audio()
  audio.src = tracks[currentTrack.value].src
  audio.volume = store.volume

  audio.addEventListener('timeupdate', () => {
    if (!audio.duration || seeking.value) return
    progress.value = (audio.currentTime / audio.duration) * 100
    currentTime.value = formatTime(audio.currentTime)
  })

  audio.addEventListener('loadedmetadata', () => {
    duration.value = formatTime(audio.duration)
  })

  audio.addEventListener('durationchange', () => {
    if (audio.duration) duration.value = formatTime(audio.duration)
  })

  audio.addEventListener('ended', () => {
    nextTrack()
  })
})

onUnmounted(() => {
  if (audio) {
    audio.pause()
    audio.src = ''
  }
})

watch(() => store.volume, (v) => {
  if (audio) audio.volume = v
})

function formatTime(sec) {
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

function loadTrack(i) {
  currentTrack.value = i
  progress.value = 0
  currentTime.value = '0:00'
  if (audio) {
    audio.src = tracks[i].src
    audio.load()
    if (playing.value) {
      audio.play()
    }
  }
}

function togglePlay() {
  if (!audio) return
  if (playing.value) {
    audio.pause()
    playing.value = false
  } else {
    audio.play()
    playing.value = true
  }
}

function prevTrack() {
  const i = (currentTrack.value - 1 + tracks.length) % tracks.length
  loadTrack(i)
}

function nextTrack() {
  const i = (currentTrack.value + 1) % tracks.length
  loadTrack(i)
}

function toggleMute() {
  muted.value = !muted.value
  if (audio) audio.volume = muted.value ? 0 : store.volume
}

function onVolumeInput(e) {
  muted.value = false
  store.volume = parseFloat(e.target.value)
}

function onBarMouseDown(e) {
  seeking.value = true
  const rect = e.currentTarget.getBoundingClientRect()
  seekAt(e, rect)

  function onMove(ev) {
    if (!audio || !audio.duration) return
    const pct = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width))
    progress.value = pct * 100
    currentTime.value = formatTime(pct * audio.duration)
  }

  function onUp(ev) {
    seeking.value = false
    seekAt(ev, rect)
    document.removeEventListener('mousemove', onMove)
    document.removeEventListener('mouseup', onUp)
  }

  document.addEventListener('mousemove', onMove)
  document.addEventListener('mouseup', onUp)
}

function seekAt(e, rect) {
  if (!audio || !audio.duration) return
  const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
  audio.currentTime = pct * audio.duration
  progress.value = pct * 100
  currentTime.value = formatTime(audio.currentTime)
}
</script>

<template>
  <div class="player">
    <div class="player-left">
      <div class="player-track">{{ tracks[currentTrack].title }}</div>
      <div class="player-artist">{{ tracks[currentTrack].artist }}</div>
      <div class="player-bar" @mousedown="onBarMouseDown">
        <div class="player-bar-fill" :style="{ width: progress + '%' }"></div>
      </div>
      <div class="player-time">
        <span>{{ currentTime }}</span>
        <span>{{ duration }}</span>
      </div>
      <div class="player-controls">
        <button class="player-btn player-btn--prev" @click="prevTrack">
          <i class="fa-solid fa-backward-step"></i>
        </button>
        <button class="player-btn player-btn--play" @click="togglePlay">
          <i :class="playing ? 'fa-solid fa-pause' : 'fa-solid fa-play'"></i>
        </button>
        <button class="player-btn player-btn--next" @click="nextTrack">
          <i class="fa-solid fa-forward-step"></i>
        </button>
      </div>
      <div class="player-volume">
        <button class="player-vol-icon" @click="toggleMute">
          <i :class="muted || store.volume === 0 ? 'fa-solid fa-volume-xmark' : 'fa-solid fa-volume-high'"></i>
        </button>
        <input
          type="range"
          class="player-vol-slider"
          min="0"
          max="1"
          step="0.01"
          :value="muted ? 0 : store.volume"
          @input="onVolumeInput"
        >
      </div>
    </div>
    <div class="vinyl-wrap" :class="{ spinning: playing }">
      <img :src="`${assetBase}img/vinyl.png`" class="vinyl-img" alt="vinyl">
    </div>
  </div>
</template>
