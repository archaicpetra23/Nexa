<script setup lang="ts">
import { defineProps } from 'vue'

export interface StatusBadgeProps {
  value: string
  type: 'pending' | 'disetujui' | 'ditolak' | 'draft' | 'info'
  icon?: string
}

const props = defineProps<StatusBadgeProps>()

const classMap = {
  pending: 'bg-amber-100 text-amber-800',
  disetujui: 'bg-green-100 text-green-800',
  ditolak: 'bg-red-100 text-red-800',
  draft: 'bg-gray-100 text-gray-700',
  info: 'bg-blue-100 text-blue-800',
}

const iconMap = {
  pending: 'pi pi-clock',
  disetujui: 'pi pi-check-circle',
  ditolak: 'pi pi-times-circle',
  draft: 'pi pi-file',
  info: 'pi pi-info-circle',
}
</script>

<template>
  <Tag :value="value" :icon="icon || iconMap[type]" :severity="type" rounded />
</template>