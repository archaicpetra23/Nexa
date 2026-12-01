export const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  draft: ['pending'],
  pending: ['disetujui', 'ditolak'],
  disetujui: [],
  ditolak: [],
}

export type KlaimStatus = 'draft' | 'pending' | 'disetujui' | 'ditolak'

export function canTransition(current: KlaimStatus, next: KlaimStatus, alasan?: string | null): boolean {
  if (!ALLOWED_TRANSITIONS[current]?.includes(next)) return false
  if ((next === 'pending' || next === 'ditolak') && !alasan?.trim()) return false
  return true
}

export function transitionError(current: KlaimStatus, next: KlaimStatus, alasan?: string | null): string | null {
  if (!ALLOWED_TRANSITIONS[current]?.includes(next)) {
    return `Tidak bisa mengubah status dari ${current} ke ${next}`
  }
  if ((next === 'pending' || next === 'ditolak') && !alasan?.trim()) {
    return 'Alasan wajib diisi untuk status ini'
  }
  return null
}

export function getNextAllowedStatuses(current: KlaimStatus): KlaimStatus[] {
  return (ALLOWED_TRANSITIONS[current] || []) as KlaimStatus[]
}