<script setup lang="ts">
import { defineEmits, defineProps } from 'vue'

const props = defineProps<{
  show: boolean
  title: string
  message: string
  target: unknown
  type: 'user' | 'unit' | 'claim' | 'dokter'
}>

const emit = defineEmits<{
  'update:show': (show: boolean) => void
  confirm: () => void
}>

const emitUpdateShow = (show: boolean) => emit('update:show', show)
const emitConfirm = () => emit('confirm')

const close = () => emitUpdateShow(false)
const executeDelete = () => {
  emitConfirm()
  emitUpdateShow(false)
}
</script>

<template>
  <Dialog v-model:visible="show" :header="title" :modal="true" :style="{ width: '30rem' }">
    <p>{{ message }}</p>
    <template #footer>
      <Button label="Batal" severity="secondary" @click="close" />
      <Button label="Hapus" severity="danger" @click="executeDelete" />
    </template>
  </Dialog>
</template>