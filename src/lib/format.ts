export function formatCurrency(value: number | string | null | undefined) {
  const numeric = Number(value ?? 0)
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(numeric) ? numeric : 0)
}

export function formatCompactCurrency(value: number) {
  if (value >= 1_000_000_000) return `Rp ${(value / 1_000_000_000).toFixed(1).replace('.', ',')} M`
  if (value >= 1_000_000) return `Rp ${(value / 1_000_000).toFixed(1).replace('.', ',')} Jt`
  if (value >= 1_000) return `Rp ${(value / 1_000).toFixed(0)} Rb`
  return formatCurrency(value)
}

export function formatDate(value: string | Date | null | undefined) {
  if (!value) return '-'
  const date = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(date.getTime())) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function formatDateTime(value: string | Date | null | undefined) {
  if (!value) return '-'
  const date = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(date.getTime())) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function patientCode(id: number) {
  return `PSN-${String(id).padStart(5, '0')}`
}

export function rekamCode(id: number) {
  return `RM-${String(id).padStart(6, '0')}`
}

export function claimCode(id: number) {
  return `KLM-${String(id).padStart(5, '0')}`
}

export function ageFromBirthDate(value: string | Date) {
  const birth = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(birth.getTime())) return 0
  const now = new Date()
  let age = now.getFullYear() - birth.getFullYear()
  const monthDiff = now.getMonth() - birth.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) age -= 1
  return Math.max(0, age)
}

export function jenisKelaminLabel(value: string) {
  return value === 'L' ? 'Laki-laki' : 'Perempuan'
}

export function statusLabel(value: string) {
  const labels: Record<string, string> = {
    draft: 'Draft',
    pending: 'Pending',
    disetujui: 'Disetujui',
    ditolak: 'Ditolak',
    rawat_jalan: 'Rawat Jalan',
    rawat_inap: 'Rawat Inap',
    primer: 'Primer',
    sekunder: 'Sekunder',
  }
  return labels[value] ?? value
}
