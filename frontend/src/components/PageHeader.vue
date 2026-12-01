<script setup lang="ts">
import { defineProps } from 'vue'

const props = defineProps<{
  title: string
  description?: string
  actionButton?: {
    label: string
    icon: string
    onClick: () => void
  }
}>()
</script>

<template>
  <div class="mb-7 flex items-end justify-between gap-4">
    <div>
      <p class="eyebrow"><i class="pi pi-briefcase" /> Nexa Casemix</p>
      <h1>{{ title }}</h1>
      <p v-if="description" class="mt-1 text-sm text-slate-500">{{ description }}</p>
    </div>
    <Button v-if="actionButton" :label="actionButton.label" :icon="actionButton.icon" @click="actionButton.onClick" />
  </div>
</template>