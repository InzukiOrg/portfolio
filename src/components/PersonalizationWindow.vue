<script setup>
import { computed } from 'vue'
import XpWindow from './XpWindow.vue'
import { useDesktopStore } from '../stores/desktopStore'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'select'])

const store = useDesktopStore()

const assetBase = import.meta.env.BASE_URL
const backgrounds = [
  { id: 'bg-1', label: 'Природа', author: 'Susanne Nilsson', source: 'Field' },
  { id: 'bg-2', label: 'Cat XP', author: 'Grok', source: 'AI-генерация' },
  { id: 'bg-3', label: 'Girl', author: 'Grok', source: 'AI-генерация' },
]

const current = computed(() => store.background)

function select(id) {
  store.setBackground(id)
  emit('select', id)
}
</script>

<template>
  <XpWindow
    :model-value="props.modelValue"
    @update:model-value="emit('update:modelValue', $event)"
    title="Персонализация"
    icon="fa-solid fa-palette"
    window-id="personalization"
    :width="520"
    :height="300"
  >
    <div class="persp-content">
      <div class="persp-header">Выберите фон рабочего стола</div>
      <div class="persp-grid">
        <div
          v-for="bg in backgrounds"
          :key="bg.id"
          class="persp-thumb"
          :class="{ active: current === bg.id }"
          @click="select(bg.id)"
        >
          <div class="persp-thumb-preview" :style="{ backgroundImage: `url(${assetBase}img/${bg.id}.png)` }"></div>
          <div class="persp-thumb-label">{{ bg.label }}</div>
          <div class="persp-thumb-author">{{ bg.author }} — {{ bg.source }}</div>
        </div>
      </div>
    </div>
  </XpWindow>
</template>
