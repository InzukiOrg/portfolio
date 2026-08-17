<template>
  <aside class="sidebar">
    <div class="avatar-area">
      <img :src="`${assetBase}img/photo.png`" alt="InZuKi">
      <p>25 лет</p>
    </div>

    <div class="sb-section">
      <div class="sb-header">Navigation</div>
      <div class="sb-body">
        <a
          v-for="page in pages"
          :key="page.id"
          href="#"
          :class="{ active: currentPage === page.id }"
          @click.prevent="goTo(page.id)"
        >
          <i :class="['fa-solid', page.icon, 'fa-fw']"></i> {{ page.nav }}
        </a>
      </div>
    </div>

    <div class="sb-section">
      <div class="sb-header">Status</div>
      <div class="status-box">
        <span class="status-online">&#9679; Активно ищу работу</span><br>
        Формат: удалённо
      </div>
    </div>
  </aside>
</template>

<script setup>
import { inject } from 'vue'
import { pages } from '../data/pages'

const assetBase = import.meta.env.BASE_URL
const { currentPage, goTo } = inject('navigation')
</script>
