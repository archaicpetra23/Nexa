-- Nexa initial schema
-- PostgreSQL 16, derived from PRD section 7 plus the approved additive changes:
--   * cbg_rules mapping table for INA-CBG grouping
--   * partial unique indexes so soft-deleted rows do not block new records
--   * one primary diagnosis per visit enforced at database level

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE "roles" (
    "id_role" SERIAL PRIMARY KEY,
    "nama_role" VARCHAR(50) NOT NULL,
    CONSTRAINT "roles_nama_role_key" UNIQUE ("nama_role")
);

CREATE TABLE "units" (
    "id_unit" SERIAL PRIMARY KEY,
    "nama_unit" VARCHAR(50) NOT NULL,
    CONSTRAINT "units_nama_unit_key" UNIQUE ("nama_unit")
);

CREATE TABLE "users" (
    "id_user" SERIAL PRIMARY KEY,
    "nama" VARCHAR(100) NOT NULL,
    "profesi" VARCHAR(50) NOT NULL,
    "spesialisasi" VARCHAR(50),
    "no_str" VARCHAR(30),
    "username" VARCHAR(50) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "id_role" INTEGER NOT NULL,
    "id_unit" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
    "deleted_at" TIMESTAMPTZ(6),
    CONSTRAINT "users_id_role_fkey" FOREIGN KEY ("id_role") REFERENCES "roles"("id_role") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "users_id_unit_fkey" FOREIGN KEY ("id_unit") REFERENCES "units"("id_unit") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "pasien" (
    "id_pasien" SERIAL PRIMARY KEY,
    "nik" CHAR(16) NOT NULL,
    "no_bpjs" VARCHAR(13),
    "nama" VARCHAR(100) NOT NULL,
    "tanggal_lahir" DATE NOT NULL,
    "jenis_kelamin" CHAR(1) NOT NULL,
    "alamat" TEXT NOT NULL,
    "no_hp" VARCHAR(15),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
    "deleted_at" TIMESTAMPTZ(6),
    CONSTRAINT "pasien_jenis_kelamin_check" CHECK ("jenis_kelamin" IN ('L', 'P'))
);

CREATE TABLE "rekam_medis" (
    "id_rekam" SERIAL PRIMARY KEY,
    "id_pasien" INTEGER NOT NULL,
    "id_dokter" INTEGER NOT NULL,
    "tanggal_kunjungan" TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
    "tanggal_pulang" TIMESTAMPTZ(6),
    "jenis_perawatan" VARCHAR(20) NOT NULL,
    "keluhan" TEXT NOT NULL,
    "catatan" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
    "deleted_at" TIMESTAMPTZ(6),
    CONSTRAINT "rekam_medis_id_pasien_fkey" FOREIGN KEY ("id_pasien") REFERENCES "pasien"("id_pasien") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "rekam_medis_id_dokter_fkey" FOREIGN KEY ("id_dokter") REFERENCES "users"("id_user") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "rekam_medis_jenis_perawatan_check" CHECK ("jenis_perawatan" IN ('rawat_jalan', 'rawat_inap')),
    CONSTRAINT "chk_tanggal_pulang" CHECK ("tanggal_pulang" IS NULL OR "tanggal_pulang" >= "tanggal_kunjungan")
);

CREATE TABLE "diagnosis" (
    "kode_icd10" VARCHAR(10) PRIMARY KEY,
    "nama_diagnosis" VARCHAR(255) NOT NULL,
    "kategori" VARCHAR(100)
);

CREATE TABLE "rekam_diagnosis" (
    "id" SERIAL PRIMARY KEY,
    "id_rekam" INTEGER NOT NULL,
    "kode_icd10" VARCHAR(10) NOT NULL,
    "jenis" VARCHAR(10) NOT NULL,
    CONSTRAINT "rekam_diagnosis_id_rekam_fkey" FOREIGN KEY ("id_rekam") REFERENCES "rekam_medis"("id_rekam") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "rekam_diagnosis_kode_icd10_fkey" FOREIGN KEY ("kode_icd10") REFERENCES "diagnosis"("kode_icd10") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "rekam_diagnosis_jenis_check" CHECK ("jenis" IN ('primer', 'sekunder')),
    CONSTRAINT "uq_rekam_icd10" UNIQUE ("id_rekam", "kode_icd10")
);

CREATE TABLE "tindakan" (
    "kode_tindakan" VARCHAR(10) PRIMARY KEY,
    "nama_tindakan" VARCHAR(255) NOT NULL,
    "tarif_standar" NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    CONSTRAINT "tindakan_tarif_standar_check" CHECK ("tarif_standar" >= 0)
);

CREATE TABLE "detail_tindakan" (
    "id_detail" SERIAL PRIMARY KEY,
    "id_rekam" INTEGER NOT NULL,
    "kode_tindakan" VARCHAR(10) NOT NULL,
    "jumlah" INTEGER NOT NULL DEFAULT 1,
    CONSTRAINT "detail_tindakan_id_rekam_fkey" FOREIGN KEY ("id_rekam") REFERENCES "rekam_medis"("id_rekam") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "detail_tindakan_kode_tindakan_fkey" FOREIGN KEY ("kode_tindakan") REFERENCES "tindakan"("kode_tindakan") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "detail_tindakan_jumlah_check" CHECK ("jumlah" > 0),
    CONSTRAINT "uq_rekam_tindakan" UNIQUE ("id_rekam", "kode_tindakan")
);

CREATE TABLE "tarif_cbgs" (
    "kode_cbgs" VARCHAR(15) PRIMARY KEY,
    "deskripsi" VARCHAR(255) NOT NULL,
    "tarif" NUMERIC(14, 2) NOT NULL,
    CONSTRAINT "tarif_cbgs_tarif_check" CHECK ("tarif" >= 0)
);

CREATE TABLE "klaim" (
    "id_klaim" SERIAL PRIMARY KEY,
    "id_rekam" INTEGER NOT NULL,
    "kode_cbgs" VARCHAR(15) NOT NULL,
    "id_petugas_casemix" INTEGER NOT NULL,
    "status_klaim" VARCHAR(20) NOT NULL,
    "tanggal_klaim" DATE NOT NULL DEFAULT CURRENT_DATE,
    "nominal_klaim" NUMERIC(14, 2) NOT NULL,
    "alasan_pending_tolak" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
    "deleted_at" TIMESTAMPTZ(6),
    CONSTRAINT "klaim_id_rekam_key" UNIQUE ("id_rekam"),
    CONSTRAINT "klaim_id_rekam_fkey" FOREIGN KEY ("id_rekam") REFERENCES "rekam_medis"("id_rekam") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "klaim_kode_cbgs_fkey" FOREIGN KEY ("kode_cbgs") REFERENCES "tarif_cbgs"("kode_cbgs") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "klaim_id_petugas_casemix_fkey" FOREIGN KEY ("id_petugas_casemix") REFERENCES "users"("id_user") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "klaim_status_klaim_check" CHECK ("status_klaim" IN ('draft', 'pending', 'disetujui', 'ditolak')),
    CONSTRAINT "klaim_nominal_klaim_check" CHECK ("nominal_klaim" >= 0),
    CONSTRAINT "chk_alasan_pending_tolak" CHECK (
        ("status_klaim" IN ('pending', 'ditolak') AND "alasan_pending_tolak" IS NOT NULL AND LENGTH(TRIM("alasan_pending_tolak")) > 0)
        OR ("status_klaim" IN ('draft', 'disetujui'))
    )
);

CREATE TABLE "log_aktivitas" (
    "id_log" SERIAL PRIMARY KEY,
    "id_user" INTEGER,
    "tabel_terdampak" VARCHAR(50) NOT NULL,
    "aktivitas" VARCHAR(20) NOT NULL,
    "data_id" INTEGER,
    "waktu" TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
    CONSTRAINT "log_aktivitas_id_user_fkey" FOREIGN KEY ("id_user") REFERENCES "users"("id_user") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "log_aktivitas_aktivitas_check" CHECK ("aktivitas" IN ('INSERT', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT'))
);

CREATE TABLE "cbg_rules" (
    "id" SERIAL PRIMARY KEY,
    "kode_icd10_primer" VARCHAR(10) NOT NULL,
    "kode_tindakan" VARCHAR(10),
    "kode_cbgs" VARCHAR(15) NOT NULL,
    "prioritas" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
    CONSTRAINT "cbg_rules_kode_icd10_primer_fkey" FOREIGN KEY ("kode_icd10_primer") REFERENCES "diagnosis"("kode_icd10") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "cbg_rules_kode_tindakan_fkey" FOREIGN KEY ("kode_tindakan") REFERENCES "tindakan"("kode_tindakan") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "cbg_rules_kode_cbgs_fkey" FOREIGN KEY ("kode_cbgs") REFERENCES "tarif_cbgs"("kode_cbgs") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "uq_cbg_rules_combo" UNIQUE ("kode_icd10_primer", "kode_tindakan", "kode_cbgs")
);

CREATE INDEX "idx_pasien_nik" ON "pasien"("nik");
CREATE INDEX "idx_pasien_no_bpjs" ON "pasien"("no_bpjs");
CREATE INDEX "idx_rekam_medis_pasien" ON "rekam_medis"("id_pasien");
CREATE INDEX "idx_rekam_medis_dokter" ON "rekam_medis"("id_dokter");
CREATE INDEX "idx_klaim_status" ON "klaim"("status_klaim");
CREATE INDEX "idx_log_waktu" ON "log_aktivitas"("waktu");
CREATE INDEX "idx_cbg_rules_primer" ON "cbg_rules"("kode_icd10_primer", "prioritas");

CREATE INDEX "idx_trgm_diagnosis_nama" ON "diagnosis" USING gin ("nama_diagnosis" gin_trgm_ops);
CREATE INDEX "idx_trgm_tindakan_nama" ON "tindakan" USING gin ("nama_tindakan" gin_trgm_ops);

-- Soft delete aware uniqueness
CREATE UNIQUE INDEX "uq_pasien_nik_active" ON "pasien"("nik") WHERE "deleted_at" IS NULL;
CREATE UNIQUE INDEX "uq_pasien_no_bpjs_active" ON "pasien"("no_bpjs") WHERE "deleted_at" IS NULL AND "no_bpjs" IS NOT NULL;
CREATE UNIQUE INDEX "uq_users_username_active" ON "users"("username") WHERE "deleted_at" IS NULL;
CREATE UNIQUE INDEX "uq_users_no_str_active" ON "users"("no_str") WHERE "deleted_at" IS NULL AND "no_str" IS NOT NULL;

-- Exactly one primary diagnosis per visit
CREATE UNIQUE INDEX "uq_rekam_diagnosis_primer" ON "rekam_diagnosis"("id_rekam") WHERE "jenis" = 'primer';
