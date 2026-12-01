import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

const ROLES = [
  'admin_ti',
  'petugas_rm',
  'dokter_dpjp',
  'perawat',
  'petugas_casemix',
  'keuangan',
  'manajemen',
] as const

const UNITS = [
  'Administrasi TI',
  'Pendaftaran & Rekam Medis',
  'Poliklinik Penyakit Dalam',
  'Rawat Inap',
  'Casemix',
  'Keuangan',
  'Manajemen',
] as const

const DEMO_PASSWORD = 'password123'

const DEMO_USERS = [
  {
    username: 'admin',
    nama: 'Administrator TI',
    profesi: 'Administrator Sistem',
    spesialisasi: null,
    no_str: null,
    role: 'admin_ti',
    unit: 'Administrasi TI',
  },
  {
    username: 'petugas',
    nama: 'Rani Petugas RM',
    profesi: 'Petugas Rekam Medis',
    spesialisasi: null,
    no_str: null,
    role: 'petugas_rm',
    unit: 'Pendaftaran & Rekam Medis',
  },
  {
    username: 'dokter',
    nama: 'dr. Andi Pratama, Sp.PD',
    profesi: 'Dokter Spesialis Penyakit Dalam',
    spesialisasi: 'Penyakit Dalam',
    no_str: 'STR-DPJP-001',
    role: 'dokter_dpjp',
    unit: 'Poliklinik Penyakit Dalam',
  },
  {
    username: 'perawat',
    nama: 'Ns. Siti Rahma',
    profesi: 'Perawat Bangsal',
    spesialisasi: null,
    no_str: 'STR-PRW-001',
    role: 'perawat',
    unit: 'Rawat Inap',
  },
  {
    username: 'casemix',
    nama: 'Rina Koder Casemix',
    profesi: 'Koder Casemix',
    spesialisasi: null,
    no_str: null,
    role: 'petugas_casemix',
    unit: 'Casemix',
  },
  {
    username: 'keuangan',
    nama: 'Budi Kasir',
    profesi: 'Staf Keuangan',
    spesialisasi: null,
    no_str: null,
    role: 'keuangan',
    unit: 'Keuangan',
  },
  {
    username: 'manajemen',
    nama: 'Direktur RSUD',
    profesi: 'Direksi',
    spesialisasi: null,
    no_str: null,
    role: 'manajemen',
    unit: 'Manajemen',
  },
] as const

const ICD10 = [
  ['A09', 'Diare dan gastroenteritis oleh penyebab infeksi', 'Infeksi'],
  ['A15.0', 'Tuberkulosis paru, terkonfirmasi bakteriologis', 'Infeksi'],
  ['A91', 'Demam berdarah dengue', 'Infeksi'],
  ['B34.9', 'Infeksi virus, tidak spesifik', 'Infeksi'],
  ['C50.9', 'Neoplasma ganas payudara, tidak spesifik', 'Neoplasma'],
  ['D64.9', 'Anemia, tidak spesifik', 'Darah'],
  ['E11.9', 'Diabetes melitus tipe 2 tanpa komplikasi', 'Endokrin'],
  ['E78.5', 'Hiperlipidemia, tidak spesifik', 'Endokrin'],
  ['G43.9', 'Migrain, tidak spesifik', 'Saraf'],
  ['I10', 'Hipertensi esensial (primer)', 'Sirkulasi'],
  ['I20.0', 'Angina pektoris tidak stabil', 'Sirkulasi'],
  ['I21.9', 'Infark miokard akut, tidak spesifik', 'Sirkulasi'],
  ['I25.10', 'Penyakit arteri koroner aterosklerotik', 'Sirkulasi'],
  ['I48.91', 'Fibrilasi atrium, tidak spesifik', 'Sirkulasi'],
  ['I50.9', 'Gagal jantung, tidak spesifik', 'Sirkulasi'],
  ['J06.9', 'Infeksi saluran napas atas akut', 'Respirasi'],
  ['J18.9', 'Pneumonia, tidak spesifik', 'Respirasi'],
  ['J44.9', 'Penyakit paru obstruktif kronik, tidak spesifik', 'Respirasi'],
  ['J45.9', 'Asma, tidak spesifik', 'Respirasi'],
  ['K29.7', 'Gastritis, tidak spesifik', 'Digestif'],
  ['K35.80', 'Apendisitis akut, tidak spesifik', 'Digestif'],
  ['K80.20', 'Batu kandung empedu tanpa kolesistitis', 'Digestif'],
  ['N18.9', 'Penyakit ginjal kronik, tidak spesifik', 'Genitourinaria'],
  ['N39.0', 'Infeksi saluran kemih, lokasi tidak spesifik', 'Genitourinaria'],
  ['O80', 'Persalinan spontan tunggal', 'Obstetri'],
  ['S72.0', 'Fraktur leher femur', 'Muskuloskeletal'],
  ['T78.4', 'Alergi, tidak spesifik', 'Cedera'],
  ['U07.1', 'COVID-19, virus teridentifikasi', 'Infeksi'],
  ['Z00.0', 'Pemeriksaan kesehatan umum', 'Faktor'],
  ['Z98.89', 'Status pasca prosedur, lainnya', 'Faktor'],
] as const

