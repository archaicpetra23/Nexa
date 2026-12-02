import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const TARGET = Number(process.env.BULK_SEED_COUNT ?? 350_000)
const BATCH = Number(process.env.BULK_SEED_BATCH ?? 2_000)

// Prefiks khusus data bulk agar tidak bertabrakan dengan NIK/No BPJS demo.
const NIK_PREFIX = '9999'
const BPJS_PREFIX = '999'

const NAMA_DEPAN = [
  'Ahmad',
  'Budi',
  'Citra',
  'Dewi',
  'Eko',
  'Fitri',
  'Gilang',
  'Hana',
  'Indra',
  'Joko',
  'Kartika',
  'Lukman',
  'Maya',
  'Nanda',
  'Oscar',
  'Putri',
  'Rizky',
  'Sari',
  'Taufik',
  'Umi',
  'Vina',
  'Wahyu',
  'Yuni',
  'Zainal',
  'Agus',
  'Bella',
  'Dimas',
  'Elsa',
  'Fajar',
  'Gita',
  'Hendro',
  'Intan',
  'Jihan',
  'Krisna',
  'Lestari',
  'Mega',
  'Naufal',
  'Olivia',
  'Pandu',
  'Ratna',
  'Slamet',
  'Tari',
  'Usman',
  'Vera',
  'Wulan',
  'Yoga',
  'Zahra',
  'Arif',
  'Bunga',
  'Candra',
  'Dian',
  'Erwin',
  'Farah',
  'Gunawan',
  'Hesti',
  'Iwan',
  'Jamal',
  'Kiki',
  'Lina',
  'Mira',
  'Nur',
  'Oki',
  'Prita',
] as const

const NAMA_BELAKANG = [
  'Santoso',
  'Wijaya',
  'Pratama',
  'Lestari',
  'Nugroho',
  'Saputra',
  'Halim',
  'Kusuma',
  'Ramadhan',
  'Siregar',
  'Hidayat',
  'Permata',
  'Anggraini',
  'Firmansyah',
  'Maulana',
  'Salsabila',
  'Purnama',
  'Rahmawati',
  'Setiawan',
  'Simanjuntak',
  'Utami',
  'Wibowo',
  'Yuliana',
  'Zulkarnain',
  'Hartono',
  'Iskandar',
  'Junaedi',
  'Kurniawan',
  'Lubis',
  'Mardiana',
  'Nasution',
  'Oktaviani',
  'Pangestu',
  'Rahayu',
  'Sudrajat',
  'Tanjung',
  'Umar',
  'Verdian',
  'Wardana',
  'Yusuf',
  'Zebua',
  'Anwar',
  'Budiman',
  'Chandra',
  'Darmawan',
  'Effendi',
  'Gunadi',
  'Harahap',
  'Irfan',
  'Jailani',
] as const

const JALAN = [
  'Merdeka',
  'Sudirman',
  'Diponegoro',
  'Gatot Subroto',
  'Ahmad Yani',
  'Pahlawan',
  'Veteran',
  'Cendrawasih',
  'Melati',
  'Kenanga',
  'Anggrek',
  'Mawar',
  'Kartini',
  'Cut Nyak Dien',
  'Imam Bonjol',
  'Pemuda',
  'Sisingamangaraja',
  'Pattimura',
] as const

const KOTA = [
  'Bandung',
  'Jakarta',
  'Surabaya',
  'Yogyakarta',
  'Semarang',
  'Medan',
  'Makassar',
  'Denpasar',
  'Malang',
  'Palembang',
] as const

const KELUHAN = [
  'Demam dan nyeri kepala sejak tiga hari',
  'Nyeri dada saat aktivitas',
  'Sesak napas memberat',
  'Nyeri perut bagian kanan atas',
  'Batuk berdahak lebih dari seminggu',
  'Pusing berulang dan lemas',
  'Nyeri sendi lutut kanan',
  'Mual dan muntah sejak kemarin',
  'Luka terbuka pada tungkai',
  'Kontrol rutin tekanan darah',
] as const

const CATATAN = [
  'Pasien stabil, lanjut observasi.',
  'Diberikan terapi simtomatik, kontrol seminggu.',
  'Rencana pemeriksaan penunjang lanjutan.',
  'Edukasi pola makan dan aktivitas fisik.',
  'Rujukan internal ke poli terkait.',
] as const

