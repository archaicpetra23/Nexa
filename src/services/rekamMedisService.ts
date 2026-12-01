import { recordAuditLog } from '@/lib/audit'
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/lib/errors'
import { toPaginated } from '@/lib/pagination'
import { prisma } from '@/lib/prisma'
import { canCreateRekam, canEditDiagnosis, canEditRekamHeader, canEditTindakan } from '@/lib/permissions'
import { masterRepository } from '@/repositories/masterRepository'
import { rekamMedisRepository } from '@/repositories/rekamMedisRepository'
import type { AuthUser } from '@/types/auth'
import type {
  DiagnosisInput,
  RekamCreateInput,
  RekamSearchInput,
  RekamUpdateInput,
  TindakanInput,
} from '@/validators/rekamMedis'

function serializeSummary(record: {
  id_rekam: number
  tanggal_kunjungan: Date
  tanggal_pulang: Date | null
  jenis_perawatan: string
  keluhan: string
  catatan: string | null
  pasien: { id_pasien: number; nama: string; nik: string; no_bpjs: string | null; jenis_kelamin: string }
  dokter: { id_user: number; nama: string; profesi: string }
}) {
  const los =
    record.jenis_perawatan === 'rawat_inap'
      ? Math.max(
          1,
          Math.ceil(
            ((record.tanggal_pulang ?? new Date()).getTime() - record.tanggal_kunjungan.getTime()) /
              (1000 * 60 * 60 * 24),
          ),
        )
      : null

  return {
    id_rekam: record.id_rekam,
    tanggal_kunjungan: record.tanggal_kunjungan.toISOString(),
    tanggal_pulang: record.tanggal_pulang?.toISOString() ?? null,
    jenis_perawatan: record.jenis_perawatan,
    keluhan: record.keluhan,
    catatan: record.catatan,
    length_of_stay: los,
    pasien: record.pasien,
    dokter: record.dokter,
  }
}

async function getRecordOrThrow(id: number) {
  const record = await rekamMedisRepository.findById(id)
  if (!record) throw new NotFoundError('Rekam medis tidak ditemukan')
  return record
}

