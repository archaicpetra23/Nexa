<script setup lang="ts">
import { ref, onMounted, nextTick, computed } from 'vue'
import { Chart, registerables } from 'chart.js'
import { useToast } from 'primevue/usetoast'
import DefaultLayout from '../layouts/DefaultLayout.vue'
import { analyticsApi } from '../api/nexa'
import { formatRupiah } from '../utils/format.js'

Chart.register(...registerables)

const toast = useToast()

// Chart refs
const klaimBulananChart = ref(null)
const klaimStatusChart = ref(null)
const pasienPerBulanChart = ref(null)
const topDiagnosisChart = ref(null)
const topTindakanChart = ref(null)
const revenueChart = ref(null)

// Chart instances
const chartInstances = ref({})

// Data
const klaimBulananData = ref([])
const klaimStatusData = ref([])
const pasienPerBulanData = ref([])
const topDiagnosisData = ref([])
const topTindakanData = ref([])
const revenueData = ref([])

const loadingCharts = ref(true)

// Lifecycle
onMounted(async () => {
  await fetchAllAnalytics()
})

async function fetchAllAnalytics() {
  loadingCharts.value = true
  try {
    const [
      klaimBulananRes,
      klaimStatusRes,
      pasienPerBulanRes,
      topDiagnosisRes,
      topTindakanRes,
      revenueRes,
    ] = await Promise.all([
      analyticsApi.klaimBulanan(),
      analyticsApi.klaimStatus(),
      analyticsApi.pasienPerBulan(),
      analyticsApi.topDiagnosis(),
      analyticsApi.topTindakan(),
      analyticsApi.revenue(),
    ])

    klaimBulananData.value = klaimBulananRes.data || []
    klaimStatusData.value = klaimStatusRes.data || []
    pasienPerBulanData.value = pasienPerBulanRes.data || []
    topDiagnosisData.value = topDiagnosisRes.data || []
    topTindakanData.value = topTindakanRes.data || []
    revenueData.value = revenueRes.data || []

    await nextTick()
    renderAllCharts()
  } catch (e) {
    console.error('Failed to fetch analytics:', e)
    toast.add({ severity: 'error', summary: 'Error', detail: 'Gagal memuat data analitik', life: 3000 })
  } finally {
    loadingCharts.value = false
  }
}

function renderAllCharts() {
  renderKlaimBulananChart()
  renderKlaimStatusChart()
  renderPasienPerBulanChart()
  renderTopDiagnosisChart()
  renderTopTindakanChart()
  renderRevenueChart()
}

function destroyChart(key) {
  if (chartInstances.value[key]) {
    chartInstances.value[key].destroy()
    chartInstances.value[key] = null
  }
}

function renderKlaimBulananChart() {
  const ctx = klaimBulananChart.value?.getContext('2d')
  if (!ctx) return

  destroyChart('klaimBulanan')

  const labels = klaimBulananData.value.map(d => d.bulan)
  const diajukan = klaimBulananData.value.map(d => d.diajukan)
  const disetujui = klaimBulananData.value.map(d => d.disetujui)
  const nominal = klaimBulananData.value.map(d => d.nominal)

  chartInstances.value.klaimBulanan = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Diajukan',
          data: diajukan,
          backgroundColor: 'rgba(28, 61, 90, 0.8)',
          borderRadius: 4,
        },
        {
          label: 'Disetujui',
          data: disetujui,
          backgroundColor: 'rgba(47, 122, 79, 0.8)',
          borderRadius: 4,
        },
        {
          label: 'Nominal (Juta)',
          data: nominal.map(n => n / 1000000),
          type: 'line',
          borderColor: '#B7791F',
          backgroundColor: 'transparent',
          yAxisID: 'y1',
          tension: 0.3,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      interaction: { mode: 'index', intersect: false },
      plugins: { legend: { position: 'top' } },
      scales: {
        y: { beginAtZero: true, title: { display: true, text: 'Jumlah Klaim' } },
        y1: { beginAtZero: true, position: 'right', title: { display: true, text: 'Nominal (Juta IDR)' }, grid: { drawOnChartArea: false } },
      },
    },
  })
}