const ALASAN_PENDING = [
  'Menunggu kelengkapan berkas rekam medis',
  'Menunggu verifikasi koding diagnosis primer',
  'Menunggu konfirmasi tindakan dari unit',
] as const

const ALASAN_DITOLAK = [
  'Koding tidak sesuai kaidah ICD-10',
  'Dokumen pendukung klaim tidak lengkap',
  'Tindakan tidak sesuai dengan diagnosis',
] as const

const DAY_MS = 86_400_000
const REFERENCE_DATE = Date.UTC(2026, 11, 1, 8, 0, 0)

function hash(value: number, salt: number): number {
  let x = (value + 0x9e3779b9 + salt * 0x85ebca6b) | 0
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b)
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b)
  x ^= x >>> 16
  return x >>> 0
}

function pick<T>(items: readonly T[], seq: number, salt: number): T {
  const item = items[hash(seq, salt) % items.length]
  if (item === undefined) throw new Error('Daftar referensi kosong saat bulk seed')
  return item
}

function nikFor(seq: number): string {
  return NIK_PREFIX + String(100_000_000_000 + seq).padStart(12, '0')
}

function bpjsFor(seq: number): string {
  return BPJS_PREFIX + String(1_000_000_000 + seq).padStart(10, '0')
}

function buildPasien(seq: number) {
  const nama = `${pick(NAMA_DEPAN, seq, 1)} ${pick(NAMA_BELAKANG, seq, 2)}`
  const tanggalLahir = new Date(
    Date.UTC(1940 + (hash(seq, 3) % 65), hash(seq, 4) % 12, (hash(seq, 5) % 28) + 1)
  )

  return {
    nik: nikFor(seq),
    no_bpjs: bpjsFor(seq),
    nama,
    tanggal_lahir: tanggalLahir,
    jenis_kelamin: seq % 2 === 0 ? 'L' : 'P',
    alamat: `Jl. ${pick(JALAN, seq, 6)} No. ${(hash(seq, 7) % 200) + 1}, ${pick(KOTA, seq, 8)}`,
    no_hp: `08${String(10_000_000_000 + (hash(seq, 9) % 90_000_000_000)).slice(0, 11)}`,
  }
}

function buildRekam(seq: number) {
  const jenisPerawatan = seq % 5 === 0 ? 'rawat_inap' : 'rawat_jalan'
  const tanggalKunjungan = new Date(
    REFERENCE_DATE - (hash(seq, 10) % 730) * DAY_MS - (hash(seq, 11) % 10) * 3_600_000
  )
  const durasi = jenisPerawatan === 'rawat_inap' ? (1 + (hash(seq, 12) % 6)) * DAY_MS : 4 * 3_600_000

  return {
    tanggal_kunjungan: tanggalKunjungan,
    tanggal_pulang: new Date(tanggalKunjungan.getTime() + durasi),
    jenis_perawatan: jenisPerawatan,
    keluhan: pick(KELUHAN, seq, 13),
    catatan: pick(CATATAN, seq, 14),
    created_at: tanggalKunjungan,
    updated_at: tanggalKunjungan,
  }
}

function buildKlaim(seq: number) {
  const bucket = seq % 20
  let status: 'draft' | 'pending' | 'disetujui' | 'ditolak'
  if (bucket < 10) status = 'disetujui'
  else if (bucket < 14) status = 'pending'
  else if (bucket < 17) status = 'draft'
  else status = 'ditolak'

  let alasan: string | null = null
  if (status === 'pending') alasan = pick(ALASAN_PENDING, seq, 15)
  else if (status === 'ditolak') alasan = pick(ALASAN_DITOLAK, seq, 16)

  return { status, alasan }
}

