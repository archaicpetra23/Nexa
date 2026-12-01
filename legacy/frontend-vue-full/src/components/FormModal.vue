<script setup lang="ts">
import { defineEmits, defineProps } from 'vue'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'

const props = defineProps<{
  show: boolean
  header: string
  saving?: boolean
}>

const emit = defineEmits<{
  'update:show': (show: boolean) => void
  save: () => void
}>()

const emitUpdateShow = (show: boolean) => emit('update:show', show)
const emitSave = () => emit('save')
</script>

<template>
  <Dialog
    v-model:visible="show"
    :header="header"
    :modal="true"
    :style="{ width: '40rem' }"
    @update:visible="emitUpdateShow"
  >
    <slot />
    <template #footer>
      <Button label="Batal" severity="secondary" @click="emitUpdateShow(false)" />
      <Button label="Simpan" @click="emitSave" :loading="saving" :disabled="saving" />
    </template>
  </Dialog>
</template>