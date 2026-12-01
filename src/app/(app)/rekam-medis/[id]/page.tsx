import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import {
  ArrowLeft,
  CalendarDays,
  ClipboardList,
  Stethoscope,
  UserRound,
} from 'lucide-react'
import { PageHeader, Panel, PanelHead, StatusBadge } from '@/components/layout/PageChrome'
import { getCurrentUser } from '@/lib/auth'
import { canEditDiagnosis, canEditRekamHeader, canEditTindakan, canGroupClaim } from '@/lib/permissions'
import { rekamMedisService } from '@/services/rekamMedisService'
import { USER_ROLES } from '@/types'
import { formatDate, jenisKelaminLabel, patientCode, rekamCode } from '@/lib/format'
import { DiagnosisPanel } from './DiagnosisPanel'
import { TindakanPanel } from './TindakanPanel'
import { ClaimSummary, CreateClaimPanel } from './CreateClaimPanel'
import { RekamHeaderActions } from './RekamHeaderActions'

export const dynamic = 'force-dynamic'

export default async function RekamMedisDetailPage({ params }: { params: { id: string } }) {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const id = Number(params.id)
  if (!Number.isInteger(id) || id <= 0) notFound()

  const record = await rekamMedisService.detail(id).catch(() => null)
  if (!record) notFound()

  const locked = record.klaim?.status_klaim === 'disetujui'
  const canEditHeader = canEditRekamHeader(user, { id_dokter: record.dokter.id_user }) && !locked
  const canEditDiagnoses = canEditDiagnosis(user, { id_dokter: record.dokter.id_user }) && !locked
  const canEditProcedures = canEditTindakan(user) && !locked
  const primary = record.diagnosis.find((row) => row.jenis === 'primer') ?? null

  return (
    <>
      <PageHeader
        title={`Rekam Medis ${rekamCode(record.id_rekam)}`}
        description={`${record.pasien.nama} · ${patientCode(record.pasien.id_pasien)} · ${record.jenis_perawatan === 'rawat_inap' ? 'Rawat Inap' : 'Rawat Jalan'}`}
        icon={ClipboardList}
        eyebrow="Pelayanan Klinis"
        actions={
          <>
            {canEditHeader ? (
              <RekamHeaderActions
                rekamId={record.id_rekam}
                initial={{
                  jenis_perawatan: record.jenis_perawatan,
                  tanggal_pulang: record.tanggal_pulang,
                  keluhan: record.keluhan,
                  catatan: record.catatan,
                }}
              />
            ) : null}
            <Link
              href="/rekam-medis"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E2DB] bg-white px-3 text-[13px] font-medium text-slate-600 hover:bg-[#F7F6F3]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Kembali
            </Link>
          </>
        }
      />

      {locked ? (
        <p className="mb-5 rounded-md border border-[#CFE3D6] bg-[#F4FAF6] px-3 py-2.5 text-[13px] text-[#2F7A4F]">
          Klaim telah disetujui. Rekam medis dikunci dan tidak dapat diubah.
        </p>
      ) : null}

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <InfoCard
          icon={UserRound}
          label="Pasien"
          value={record.pasien.nama}
          detail={`${record.pasien.nik} · ${jenisKelaminLabel(record.pasien.jenis_kelamin)}`}
        />
        <InfoCard
          icon={Stethoscope}
          label="Dokter DPJP"
          value={record.dokter.nama}
          detail={record.dokter.profesi}
        />
        <InfoCard
          icon={CalendarDays}
          label="Kunjungan"
          value={formatDate(record.tanggal_kunjungan)}
          detail={`${record.length_of_stay ?? 0} hari perawatan`}
        />
        <InfoCard
          icon={ClipboardList}
          label="Berkas Klaim"
          value={record.klaim?.kode_cbgs ?? 'Belum dibentuk'}
          detail={record.klaim ? `Nominal ${record.klaim.nominal_klaim.toLocaleString('id-ID')}` : 'Menunggu casemix'}
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <div className="space-y-5">
          <Panel>
            <PanelHead title="Ringkasan Klinis" description={record.keluhan} />
            <dl className="grid gap-0 border-t border-[#E5E2DB] sm:grid-cols-2">
              <div className="border-b border-[#E5E2DB] px-5 py-3 sm:border-r">
                <dt className="text-[11px] uppercase tracking-wide text-[#6B7280]">Tanggal Pulang</dt>
                <dd className="mt-1 text-[13px] font-medium text-[#1F2937]">
                  {record.tanggal_pulang ? formatDate(record.tanggal_pulang) : 'Masih dirawat'}
                </dd>
              </div>
              <div className="border-b border-[#E5E2DB] px-5 py-3">
                <dt className="text-[11px] uppercase tracking-wide text-[#6B7280]">No. BPJS</dt>
                <dd className="mt-1 font-mono text-[13px] font-medium text-[#1F2937]">
                  {record.pasien.no_bpjs || '-'}
                </dd>
              </div>
              <div className="px-5 py-3 sm:col-span-2">
                <dt className="text-[11px] uppercase tracking-wide text-[#6B7280]">Catatan</dt>
                <dd className="mt-1 text-[13px] text-slate-600">{record.catatan || 'Tidak ada catatan tambahan.'}</dd>
              </div>
            </dl>
          </Panel>

          <DiagnosisPanel
            rekamId={record.id_rekam}
            items={record.diagnosis}
            canEdit={canEditDiagnoses}
            locked={locked}
          />
          <TindakanPanel
            rekamId={record.id_rekam}
            items={record.tindakan}
            canEdit={canEditProcedures}
            locked={locked}
          />
        </div>

        <div className="space-y-5">
          {record.klaim ? (
            <ClaimSummary claim={record.klaim} />
          ) : (
            <CreateClaimPanel
              rekamId={record.id_rekam}
              primaryCode={primary?.kode_icd10 ?? null}
              tindakanCodes={record.tindakan.map((row) => row.kode_tindakan)}
              canCreate={canGroupClaim(user) && user.role === USER_ROLES.PETUGAS_CASEMIX}
            />
          )}

          <Panel>
            <PanelHead title="Kelengkapan Berkas" description="Checklist sebelum klaim diajukan" />
            <ul className="space-y-2.5 border-t border-[#E5E2DB] px-5 py-4 text-[13px]">
              <ChecklistRow label="Identitas pasien lengkap" done={Boolean(record.pasien.nik && record.pasien.no_bpjs)} />
              <ChecklistRow label="Diagnosis primer ditetapkan" done={Boolean(primary)} />
              <ChecklistRow label="Tindakan medis tercatat" done={record.tindakan.length > 0} />
              <ChecklistRow label="Berkas klaim dibentuk" done={Boolean(record.klaim)} />
              <ChecklistRow
                label="Klaim disetujui verifikator"
                done={record.klaim?.status_klaim === 'disetujui'}
              />
            </ul>
            {record.klaim ? (
              <div className="flex items-center justify-between gap-3 border-t border-[#E5E2DB] px-5 py-3">
                <span className="text-[13px] text-[#6B7280]">Status klaim</span>
                <StatusBadge status={record.klaim.status_klaim} />
              </div>
            ) : null}
          </Panel>
        </div>
      </div>
    </>
  )
}

function InfoCard({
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
    <article className="rounded-md border border-[#E5E2DB] bg-white p-4 shadow-card">
      <div className="flex items-center gap-2 text-[11px] uppercase tracking-wide text-[#6B7280]">
        <Icon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
        {label}
      </div>
      <p className="mt-2 truncate text-sm font-semibold text-[#1F2937]">{value}</p>
      <p className="mt-0.5 truncate text-[11px] text-slate-400">{detail}</p>
    </article>
  )
}

function ChecklistRow({ label, done }: { label: string; done: boolean }) {
  return (
    <li className="flex items-center gap-2.5">
      <span
        className={
          done
            ? 'grid h-4 w-4 shrink-0 place-items-center rounded-full bg-[#2F7A4F] text-white'
            : 'h-4 w-4 shrink-0 rounded-full border border-slate-300'
        }
        aria-hidden="true"
      >
        {done ? (
          <svg viewBox="0 0 24 24" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth={3}>
            <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : null}
      </span>
      <span className={done ? 'text-[#1F2937]' : 'text-[#6B7280]'}>{label}</span>
    </li>
  )
}
