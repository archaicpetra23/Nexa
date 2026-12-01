<script setup lang="ts">
import { defineEmits, defineProps } from 'vue'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Paginator from 'primevue/paginator'

const props = defineProps<{
  value: Record<string, unknown>[]
  loading: boolean
  paginator?: boolean
  rows?: number
  first?: number
  totalRecords?: number
  rowsPerPageOptions?: number[]
  lazy?: boolean
  dataKey?: string
  ariaLabel?: string
}>

const emit = defineEmits<{
  page: (event: { page: number; rows: number }) => void
}>()

const onPageChange = (event: { page: number; rows: number }) => {
  emit('page', { page: event.page + 1, rows: event.rows })
}
</script>

<template>
  <div class="table-wrap">
    <DataTable
      :value="value"
      :loading="loading"
      :paginator="paginator"
      :rows="rows"
      :first="first"
      :totalRecords="totalRecords"
      :rowsPerPageOptions="rowsPerPageOptions"
      :lazy="lazy"
      :dataKey="dataKey"
      :ariaLabel="ariaLabel"
      @page="onPageChange"
      class="p-datatable-sm"
    >
      <slot />
    </DataTable>
  </div>
</template>

<style scoped>
.table-wrap {
  overflow-x: auto;
  border-top: 1px solid var(--color-border);
}
</style>