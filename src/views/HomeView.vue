<template>
  <div>
    <h2>Добро пожаловать!</h2>
    <p>Backend-heavy full-stack разработчик с опытом разработки и поддержки коммерческих и внутренних веб-проектов. Основной фокус — backend на Laravel, на фронтенде — Vue 3.</p>
    <p>Самостоятельно разрабатывал, запускал и сопровождал проекты в production: Docker, Nginx, SSL, CI/CD, Linux.</p>

    <div class="quote" style="margin: 12px 0">
      &#171; Хороший код — это код, который не нужно объяснять &#187;
    </div>

    <h2>Быстрые ссылки</h2>
    <div class="skills">
      <a href="#" class="nav-btn" @click.prevent="goTo('about')">&#128196; Обо мне</a>
      <a href="#" class="nav-btn" @click.prevent="goTo('experience')">&#128188; Опыт</a>
      <a href="#" class="nav-btn" @click.prevent="goTo('skills')">&#128295; Скиллы</a>
      <a href="#" class="nav-btn" @click.prevent="goTo('projects')">&#128187; Проекты</a>
    </div>

    <h2>Связаться со мной</h2>
    <div class="contact">
      <p><i class="fa-brands fa-telegram" style="color:#26A5E4"></i> Telegram: <a href="https://t.me/Denis_Kutepov">@Denis_Kutepov</a></p>
      <p><i class="fa-brands fa-github" style="color:#333"></i> GitHub: <a href="https://github.com/InzukiOrg">InzukiOrg</a></p>
    </div>
  </div>
</template>

<script setup>
import { inject } from 'vue'

const { goTo } = inject('navigation')
</script>
