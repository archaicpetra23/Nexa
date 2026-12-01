<script setup lang="ts">
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import DefaultLayout from '../layouts/DefaultLayout.vue'

const router = useRouter()
</script>

<template>
  <DefaultLayout>
    <div class="panel flex min-h-80 flex-col items-center justify-center text-center">
      <div class="stat-icon primary"><i class="pi pi-exclamation-circle" /></div>
      <h2 class="mt-4 text-lg font-semibold text-slate-800">Halaman tidak ditemukan</h2>
      <p class="mt-1 max-w-md text-sm text-slate-500">Halaman yang Anda cari tidak ada atau telah dipindahkan.</p>
      <Button label="Kembali ke Dashboard" icon="pi pi-home" @click="router.push('/dashboard')" />
    </div>
  </DefaultLayout>
</template>

<style scoped>
.panel {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-base);
  background: var(--color-surface);
  box-shadow: var(--shadow-panel);
}
</style>