export const rekamMedisService = {
  async list(params: RekamSearchInput) {
    const { items, total } = await rekamMedisRepository.list({
      pasienId: params.pasien_id,
      status: params.status,
      page: params.page,
      limit: params.limit,
    })

    return toPaginated(items.map(serializeSummary), total, params.page, params.limit)
  },

  async detail(id: number) {
    const record = await getRecordOrThrow(id)
    return {
      ...serializeSummary(record),
      pasien: {
        id_pasien: record.pasien.id_pasien,
        nama: record.pasien.nama,
        nik: record.pasien.nik,
        no_bpjs: record.pasien.no_bpjs,
        tanggal_lahir: record.pasien.tanggal_lahir.toISOString().slice(0, 10),
        jenis_kelamin: record.pasien.jenis_kelamin,
        alamat: record.pasien.alamat,
        no_hp: record.pasien.no_hp,
      },
      diagnosis: record.diagnosis.map((row) => ({
        id: row.id,
        kode_icd10: row.kode_icd10,
        nama_diagnosis: row.diagnosis.nama_diagnosis,
        jenis: row.jenis,
      })),
      tindakan: record.tindakan.map((row) => ({
        id_detail: row.id_detail,
        kode_tindakan: row.kode_tindakan,
        nama_tindakan: row.tindakan.nama_tindakan,
        tarif_standar: Number(row.tindakan.tarif_standar),
        jumlah: row.jumlah,
        subtotal: Number(row.tindakan.tarif_standar) * row.jumlah,
      })),
      klaim: record.klaim
        ? {
            id_klaim: record.klaim.id_klaim,
            kode_cbgs: record.klaim.kode_cbgs,
            deskripsi_cbgs: record.klaim.tarif.deskripsi,
            status_klaim: record.klaim.status_klaim,
            nominal_klaim: Number(record.klaim.nominal_klaim),
            alasan_pending_tolak: record.klaim.alasan_pending_tolak,
            tanggal_klaim: record.klaim.tanggal_klaim.toISOString().slice(0, 10),
            petugas: record.klaim.petugas.nama,
          }
        : null,
    }
  },

  async create(actor: AuthUser, input: RekamCreateInput) {
    if (!canCreateRekam(actor)) {
      throw new ForbiddenError('Hanya petugas rekam medis yang dapat membuka kunjungan')
    }

    const pasien = await prisma.pasien.findFirst({
      where: { id_pasien: input.id_pasien, deleted_at: null },
    })
    if (!pasien) throw new NotFoundError('Pasien tidak ditemukan')

    const dokter = await prisma.user.findFirst({
      where: {
        id_user: input.id_dokter,
        deleted_at: null,
        role: { nama_role: 'dokter_dpjp' },
      },
    })
    if (!dokter) throw new ValidationError('Dokter DPJP yang dipilih tidak valid')

    const tanggalKunjungan = input.tanggal_kunjungan
      ? new Date(input.tanggal_kunjungan)
      : new Date()

    if (input.tanggal_pulang) {
      const tanggalPulang = new Date(input.tanggal_pulang)
      if (tanggalPulang.getTime() < tanggalKunjungan.getTime()) {
        throw new ValidationError('Tanggal pulang tidak boleh lebih awal dari tanggal kunjungan')
      }
    }

    const record = await prisma.$transaction(async (tx) => {
      const created = await tx.rekamMedis.create({
        data: {
          id_pasien: input.id_pasien,
          id_dokter: input.id_dokter,
          tanggal_kunjungan: tanggalKunjungan,
          tanggal_pulang: input.tanggal_pulang ? new Date(input.tanggal_pulang) : null,
          jenis_perawatan: input.jenis_perawatan,
          keluhan: input.keluhan,
          catatan: input.catatan || null,
        },
      })

      await recordAuditLog(tx, {
        userId: actor.id_user,
        table: 'rekam_medis',
        action: 'INSERT',
        recordId: created.id_rekam,
      })

      return created
    })

    return { id_rekam: record.id_rekam }
  },

  async update(actor: AuthUser, id: number, input: RekamUpdateInput) {
    const record = await getRecordOrThrow(id)

    if (!canEditRekamHeader(actor, record)) {
      throw new ForbiddenError('Hanya dokter DPJP penanggung jawab yang dapat memperbarui kunjungan')
    }

    if (record.klaim?.status_klaim === 'disetujui') {
      throw new ConflictError('Rekam medis dengan klaim disetujui tidak dapat diubah')
    }

    if (input.tanggal_pulang) {
      const pulang = new Date(input.tanggal_pulang)
      if (pulang.getTime() < record.tanggal_kunjungan.getTime()) {
        throw new ValidationError('Tanggal pulang tidak boleh lebih awal dari tanggal kunjungan')
      }
    }

    if (input.id_dokter) {
      const dokter = await prisma.user.findFirst({
        where: { id_user: input.id_dokter, deleted_at: null, role: { nama_role: 'dokter_dpjp' } },
      })
      if (!dokter) throw new ValidationError('Dokter DPJP yang dipilih tidak valid')
    }

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.rekamMedis.update({
        where: { id_rekam: id },
        data: {
          ...(input.id_dokter ? { id_dokter: input.id_dokter } : {}),
          ...(input.tanggal_pulang !== undefined
            ? { tanggal_pulang: input.tanggal_pulang ? new Date(input.tanggal_pulang) : null }
            : {}),
          ...(input.jenis_perawatan ? { jenis_perawatan: input.jenis_perawatan } : {}),
          ...(input.keluhan !== undefined ? { keluhan: input.keluhan } : {}),
          ...(input.catatan !== undefined ? { catatan: input.catatan || null } : {}),
        },
      })

      await recordAuditLog(tx, {
        userId: actor.id_user,
        table: 'rekam_medis',
        action: 'UPDATE',
        recordId: id,
      })

      return result
    })

    return serializeSummary({
      ...updated,
      pasien: record.pasien,
      dokter: record.dokter,
    })
  },

  async addDiagnosis(actor: AuthUser, id: number, input: DiagnosisInput) {
    const record = await getRecordOrThrow(id)

    if (!canEditDiagnosis(actor, record)) {
      throw new ForbiddenError('Hanya dokter DPJP penanggung jawab yang dapat menetapkan diagnosis')
    }

    if (record.klaim?.status_klaim === 'disetujui') {
      throw new ConflictError('Rekam medis dengan klaim disetujui tidak dapat diubah')
    }

    const diagnosis = await masterRepository.findDiagnosis(input.kode_icd10)
    if (!diagnosis) throw new ValidationError(`Kode ICD-10 ${input.kode_icd10} tidak ditemukan`)

    const existing = await rekamMedisRepository.findDiagnosisByVisitAndCode(id, input.kode_icd10)
    if (existing) throw new ConflictError('Diagnosis dengan kode tersebut sudah tercatat pada kunjungan ini')

    if (input.jenis === 'primer') {
      const primary = await rekamMedisRepository.findPrimaryDiagnosis(id)
      if (primary) {
        throw new ConflictError('Kunjungan sudah memiliki diagnosis primer. Ubah diagnosis primer terlebih dahulu.')
      }
    }

    const created = await prisma.$transaction(async (tx) => {
      const row = await tx.rekamDiagnosis.create({
        data: { id_rekam: id, kode_icd10: input.kode_icd10, jenis: input.jenis },
        include: { diagnosis: true },
      })

      await recordAuditLog(tx, {
        userId: actor.id_user,
        table: 'rekam_diagnosis',
        action: 'INSERT',
        recordId: row.id,
      })

      return row
    })

    return {
      id: created.id,
      kode_icd10: created.kode_icd10,
      nama_diagnosis: created.diagnosis.nama_diagnosis,
      jenis: created.jenis,
    }
  },

  async removeDiagnosis(actor: AuthUser, id: number, diagnosisId: number) {
    const record = await getRecordOrThrow(id)

    if (!canEditDiagnosis(actor, record)) {
      throw new ForbiddenError('Hanya dokter DPJP penanggung jawab yang dapat menghapus diagnosis')
    }

    const row = await rekamMedisRepository.findDiagnosisById(diagnosisId)
    if (!row || row.id_rekam !== id) throw new NotFoundError('Diagnosis tidak ditemukan pada kunjungan ini')

    await prisma.$transaction(async (tx) => {
      await tx.rekamDiagnosis.delete({ where: { id: diagnosisId } })
      await recordAuditLog(tx, {
        userId: actor.id_user,
        table: 'rekam_diagnosis',
        action: 'DELETE',
        recordId: diagnosisId,
      })
    })

    return { id: diagnosisId }
  },

  async addTindakan(actor: AuthUser, id: number, input: TindakanInput) {
    const record = await getRecordOrThrow(id)

    if (!canEditTindakan(actor)) {
      throw new ForbiddenError('Hanya perawat yang dapat mencatat tindakan medis')
    }

    if (record.klaim?.status_klaim === 'disetujui') {
      throw new ConflictError('Rekam medis dengan klaim disetujui tidak dapat diubah')
    }

    const tindakan = await masterRepository.findTindakan(input.kode_tindakan)
    if (!tindakan) throw new ValidationError(`Kode tindakan ${input.kode_tindakan} tidak ditemukan`)

    const existing = await rekamMedisRepository.findTindakanByVisitAndCode(id, input.kode_tindakan)
    if (existing) throw new ConflictError('Tindakan dengan kode tersebut sudah tercatat pada kunjungan ini')

    const created = await prisma.$transaction(async (tx) => {
      const row = await tx.detailTindakan.create({
        data: { id_rekam: id, kode_tindakan: input.kode_tindakan, jumlah: input.jumlah },
        include: { tindakan: true },
      })

      await recordAuditLog(tx, {
        userId: actor.id_user,
        table: 'detail_tindakan',
        action: 'INSERT',
        recordId: row.id_detail,
      })

      return row
    })

    return {
      id_detail: created.id_detail,
      kode_tindakan: created.kode_tindakan,
      nama_tindakan: created.tindakan.nama_tindakan,
      tarif_standar: Number(created.tindakan.tarif_standar),
      jumlah: created.jumlah,
      subtotal: Number(created.tindakan.tarif_standar) * created.jumlah,
    }
  },

  async updateTindakan(actor: AuthUser, id: number, detailId: number, jumlah: number) {
    const record = await getRecordOrThrow(id)

    if (!canEditTindakan(actor)) {
      throw new ForbiddenError('Hanya perawat yang dapat mengubah tindakan medis')
    }

    if (record.klaim?.status_klaim === 'disetujui') {
      throw new ConflictError('Rekam medis dengan klaim disetujui tidak dapat diubah')
    }

    const row = await rekamMedisRepository.findTindakanById(detailId)
    if (!row || row.id_rekam !== id) throw new NotFoundError('Tindakan tidak ditemukan pada kunjungan ini')

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.detailTindakan.update({
        where: { id_detail: detailId },
        data: { jumlah },
        include: { tindakan: true },
      })

      await recordAuditLog(tx, {
        userId: actor.id_user,
        table: 'detail_tindakan',
        action: 'UPDATE',
        recordId: detailId,
      })

      return result
    })

    return {
      id_detail: updated.id_detail,
      kode_tindakan: updated.kode_tindakan,
      nama_tindakan: updated.tindakan.nama_tindakan,
      tarif_standar: Number(updated.tindakan.tarif_standar),
      jumlah: updated.jumlah,
      subtotal: Number(updated.tindakan.tarif_standar) * updated.jumlah,
    }
  },

  async removeTindakan(actor: AuthUser, id: number, detailId: number) {
    const record = await getRecordOrThrow(id)

    if (!canEditTindakan(actor)) {
      throw new ForbiddenError('Hanya perawat yang dapat menghapus tindakan medis')
    }

    if (record.klaim?.status_klaim === 'disetujui') {
      throw new ConflictError('Rekam medis dengan klaim disetujui tidak dapat diubah')
    }

    const row = await rekamMedisRepository.findTindakanById(detailId)
    if (!row || row.id_rekam !== id) throw new NotFoundError('Tindakan tidak ditemukan pada kunjungan ini')

    await prisma.$transaction(async (tx) => {
      await tx.detailTindakan.delete({ where: { id_detail: detailId } })
      await recordAuditLog(tx, {
        userId: actor.id_user,
        table: 'detail_tindakan',
        action: 'DELETE',
        recordId: detailId,
      })
    })

    return { id_detail: detailId }
  },

  listDoctors() {
    return rekamMedisRepository.listVisitorDoctors()
  },
}