function renderKlaimStatusChart() {
  const ctx = klaimStatusChart.value?.getContext('2d')
  if (!ctx) return

  destroyChart('klaimStatus')

  const labels = klaimStatusData.value.map(d => d.status)
  const data = klaimStatusData.value.map(d => d.jumlah)
  const colors = {
    disetujui: '#2F7A4F',
    pending: '#B7791F',
    ditolak: '#B54245',
    draft: '#9CA3AF',
  }

  chartInstances.value.klaimStatus = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: labels.map(l => colors[l] || '#6B7280'),
        borderColor: '#FFFFFF',
        borderWidth: 3,
        hoverOffset: 12,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: { legend: { position: 'bottom', align: 'center' } },
    },
  })
}

function renderPasienPerBulanChart() {
  const ctx = pasienPerBulanChart.value?.getContext('2d')
  if (!ctx) return

  destroyChart('pasienPerBulan')

  const labels = pasienPerBulanData.value.map(d => d.bulan)
  const data = pasienPerBulanData.value.map(d => d.pasien_baru)

  chartInstances.value.pasienPerBulan = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Pasien Baru',
        data,
        borderColor: '#1C3D5A',
        backgroundColor: 'rgba(28, 61, 90, 0.1)',
        fill: true,
        tension: 0.3,
        pointBackgroundColor: '#1C3D5A',
        pointBorderColor: '#FFFFFF',
        pointBorderWidth: 2,
        pointRadius: 5,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, title: { display: true, text: 'Jumlah Pasien' } } },
    },
  })
}

function renderTopDiagnosisChart() {
  const ctx = topDiagnosisChart.value?.getContext('2d')
  if (!ctx) return

  destroyChart('topDiagnosis')

  const labels = topDiagnosisData.value.map(d => d.kode_icd10)
  const data = topDiagnosisData.value.map(d => d.jumlah)

  chartInstances.value.topDiagnosis = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Jumlah Kasus',
        data,
        backgroundColor: '#1C3D5A',
        borderRadius: 4,
        indexAxis: 'y',
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      indexAxis: 'y',
      plugins: { legend: { display: false } },
      scales: { x: { beginAtZero: true, title: { display: true, text: 'Jumlah Kasus' } } },
    },
  })
}

function renderTopTindakanChart() {
  const ctx = topTindakanChart.value?.getContext('2d')
  if (!ctx) return

  destroyChart('topTindakan')

  const labels = topTindakanData.value.map(d => d.kode_tindakan)
  const data = topTindakanData.value.map(d => d.jumlah)

  chartInstances.value.topTindakan = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Jumlah Tindakan',
        data,
        backgroundColor: '#2D5578',
        borderRadius: 4,
        indexAxis: 'y',
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      indexAxis: 'y',
      plugins: { legend: { display: false } },
      scales: { x: { beginAtZero: true, title: { display: true, text: 'Jumlah Tindakan' } } },
    },
  })
}

function renderRevenueChart() {
  const ctx = revenueChart.value?.getContext('2d')
  if (!ctx) return

  destroyChart('revenue')

  const labels = revenueData.value.map(d => d.bulan)
  const data = revenueData.value.map(d => d.revenue / 1000000)

  chartInstances.value.revenue = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Revenue (Juta IDR)',
        data,
        borderColor: '#2F7A4F',
        backgroundColor: 'rgba(47, 122, 79, 0.1)',
        fill: true,
        tension: 0.3,
        pointBackgroundColor: '#2F7A4F',
        pointBorderColor: '#FFFFFF',
        pointBorderWidth: 2,
        pointRadius: 5,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, title: { display: true, text: 'Revenue (Juta IDR)' } } },
    },
  })
}
</script>

