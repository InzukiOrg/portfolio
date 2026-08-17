<template>
  <div>
    <h2>Проекты</h2>

    <div class="project">
      <b>MW Club</b> — защищённый мессенджер с E2EE (Signal Protocol)
      <ul>
        <li>Сквозное шифрование на базе Signal Protocol (ECDH P-256, AES-256-GCM, HKDF, ECDSA)</li>
        <li>Real-time обмен сообщениями через WebSocket (Laravel Reverb)</li>
        <li>Fullstack: Laravel 12 + Vue 3 + TypeScript + Pinia</li>
        <li>Docker-инфраструктура: nginx, php, pgsql, reverb, queue worker</li>
      </ul>
      <span class="tags">Laravel 12 | Vue 3 | TypeScript | WebSocket | Web Crypto API | PostgreSQL | Docker</span>
    </div>
  </div>
</template>