const ICD9 = [
  ['39.95', 'Hemodialisis', 850000],
  ['47.09', 'Apendektomi, lainnya', 4500000],
  ['51.23', 'Kolesistektomi laparoskopik', 6500000],
  ['73.59', 'Persalinan spontan, lainnya', 2500000],
  ['79.35', 'Reduksi terbuka fraktur femur dengan fiksasi internal', 9500000],
  ['81.51', 'Penggantian total panggul', 18000000],
  ['86.22', 'Debridemen luka terbuka', 950000],
  ['87.41', 'CT scan toraks', 750000],
  ['87.44', 'Foto toraks rutin', 150000],
  ['88.01', 'CT scan abdomen', 900000],
  ['88.72', 'Ekokardiografi diagnostik', 650000],
  ['89.52', 'Elektrokardiogram', 85000],
  ['90.59', 'Pemeriksaan mikroskopik darah, lainnya', 120000],
  ['93.90', 'Ventilasi mekanik non-invasif', 450000],
  ['96.04', 'Intubasi endotrakeal', 550000],
  ['96.71', 'Ventilasi mekanik invasif kurang dari 96 jam', 1200000],
  ['99.04', 'Transfusi packed red cells', 450000],
  ['99.15', 'Injeksi imunoglobulin', 2100000],
] as const

const CBGS = [
  ['I-4-10-I', 'Infark miokard akut ringan', 8500000],
  ['I-4-10-II', 'Infark miokard akut sedang', 12500000],
  ['I-4-10-III', 'Infark miokard akut berat', 18000000],
  ['J-4-16-I', 'Pneumonia ringan', 4200000],
  ['J-4-16-II', 'Pneumonia sedang', 6800000],
  ['K-1-13-I', 'Prosedur digestif ringan', 3500000],
  ['K-1-13-II', 'Prosedur digestif sedang', 5900000],
  ['N-2-9-I', 'Gagal ginjal ringan', 5100000],
  ['N-2-9-II', 'Gagal ginjal sedang', 7800000],
  ['E-4-10-I', 'Diabetes melitus ringan', 3900000],
  ['O-6-10-I', 'Persalinan normal', 3200000],
  ['S-3-1-I', 'Fraktur femur ringan', 7200000],
  ['A-4-14-I', 'Infeksi bakteri ringan', 3600000],
  ['U-4-1-I', 'COVID-19 ringan', 4800000],
  ['Z-3-1-I', 'Pemeriksaan kesehatan umum', 1200000],
] as const

const CBG_RULES = [
  ['I21.9', '89.52', 'I-4-10-I', 10],
  ['I21.9', null, 'I-4-10-I', 50],
  ['I20.0', '89.52', 'I-4-10-I', 20],
  ['I10', null, 'I-4-10-I', 80],
  ['I50.9', null, 'I-4-10-II', 50],
  ['J18.9', '87.44', 'J-4-16-II', 20],
  ['J18.9', null, 'J-4-16-I', 50],
  ['J44.9', '87.44', 'J-4-16-II', 20],
  ['K35.80', '47.09', 'K-1-13-II', 10],
  ['K80.20', '51.23', 'K-1-13-I', 20],
  ['N18.9', '39.95', 'N-2-9-II', 10],
  ['N39.0', null, 'N-2-9-I', 50],
  ['E11.9', null, 'E-4-10-I', 50],
  ['O80', '73.59', 'O-6-10-I', 10],
  ['S72.0', '79.35', 'S-3-1-I', 10],
  ['A09', null, 'A-4-14-I', 50],
  ['A15.0', null, 'A-4-14-I', 50],
  ['U07.1', '87.41', 'U-4-1-I', 10],
  ['Z00.0', null, 'Z-3-1-I', 50],
] as const