<template>
  <DefaultLayout>
    <div class="laporan-page">
      <header class="page-header">
        <div>
          <span class="page-kicker">ANALITIK</span>
          <h1>Laporan & Analitik</h1>
          <p>Pantau performa klinis dan keuangan rumah sakit.</p>
        </div>
        <Button label="Refresh" icon="pi pi-refresh" @click="fetchAllAnalytics" :loading="loadingCharts" />
      </header>

      <div v-if="loadingCharts" class="data-message">
        <i class="pi pi-spin pi-spinner" /><span>Memuat data analitik...</span>
      </div>

      <template v-else>
        <!-- Row 1: Klaim Bulanan + Status Klaim -->
        <div class="charts-grid">
          <section class="chart-panel">
            <div class="chart-header">
              <h3>Klaim Bulanan</h3>
              <span class="chart-caption">Jumlah diajukan, disetujui, dan nominal</span>
            </div>
            <div class="chart-container">
              <canvas ref="klaimBulananChart"></canvas>
            </div>
          </section>

          <section class="chart-panel">
            <div class="chart-header">
              <h3>Status Klaim</h3>
              <span class="chart-caption">Distribusi status klaim BPJS</span>
            </div>
            <div class="chart-container">
              <canvas ref="klaimStatusChart"></canvas>
            </div>
          </section>
        </div>

        <!-- Row 2: Pasien per Bulan + Revenue -->
        <div class="charts-grid">
          <section class="chart-panel">
            <div class="chart-header">
              <h3>Pasien Baru per Bulan</h3>
              <span class="chart-caption">Tren pendaftaran pasien baru</span>
            </div>
            <div class="chart-container">
              <canvas ref="pasienPerBulanChart"></canvas>
            </div>
          </section>

          <section class="chart-panel">
            <div class="chart-header">
              <h3>Revenue Bulanan</h3>
              <span class="chart-caption">Pendapatan dari klaim disetujui</span>
            </div>
            <div class="chart-container">
              <canvas ref="revenueChart"></canvas>
            </div>
          </section>
        </div>

        <!-- Row 3: Top Diagnosis + Top Tindakan -->
        <div class="charts-grid">
          <section class="chart-panel">
            <div class="chart-header">
              <h3>Top 10 Diagnosis</h3>
              <span class="chart-caption">Berdasarkan kode ICD-10</span>
            </div>
            <div class="chart-container">
              <canvas ref="topDiagnosisChart"></canvas>
            </div>
          </section>

          <section class="chart-panel">
            <div class="chart-header">
              <h3>Top 10 Tindakan</h3>
              <span class="chart-caption">Berdasarkan kode ICD-9 CM</span>
            </div>
            <div class="chart-container">
              <canvas ref="topTindakanChart"></canvas>
            </div>
          </section>
        </div>
      </template>
    </div>
  </DefaultLayout>
</template>

<style scoped>
.laporan-page {
  display: grid;
  gap: 18px;
  animation: page-enter 240ms ease-out both;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
}

.page-kicker {
  display: block;
  color: var(--color-text-secondary);
  font-size: var(--text-2xs);
  font-weight: 600;
  letter-spacing: 1.25px;
  text-transform: uppercase;
}

.page-header h1 {
  margin: 8px 0 5px;
  color: var(--color-primary-dark);
  font-size: var(--text-2xl);
  font-weight: 600;
  letter-spacing: -0.7px;
}

.page-header p {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
}

.charts-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
  gap: 14px;
}

.chart-panel {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-base);
  background: white;
  box-shadow: var(--shadow-panel);
  overflow: hidden;
}

.chart-header {
  padding: 16px;
  border-bottom: 1px solid var(--color-border);
}

.chart-header h3 {
  margin: 0 0 4px;
  color: var(--color-text-primary);
  font-size: var(--text-md);
  font-weight: 600;
}

.chart-caption {
  color: var(--color-text-secondary);
  font-size: var(--text-xs);
}

.chart-container {
  position: relative;
  height: 350px;
  padding: 12px 16px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.data-message {
  display: flex;
  min-height: 48px;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-base);
  background: var(--color-surface);
  padding: 10px 14px;
  color: var(--color-text-secondary);
  font-size: 13px;
}

@keyframes page-enter {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (max-width: 900px) {
  .charts-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .laporan-page {
    gap: 14px;
  }
  .page-header {
    align-items: flex-start;
    flex-direction: column;
    gap: 12px;
  }
  .chart-container {
    height: 300px;
    padding: 8px 12px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .laporan-page {
    animation: none;
  }
}
</style>