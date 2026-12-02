import { recordAuditLog } from '@/lib/audit'
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/lib/errors'
import { toPaginated } from '@/lib/pagination'
import { prisma } from '@/lib/prisma'
import { canGroupClaim, canUpdateClaimStatus } from '@/lib/permissions'
import { masterRepository } from '@/repositories/masterRepository'
import { klaimRepository } from '@/repositories/klaimRepository'
import { rekamMedisRepository } from '@/repositories/rekamMedisRepository'
import { KLAIM_STATUS, type KlaimStatus } from '@/types'
import type { AuthUser } from '@/types/auth'
import type { KlaimCreateInput, KlaimSearchInput, KlaimStatusInput } from '@/validators/klaim'

export const CLAIM_TRANSITIONS: Readonly<Record<KlaimStatus, readonly KlaimStatus[]>> = {
  draft: ['pending', 'disetujui', 'ditolak'],
  pending: ['draft', 'disetujui', 'ditolak'],
  ditolak: ['draft', 'pending'],
  disetujui: [],
}

function serializeClaim(claim: {
  id_klaim: number
  kode_cbgs: string
  status_klaim: string
  tanggal_klaim: Date
  nominal_klaim: unknown
  alasan_pending_tolak: string | null
  rekam: {
    id_rekam: number
    tanggal_kunjungan: Date
    jenis_perawatan: string
    pasien: { id_pasien: number; nama: string; nik: string; no_bpjs?: string | null }
  }
  tarif?: { deskripsi: string }
  petugas?: { nama: string }
}) {
  return {
    id_klaim: claim.id_klaim,
    kode_cbgs: claim.kode_cbgs,
    deskripsi_cbgs: claim.tarif?.deskripsi ?? null,
    status_klaim: claim.status_klaim,
    tanggal_klaim: claim.tanggal_klaim.toISOString().slice(0, 10),
    nominal_klaim: Number(claim.nominal_klaim),
    alasan_pending_tolak: claim.alasan_pending_tolak,
    petugas: claim.petugas?.nama ?? null,
    rekam_medis: {
      id_rekam: claim.rekam.id_rekam,
      tanggal_kunjungan: claim.rekam.tanggal_kunjungan.toISOString(),
      jenis_perawatan: claim.rekam.jenis_perawatan,
      pasien: claim.rekam.pasien,
    },
  }
}

export const klaimService = {
  async list(params: KlaimSearchInput) {
    const { items, total } = await klaimRepository.list({
      status: params.status,
      tanggalMulai: params.tanggal_mulai || undefined,
      tanggalSelesai: params.tanggal_selesai || undefined,
      page: params.page,
      limit: params.limit,
    })

    return toPaginated(items.map(serializeClaim), total, params.page, params.limit)
  },

  async detail(id: number) {
    const claim = await klaimRepository.findById(id)
    if (!claim) throw new NotFoundError('Klaim tidak ditemukan')

    return {
      ...serializeClaim(claim),
      tarif: {
        kode_cbgs: claim.tarif.kode_cbgs,
        deskripsi: claim.tarif.deskripsi,
        tarif: Number(claim.tarif.tarif),
      },
      rekam_medis: {
        id_rekam: claim.rekam.id_rekam,
        tanggal_kunjungan: claim.rekam.tanggal_kunjungan.toISOString(),
        tanggal_pulang: claim.rekam.tanggal_pulang?.toISOString() ?? null,
        jenis_perawatan: claim.rekam.jenis_perawatan,
        keluhan: claim.rekam.keluhan,
        catatan: claim.rekam.catatan,
        pasien: claim.rekam.pasien,
        dokter: claim.rekam.dokter,
        diagnosis: claim.rekam.diagnosis.map((row) => ({
          kode_icd10: row.kode_icd10,
          nama_diagnosis: row.diagnosis.nama_diagnosis,
          jenis: row.jenis,
        })),
        tindakan: claim.rekam.tindakan.map((row) => ({
          kode_tindakan: row.kode_tindakan,
          nama_tindakan: row.tindakan.nama_tindakan,
          jumlah: row.jumlah,
          tarif_standar: Number(row.tindakan.tarif_standar),
        })),
      },
    }
  },

  async create(actor: AuthUser, input: KlaimCreateInput) {
    if (!canGroupClaim(actor)) {
      throw new ForbiddenError('Hanya petugas casemix atau admin yang dapat membentuk berkas klaim')
    }

    const rekam = await rekamMedisRepository.findById(input.id_rekam)
    if (!rekam) throw new NotFoundError('Rekam medis tidak ditemukan')

    if (rekam.klaim) throw new ConflictError('Rekam medis ini sudah memiliki berkas klaim')

    const primary = rekam.diagnosis.find((row) => row.jenis === 'primer')
    if (!primary) {
      throw new ValidationError('Klaim hanya dapat dibentuk setelah diagnosis primer ditetapkan')
    }

    const tarif = await masterRepository.findTarif(input.kode_cbgs)
    if (!tarif) throw new ValidationError(`Kode INA-CBGs ${input.kode_cbgs} tidak ditemukan pada master tarif`)

    const created = await prisma.$transaction(async (tx) => {
      const row = await tx.klaim.create({
        data: {
          id_rekam: input.id_rekam,
          kode_cbgs: tarif.kode_cbgs,
          id_petugas_casemix: actor.id_user,
          status_klaim: KLAIM_STATUS.DRAFT,
          nominal_klaim: tarif.tarif,
        },
      })

      await recordAuditLog(tx, {
        userId: actor.id_user,
        table: 'klaim',
        action: 'INSERT',
        recordId: row.id_klaim,
      })

      return row
    })

    return {
      id_klaim: created.id_klaim,
      status_klaim: created.status_klaim,
      kode_cbgs: created.kode_cbgs,
      nominal_klaim: Number(created.nominal_klaim),
    }
  },

  async updateStatus(actor: AuthUser, id: number, input: KlaimStatusInput) {
    if (!canUpdateClaimStatus(actor)) {
      throw new ForbiddenError('Hanya petugas casemix atau admin yang dapat mengubah status klaim')
    }

    const claim = await klaimRepository.findById(id)
    if (!claim) throw new NotFoundError('Klaim tidak ditemukan')

    const current = claim.status_klaim as KlaimStatus
    const next = input.status_klaim

    if (current === next) {
      throw new ValidationError(`Klaim sudah berstatus ${next}`)
    }

    if (!CLAIM_TRANSITIONS[current].includes(next)) {
      throw new ConflictError(`Transisi status dari ${current} ke ${next} tidak diizinkan`)
    }

    const requiresReason = next === KLAIM_STATUS.PENDING || next === KLAIM_STATUS.DITOLAK
    const reason = input.alasan_pending_tolak?.trim() || null

    if (requiresReason && !reason) {
      throw new ValidationError('Alasan wajib diisi untuk status pending atau ditolak')
    }

    const updated = await prisma.$transaction(async (tx) => {
      const row = await tx.klaim.update({
        where: { id_klaim: id },
        data: {
          status_klaim: next,
          alasan_pending_tolak: requiresReason ? reason : null,
        },
      })

      await recordAuditLog(tx, {
        userId: actor.id_user,
        table: 'klaim',
        action: 'UPDATE',
        recordId: id,
      })

      return row
    })

    return {
      id_klaim: updated.id_klaim,
      status_klaim: updated.status_klaim,
      alasan_pending_tolak: updated.alasan_pending_tolak,
      nominal_klaim: Number(updated.nominal_klaim),
    }
  },

  async listApproved() {
    const rows = await klaimRepository.findByStatus('disetujui')
    return rows.map(serializeClaim)
  },
}