async function seedReferenceData() {
  for (const nama of ROLES) {
    await prisma.role.upsert({
      where: { nama_role: nama },
      update: {},
      create: { nama_role: nama },
    })
  }

  for (const nama of UNITS) {
    await prisma.unit.upsert({
      where: { nama_unit: nama },
      update: {},
      create: { nama_unit: nama },
    })
  }

  for (const [kode, nama, kategori] of ICD10) {
    await prisma.diagnosis.upsert({
      where: { kode_icd10: kode },
      update: { nama_diagnosis: nama, kategori },
      create: { kode_icd10: kode, nama_diagnosis: nama, kategori },
    })
  }

  for (const [kode, nama, tarif] of ICD9) {
    await prisma.tindakan.upsert({
      where: { kode_tindakan: kode },
      update: { nama_tindakan: nama, tarif_standar: tarif },
      create: { kode_tindakan: kode, nama_tindakan: nama, tarif_standar: tarif },
    })
  }

  for (const [kode, deskripsi, tarif] of CBGS) {
    await prisma.tarifCbg.upsert({
      where: { kode_cbgs: kode },
      update: { deskripsi, tarif },
      create: { kode_cbgs: kode, deskripsi, tarif },
    })
  }

  for (const [icd10, tindakan, cbgs, prioritas] of CBG_RULES) {
    const existing = await prisma.cbgRule.findFirst({
      where: { kode_icd10_primer: icd10, kode_tindakan: tindakan, kode_cbgs: cbgs },
    })

    if (existing) {
      await prisma.cbgRule.update({ where: { id: existing.id }, data: { prioritas } })
    } else {
      await prisma.cbgRule.create({
        data: {
          kode_icd10_primer: icd10,
          kode_tindakan: tindakan,
          kode_cbgs: cbgs,
          prioritas,
        },
      })
    }
  }
}

async function seedDemoAccounts() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12)
  const roles = await prisma.role.findMany()
  const units = await prisma.unit.findMany()
  const roleByName = new Map(roles.map((role) => [role.nama_role, role]))
  const unitByName = new Map(units.map((unit) => [unit.nama_unit, unit]))

  for (const demo of DEMO_USERS) {
    const role = roleByName.get(demo.role)
    const unit = unitByName.get(demo.unit)
    if (!role || !unit) {
      throw new Error(`Missing role or unit for demo user ${demo.username}`)
    }

    const existing = await prisma.user.findFirst({ where: { username: demo.username } })

    if (existing) {
      await prisma.user.update({
        where: { id_user: existing.id_user },
        data: {
          nama: demo.nama,
          profesi: demo.profesi,
          spesialisasi: demo.spesialisasi,
          no_str: demo.no_str,
          id_role: role.id_role,
          id_unit: unit.id_unit,
          deleted_at: null,
        },
      })
    } else {
      await prisma.user.create({
        data: {
          username: demo.username,
          nama: demo.nama,
          profesi: demo.profesi,
          spesialisasi: demo.spesialisasi,
          no_str: demo.no_str,
          password_hash: passwordHash,
          id_role: role.id_role,
          id_unit: unit.id_unit,
        },
      })
    }
  }
}

type DiagnosisSeed = readonly [kode: string, jenis: 'primer' | 'sekunder']
type ProcedureSeed = readonly [kode: string, jumlah: number]
type ClaimSeed = {
  kode_cbgs: string
  status_klaim: 'draft' | 'pending' | 'disetujui' | 'ditolak'
  nominal_klaim: number
  alasan_pending_tolak: string | null
}
type RecordSeed = {
  nik: string
  tanggal_kunjungan: string
  tanggal_pulang: string | null
  jenis_perawatan: 'rawat_jalan' | 'rawat_inap'
  keluhan: string
  catatan: string
  diagnoses: DiagnosisSeed[]
  procedures: ProcedureSeed[]
  claim: ClaimSeed | null
}

