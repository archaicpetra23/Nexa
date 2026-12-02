import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import {
  ArrowLeft,
  ClipboardList,
  CreditCard,
  FileText,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from 'lucide-react'
import { PageHeader, Panel, PanelHead, StatusBadge } from '@/components/layout/PageChrome'
import { getCurrentUser } from '@/lib/auth'
import { canReadClaim, canUpdateClaimStatus } from '@/lib/permissions'
import { claimCode, formatCurrency, formatDate, jenisKelaminLabel, patientCode, rekamCode } from '@/lib/format'
import { CLAIM_TRANSITIONS, klaimService } from '@/services/klaimService'
import type { KlaimStatus } from '@/types'
import { ClaimStatusForm } from './ClaimStatusForm'

export const dynamic = 'force-dynamic'

export default async function KlaimDetailPage({ params }: { params: { id: string } }) {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  if (!canReadClaim(user)) redirect('/dashboard')

  const id = Number(params.id)
  if (!Number.isInteger(id) || id <= 0) notFound()

  const claim = await klaimService.detail(id).catch(() => null)
  if (!claim) notFound()

  const primary = claim.rekam_medis.diagnosis.find((row) => row.jenis === 'primer')
  const totalTindakan = claim.rekam_medis.tindakan.reduce(
    (sum, row) => sum + row.tarif_standar * row.jumlah,
    0,
  )
  const allowed = canUpdateClaimStatus(user)
    ? CLAIM_TRANSITIONS[claim.status_klaim as KlaimStatus]
    : []

  return (
    <>
      <PageHeader
        title={`Klaim ${claimCode(claim.id_klaim)}`}
        description={`${claim.rekam_medis.pasien.nama} · ${patientCode(claim.rekam_medis.pasien.id_pasien)} · ${claim.kode_cbgs}`}
        icon={CreditCard}
        eyebrow="Casemix & Klaim"
        actions={
          <Link
            href="/klaim"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E2DB] bg-white px-3 text-[13px] font-medium text-slate-600 hover:bg-[#F7F6F3]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali
          </Link>
        }
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Status Klaim" value={<StatusBadge status={claim.status_klaim} />} />
        <Stat label="Nominal Klaim" value={<span className="text-primary">{formatCurrency(claim.nominal_klaim)}</span>} />
        <Stat label="Kode INA-CBGs" value={<span className="font-mono">{claim.kode_cbgs}</span>} />
        <Stat label="Petugas Casemix" value={claim.petugas ?? '-'} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-5">
          <Panel>
            <PanelHead title="Informasi Klaim" description={claim.tarif.deskripsi} />
            <dl className="divide-y divide-[#E5E2DB] border-t border-[#E5E2DB] text-sm">
              <Row label="Tanggal Klaim" value={formatDate(claim.tanggal_klaim)} />
              <Row label="Kode INA-CBGs" value={<span className="font-mono">{claim.tarif.kode_cbgs}</span>} />
              <Row label="Tarif Master" value={formatCurrency(claim.tarif.tarif)} />
              <Row label="Nominal Diklaim" value={formatCurrency(claim.nominal_klaim)} />
              <Row
                label="Catatan Status"
                value={
                  claim.alasan_pending_tolak ? (
                    <span className="rounded-md border border-[#FBF3E5] bg-[#FDF9F1] px-2 py-1 text-[#B7791F]">
                      {claim.alasan_pending_tolak}
                    </span>
                  ) : (
                    '-'
                  )
                }
              />
            </dl>
          </Panel>

          <Panel>
            <PanelHead
              title="Ringkasan Rekam Medis"
              description={`${rekamCode(claim.rekam_medis.id_rekam)} · ${formatDate(claim.rekam_medis.tanggal_kunjungan)}`}
              action={
                <Link
                  href={`/rekam-medis/${claim.rekam_medis.id_rekam}`}
                  className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline"
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  Buka rekam medis
                </Link>
              }
            />
            <div className="grid gap-4 border-t border-[#E5E2DB] px-5 py-4 sm:grid-cols-2">
              <Info
                icon={UserRound}
                label="Pasien"
                value={claim.rekam_medis.pasien.nama}
                detail={`${claim.rekam_medis.pasien.nik} · ${jenisKelaminLabel(claim.rekam_medis.pasien.jenis_kelamin)}`}
              />
              <Info
                icon={Stethoscope}
                label="Dokter DPJP"
                value={claim.rekam_medis.dokter.nama}
                detail={claim.rekam_medis.dokter.profesi}
              />
              <Info
                icon={ClipboardList}
                label="Jenis Perawatan"
                value={claim.rekam_medis.jenis_perawatan === 'rawat_inap' ? 'Rawat Inap' : 'Rawat Jalan'}
                detail={formatDate(claim.rekam_medis.tanggal_kunjungan)}
              />
              <Info
                icon={ClipboardList}
                label="Total Tarif Tindakan"
                value={formatCurrency(totalTindakan)}
                detail={`${claim.rekam_medis.tindakan.length} tindakan tercatat`}
              />
            </div>
          </Panel>

          <Panel>
            <PanelHead title="Diagnosis & Tindakan" description="Dasar penentuan kelompok INA-CBGs" />
            <div className="grid gap-0 border-t border-[#E5E2DB] sm:grid-cols-2">
              <div className="border-b border-[#E5E2DB] px-5 py-4 sm:border-b-0 sm:border-r">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
                  Diagnosis ICD-10
                </p>
                {claim.rekam_medis.diagnosis.length === 0 ? (
                  <p className="text-[13px] text-[#6B7280]">Belum ada diagnosis.</p>
                ) : (
                  <ul className="space-y-2">
                    {claim.rekam_medis.diagnosis.map((row) => (
                      <li key={row.kode_icd10} className="flex items-start gap-2">
                        <span className="mt-0.5 inline-flex shrink-0 items-center rounded bg-[#EFEFEC] px-2 py-0.5 font-mono text-[11px] font-semibold">
                          {row.kode_icd10}
                        </span>
                        <span className="text-[13px] text-[#1F2937]">
                          {row.nama_diagnosis}
                          {row.jenis === 'primer' ? (
                            <em className="ml-1.5 rounded-full bg-[#EAF4EE] px-1.5 py-0.5 text-[10px] font-semibold not-italic text-[#2F7A4F]">
                              Primer
                            </em>
                          ) : null}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="px-5 py-4">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
                  Tindakan ICD-9 CM
                </p>
                {claim.rekam_medis.tindakan.length === 0 ? (
                  <p className="text-[13px] text-[#6B7280]">Belum ada tindakan.</p>
                ) : (
                  <ul className="space-y-2">
                    {claim.rekam_medis.tindakan.map((row) => (
                      <li key={row.kode_tindakan} className="flex items-start justify-between gap-3">
                        <span className="text-[13px] text-[#1F2937]">
                          <span className="mr-2 font-mono text-[11px] text-slate-500">{row.kode_tindakan}</span>
                          {row.nama_tindakan}
                        </span>
                        <span className="shrink-0 text-[11px] text-slate-500">x{row.jumlah}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            {primary ? (
              <div className="flex items-start gap-2 border-t border-[#E5E2DB] bg-[#F4FAF6] px-5 py-3 text-[12px] text-[#2F7A4F]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                Diagnosis primer {primary.kode_icd10} menjadi acuan utama kelompok INA-CBGs.
              </div>
            ) : null}
          </Panel>
        </div>

        <div className="space-y-5">
          <div id="status-klaim" className="scroll-mt-24">
            <ClaimStatusForm
              klaimId={claim.id_klaim}
              currentStatus={claim.status_klaim}
              allowed={allowed}
            />
          </div>
          <Panel>
            <PanelHead title="Alur Status Klaim" description="Ketentuan transisi oleh petugas casemix atau admin" />
            <ol className="space-y-2.5 border-t border-[#E5E2DB] px-5 py-4 text-[13px] text-[#6B7280]">
              <li>Draft dapat diajukan ke pending atau langsung disetujui/ditolak.</li>
              <li>Pending dapat dikembalikan ke draft atau diputuskan.</li>
              <li>Ditolak dapat diperbaiki menjadi draft lalu diajukan kembali.</li>
              <li>Disetujui bersifat final dan mengunci rekam medis terkait.</li>
            </ol>
          </Panel>
        </div>
      </div>
    </>
  )
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <article className="rounded-md border border-[#E5E2DB] bg-white p-4 shadow-card">
      <p className="text-[11px] uppercase tracking-wide text-[#6B7280]">{label}</p>
      <p className="mt-1.5 text-sm font-semibold text-[#1F2937]">{value}</p>
    </article>
  )
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 px-5 py-3">
      <dt className="text-[13px] text-[#6B7280]">{label}</dt>
      <dd className="max-w-[60%] text-right text-[13px] font-medium text-[#1F2937]">{value}</dd>
    </div>
  )
}

function Info({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: typeof UserRound
  label: string
  value: string
  detail: string
}) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-[#EDF1F4] text-primary">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] uppercase tracking-wide text-[#6B7280]">{label}</p>
        <p className="truncate text-[13px] font-semibold text-[#1F2937]">{value}</p>
        <p className="truncate text-[11px] text-slate-400">{detail}</p>
      </div>
    </div>
  )
}