async function main() {
  if (!Number.isInteger(TARGET) || TARGET <= 0) {
    throw new Error('BULK_SEED_COUNT harus bilangan bulat positif')
  }
  if (!Number.isInteger(BATCH) || BATCH <= 0) {
    throw new Error('BULK_SEED_BATCH harus bilangan bulat positif')
  }

  const dokter = await prisma.user.findFirst({
    where: { username: 'dokter', deleted_at: null },
    select: { id_user: true },
  })
  const casemix = await prisma.user.findFirst({
    where: { username: 'casemix', deleted_at: null },
    select: { id_user: true },
  })
  const tarif = await prisma.tarifCbg.findMany({
    select: { kode_cbgs: true, tarif: true },
    orderBy: { kode_cbgs: 'asc' },
  })

  if (!dokter || !casemix) {
    throw new Error('Akun demo dokter dan casemix wajib ada sebelum bulk seed klinis')
  }
  if (tarif.length === 0) {
    throw new Error('Data tarif_cbgs kosong; jalankan seed referensi terlebih dahulu')
  }

  const existing = await prisma.pasien.count({ where: { nik: { startsWith: NIK_PREFIX } } })
  const remaining = Math.max(0, TARGET - existing)

  console.log(
    `[bulk] target ${TARGET.toLocaleString('id-ID')} pasien, sudah ada ${existing.toLocaleString('id-ID')}, akan ditambah ${remaining.toLocaleString('id-ID')}`
  )

  if (remaining === 0) {
    console.log('[bulk] dataset bulk sudah memenuhi target, tidak ada yang ditambahkan')
    return
  }

  const startedAt = Date.now()
  let processed = 0
  let seq = existing

  while (processed < remaining) {
    const size = Math.min(BATCH, remaining - processed)
    const pasienRows = Array.from({ length: size }, (_, offset) => buildPasien(seq + offset))

    await prisma.pasien.createMany({ data: pasienRows })

    const seqByNik = new Map(pasienRows.map((row, offset) => [row.nik, seq + offset]))
    const patients = await prisma.pasien.findMany({
      where: { nik: { in: pasienRows.map((row) => row.nik) } },
      select: { id_pasien: true, nik: true },
    })

    if (patients.length !== size) {
      throw new Error(`Batch pasien tidak lengkap: ${patients.length} dari ${size}`)
    }

    const rekamRows = patients.map((patient) => {
      const patientSeq = seqByNik.get(patient.nik)
      if (patientSeq === undefined) throw new Error(`Nomor urut NIK ${patient.nik} tidak ditemukan`)
      const rekam = buildRekam(patientSeq)
      return { ...rekam, id_pasien: patient.id_pasien, id_dokter: dokter.id_user }
    })

    await prisma.rekamMedis.createMany({ data: rekamRows })

    const patientIds = patients.map((patient) => patient.id_pasien)
    const rekams = await prisma.rekamMedis.findMany({
      where: { id_pasien: { in: patientIds } },
      select: { id_rekam: true, id_pasien: true },
    })

    const seqByPasien = new Map<number, number>()
    for (const patient of patients) {
      const patientSeq = seqByNik.get(patient.nik)
      if (patientSeq !== undefined) seqByPasien.set(patient.id_pasien, patientSeq)
    }

    const klaimRows = rekams.map((rekam) => {
      const patientSeq = seqByPasien.get(rekam.id_pasien)
      if (patientSeq === undefined) throw new Error(`Nomor urut kunjungan ${rekam.id_rekam} tidak ditemukan`)
      const entry = tarif[patientSeq % tarif.length]
      if (!entry) throw new Error('Tarif CBGs tidak tersedia untuk bulk seed')
      const { status, alasan } = buildKlaim(patientSeq)
      const kunjungan = buildRekam(patientSeq).tanggal_kunjungan

      return {
        id_rekam: rekam.id_rekam,
        kode_cbgs: entry.kode_cbgs,
        id_petugas_casemix: casemix.id_user,
        status_klaim: status,
        tanggal_klaim: kunjungan,
        nominal_klaim: entry.tarif,
        alasan_pending_tolak: alasan,
        created_at: kunjungan,
        updated_at: kunjungan,
      }
    })

    await prisma.klaim.createMany({ data: klaimRows })

    processed += size
    seq += size

    const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1)
    console.log(
      `[bulk] ${processed.toLocaleString('id-ID')}/${remaining.toLocaleString('id-ID')} pasien selesai (${elapsed}s)`
    )
  }

  const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1)
  console.log(`[bulk] selesai: ${processed.toLocaleString('id-ID')} pasien + kunjungan + klaim dalam ${elapsed}s`)
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (error) => {
    console.error(error)
    await prisma.$disconnect()
    process.exit(1)
  })