async function seedDemoClinicalData() {
  const dokter = await prisma.user.findFirst({ where: { username: 'dokter' } })
  const casemix = await prisma.user.findFirst({ where: { username: 'casemix' } })
  if (!dokter || !casemix) return

  const patients = [
    {
      nik: '3201010101780001',
      no_bpjs: '0001234567890',
      nama: 'Ahmad Fauzi',
      tanggal_lahir: '1978-01-01',
      jenis_kelamin: 'L',
      alamat: 'Jl. Merdeka No. 12, Bandung',
      no_hp: '081234567801',
    },
    {
      nik: '3201010101850002',
      no_bpjs: '0001234567891',
      nama: 'Siti Aminah',
      tanggal_lahir: '1985-02-14',
      jenis_kelamin: 'P',
      alamat: 'Jl. Asia Afrika No. 8, Bandung',
      no_hp: '081234567802',
    },
    {
      nik: '3201010101650003',
      no_bpjs: null,
      nama: 'Budi Santoso',
      tanggal_lahir: '1965-03-20',
      jenis_kelamin: 'L',
      alamat: 'Jl. Cimahi Raya No. 45, Cimahi',
      no_hp: '081234567803',
    },
    {
      nik: '3201010101920004',
      no_bpjs: '0001234567892',
      nama: 'Dewi Lestari',
      tanggal_lahir: '1992-04-05',
      jenis_kelamin: 'P',
      alamat: 'Jl. Dago No. 27, Bandung',
      no_hp: '081234567804',
    },
    {
      nik: '3201010101700005',
      no_bpjs: '0001234567893',
      nama: 'Rudi Hartono',
      tanggal_lahir: '1970-05-11',
      jenis_kelamin: 'L',
      alamat: 'Jl. Sumedang No. 3, Sumedang',
      no_hp: '081234567805',
    },
    {
      nik: '3201010101880006',
      no_bpjs: '0001234567894',
      nama: 'Nani Suryani',
      tanggal_lahir: '1988-06-30',
      jenis_kelamin: 'P',
      alamat: 'Jl. Buah Batu No. 19, Bandung',
      no_hp: '081234567806',
    },
  ]

  for (const patient of patients) {
    const existing = await prisma.pasien.findFirst({ where: { nik: patient.nik } })
    if (!existing) {
      await prisma.pasien.create({
        data: {
          ...patient,
          tanggal_lahir: new Date(`${patient.tanggal_lahir}T00:00:00.000Z`),
        },
      })
    }
  }

  const records: RecordSeed[] = [
    {
      nik: '3201010101780001',
      tanggal_kunjungan: '2026-11-18T08:30:00.000Z',
      tanggal_pulang: '2026-11-23T10:00:00.000Z',
      jenis_perawatan: 'rawat_inap',
      keluhan: 'Nyeri dada kiri menjalar ke lengan, sesak napas',
      catatan: 'Observasi ICCU, troponin meningkat',
      diagnoses: [
        ['I21.9', 'primer'],
        ['I10', 'sekunder'],
      ],
      procedures: [['89.52', 1]],
      claim: {
        kode_cbgs: 'I-4-10-I',
        status_klaim: 'disetujui',
        nominal_klaim: 8500000,
        alasan_pending_tolak: null,
      },
    },
    {
      nik: '3201010101850002',
      tanggal_kunjungan: '2026-11-20T09:15:00.000Z',
      tanggal_pulang: '2026-11-25T11:30:00.000Z',
      jenis_perawatan: 'rawat_inap',
      keluhan: 'Demam tinggi, batuk berdahak, sesak napas',
      catatan: 'Terapi antibiotik intravena',
      diagnoses: [
        ['J18.9', 'primer'],
        ['E11.9', 'sekunder'],
      ],
      procedures: [['87.44', 1]],
      claim: {
        kode_cbgs: 'J-4-16-II',
        status_klaim: 'pending',
        nominal_klaim: 6800000,
        alasan_pending_tolak: 'Hasil laboratorium darah belum dilampirkan',
      },
    },
    {
      nik: '3201010101650003',
      tanggal_kunjungan: '2026-11-22T07:45:00.000Z',
      tanggal_pulang: null,
      jenis_perawatan: 'rawat_jalan',
      keluhan: 'Kontrol tekanan darah, pusing ringan',
      catatan: 'Tekanan darah 160/95 mmHg',
      diagnoses: [['I10', 'primer']],
      procedures: [],
      claim: null,
    },
    {
      nik: '3201010101920004',
      tanggal_kunjungan: '2026-11-24T14:00:00.000Z',
      tanggal_pulang: '2026-11-28T09:00:00.000Z',
      jenis_perawatan: 'rawat_inap',
      keluhan: 'Nyeri perut kanan bawah sejak dua hari',
      catatan: 'Apendektomi laparoskopik',
      diagnoses: [['K35.80', 'primer']],
      procedures: [['47.09', 1]],
      claim: {
        kode_cbgs: 'K-1-13-II',
        status_klaim: 'ditolak',
        nominal_klaim: 5900000,
        alasan_pending_tolak: 'Diagnosis sekunder tidak konsisten dengan hasil patologi anatomi',
      },
    },
    {
      nik: '3201010101700005',
      tanggal_kunjungan: '2026-11-26T10:20:00.000Z',
      tanggal_pulang: '2026-12-01T12:00:00.000Z',
      jenis_perawatan: 'rawat_inap',
      keluhan: 'Lemas, bengkak kedua kaki, produksi urine menurun',
      catatan: 'Hemodialisis dua kali selama rawat inap',
      diagnoses: [
        ['N18.9', 'primer'],
        ['I10', 'sekunder'],
      ],
      procedures: [['39.95', 2]],
      claim: {
        kode_cbgs: 'N-2-9-II',
        status_klaim: 'pending',
        nominal_klaim: 7800000,
        alasan_pending_tolak: 'Resume medis belum ditandatangani DPJP',
      },
    },
    {
      nik: '3201010101880006',
      tanggal_kunjungan: '2026-11-28T08:00:00.000Z',
      tanggal_pulang: null,
      jenis_perawatan: 'rawat_jalan',
      keluhan: 'Kontrol gula darah, kesemutan pada kaki',
      catatan: 'Gula darah sewaktu 210 mg/dL',
      diagnoses: [['E11.9', 'primer']],
      procedures: [],
      claim: null,
    },
  ]

  for (const record of records) {
    const patient = await prisma.pasien.findFirst({ where: { nik: record.nik } })
    if (!patient) continue

    const tanggalKunjungan = new Date(record.tanggal_kunjungan)
    let rekam = await prisma.rekamMedis.findFirst({
      where: { id_pasien: patient.id_pasien, tanggal_kunjungan: tanggalKunjungan },
    })

    if (!rekam) {
      rekam = await prisma.rekamMedis.create({
        data: {
          id_pasien: patient.id_pasien,
          id_dokter: dokter.id_user,
          tanggal_kunjungan: tanggalKunjungan,
          tanggal_pulang: record.tanggal_pulang ? new Date(record.tanggal_pulang) : null,
          jenis_perawatan: record.jenis_perawatan,
          keluhan: record.keluhan,
          catatan: record.catatan,
        },
      })
    }

    for (const [kode, jenis] of record.diagnoses) {
      await prisma.rekamDiagnosis.upsert({
        where: { id_rekam_kode_icd10: { id_rekam: rekam.id_rekam, kode_icd10: kode } },
        update: { jenis },
        create: { id_rekam: rekam.id_rekam, kode_icd10: kode, jenis },
      })
    }

    for (const [kode, jumlah] of record.procedures) {
      await prisma.detailTindakan.upsert({
        where: { id_rekam_kode_tindakan: { id_rekam: rekam.id_rekam, kode_tindakan: kode } },
        update: { jumlah },
        create: { id_rekam: rekam.id_rekam, kode_tindakan: kode, jumlah },
      })
    }

    if (record.claim) {
      const existingClaim = await prisma.klaim.findFirst({ where: { id_rekam: rekam.id_rekam } })
      if (!existingClaim) {
        await prisma.klaim.create({
          data: {
            id_rekam: rekam.id_rekam,
            kode_cbgs: record.claim.kode_cbgs,
            id_petugas_casemix: casemix.id_user,
            status_klaim: record.claim.status_klaim,
            nominal_klaim: record.claim.nominal_klaim,
            alasan_pending_tolak: record.claim.alasan_pending_tolak,
          },
        })
      }
    }
  }
}

async function main() {
  const seedDemo =
    process.env.SEED_DEMO_ACCOUNTS === 'true' || process.env.NODE_ENV !== 'production'

  await seedReferenceData()

  if (seedDemo) {
    await seedDemoAccounts()
    await seedDemoClinicalData()
    console.warn('[seed] Demo accounts and clinical samples were seeded. Do not use in production.')
  } else {
    console.warn('[seed] Demo accounts skipped. Set SEED_DEMO_ACCOUNTS=true to create them.')
  }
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
