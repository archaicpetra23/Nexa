import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, CalendarDays, ClipboardList, Phone, MapPin, ShieldCheck } from 'lucide-react'
import { PageHeader, Panel, PanelHead, StatusBadge } from '@/components/layout/PageChrome'
import { pasienService } from '@/services/pasienService'
import { rekamMedisService } from '@/services/rekamMedisService'
import { ageFromBirthDate, formatDate, jenisKelaminLabel, patientCode, rekamCode } from '@/lib/format'

export const dynamic = 'force-dynamic'

export default async function PasienDetailPage({ params }: { params: { id: string } }) {
  const id = Number(params.id)
  if (!Number.isInteger(id) || id <= 0) notFound()

  const pasien = await pasienService.detail(id).catch(() => null)
  if (!pasien) notFound()

  const visits = await rekamMedisService.list({ pasien_id: id, status: 'all', page: 1, limit: 50 })

  return (
    <>
      <PageHeader
        title={pasien.nama}
        description={`${patientCode(pasien.id_pasien)} · ${jenisKelaminLabel(pasien.jenis_kelamin)} · ${ageFromBirthDate(pasien.tanggal_lahir)} tahun`}
        icon={ClipboardList}
        eyebrow="Profil Pasien"
        actions={
          <Link
            href="/pasien"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E2DB] bg-white px-3 text-[13px] font-medium text-slate-600 hover:bg-[#F7F6F3]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali
          </Link>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_1.6fr]">
        <Panel>
          <PanelHead title="Identitas Pasien" description="Data master yang tersimpan" />
          <dl className="divide-y divide-[#E5E2DB] border-t border-[#E5E2DB] text-sm">
            <Row label="NIK" value={<span className="font-mono">{pasien.nik}</span>} />
            <Row label="No. BPJS" value={<span className="font-mono">{pasien.no_bpjs || '-'}</span>} />
            <Row label="Tanggal Lahir" value={formatDate(pasien.tanggal_lahir)} />
            <Row label="Jenis Kelamin" value={jenisKelaminLabel(pasien.jenis_kelamin)} />
            <Row
              label="Alamat"
              value={
                <span className="flex items-start gap-1.5">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                  {pasien.alamat}
                </span>
              }
            />
            <Row
              label="No. HP"
              value={
                <span className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  {pasien.no_hp || '-'}
                </span>
              }
            />
            <Row label="Terdaftar" value={formatDate(pasien.created_at)} />
          </dl>
          <div className="m-4 flex items-start gap-2 rounded-md border border-[#CFE3D6] bg-[#F4FAF6] px-3 py-2.5 text-xs text-[#2F7A4F]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            Data pasien hanya dapat diubah oleh Petugas Rekam Medis dan diarsipkan tanpa menghapus riwayat.
          </div>
        </Panel>

        <Panel>
          <PanelHead
            title="Riwayat Kunjungan"
            description={`${visits.total} kunjungan tercatat`}
            action={
              <Link
                href={`/rekam-medis?pasien_id=${pasien.id_pasien}`}
                className="text-[13px] font-semibold text-primary hover:underline"
              >
                Lihat semua
              </Link>
            }
          />
          <div className="overflow-x-auto border-t border-[#E5E2DB]">
            <table className="w-full min-w-[560px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#FAF9F7] text-[11px] uppercase tracking-wide text-[#6B7280]">
                  <th scope="col" className="px-5 py-3 font-medium">No. Rekam</th>
                  <th scope="col" className="px-5 py-3 font-medium">Tanggal</th>
                  <th scope="col" className="px-5 py-3 font-medium">Perawatan</th>
                  <th scope="col" className="px-5 py-3 font-medium">DPJP</th>
                  <th scope="col" className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {visits.items.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-[#6B7280]">
                      <CalendarDays className="mx-auto mb-2 h-5 w-5 text-slate-300" aria-hidden="true" />
                      Belum ada kunjungan untuk pasien ini.
                    </td>
                  </tr>
                ) : (
                  visits.items.map((visit) => (
                    <tr key={visit.id_rekam} className="border-t border-[#E5E2DB] hover:bg-[#FCFBF9]">
                      <td className="whitespace-nowrap px-5 py-3">
                        <Link
                          href={`/rekam-medis/${visit.id_rekam}`}
                          className="font-mono text-xs font-semibold text-primary hover:underline"
                        >
                          {rekamCode(visit.id_rekam)}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                        {formatDate(visit.tanggal_kunjungan)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                        {visit.jenis_perawatan === 'rawat_inap' ? 'Rawat Inap' : 'Rawat Jalan'}
                      </td>
                      <td className="px-5 py-3 text-slate-600">{visit.dokter.nama}</td>
                      <td className="px-5 py-3">
                        <StatusBadge status={visit.tanggal_pulang ? 'selesai' : 'aktif'} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </>
  )
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 px-5 py-3">
      <dt className="text-[13px] text-[#6B7280]">{label}</dt>
      <dd className="max-w-[62%] text-right text-[13px] font-medium text-[#1F2937]">{value}</dd>
    </div>
  )
}
