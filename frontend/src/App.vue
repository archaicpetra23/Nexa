<script setup lang="ts">
import { onMounted } from 'vue'
import { useAuthStore } from './stores/auth'
import DefaultLayout from './layouts/DefaultLayout.vue'
import { RouterView } from 'vue-router'

const auth = useAuthStore()

onMounted(async () => {
  await auth.initialize()
})
</script>

<template>
  <div v-if="!auth.initialized" class="bootstrap-screen"><i class="pi pi-spin pi-spinner" /><span>Memeriksa sesi Nexa...</span></div>
  <RouterView v-else />
</template>

<style scoped>
.bootstrap-screen {
  display: flex;
  min-height: 100vh;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: var(--color-bg-base);
  color: var(--color-text-secondary);
  font-size: 13px;
}
</style>