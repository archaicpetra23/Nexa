import type { LogActivity } from '@/types'

interface AuditWriter {
  logAktivitas: {
    create: (args: {
      data: {
        id_user: number
        tabel_terdampak: string
        aktivitas: LogActivity
        data_id: number
      }
    }) => Promise<unknown>
  }
}

export interface AuditEntry {
  userId: number
  table: string
  action: LogActivity
  recordId: number
}

export async function recordAuditLog(db: AuditWriter, entry: AuditEntry): Promise<void> {
  await db.logAktivitas.create({
    data: {
      id_user: entry.userId,
      tabel_terdampak: entry.table,
      aktivitas: entry.action,
      data_id: entry.recordId,
    },
  })
}
