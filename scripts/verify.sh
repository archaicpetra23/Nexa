#!/usr/bin/env bash
# Nexa end-to-end verification. Mutasi database terbatas pada audit login dan
# round-trip status klaim yang dikembalikan ke status awal.
#
# Usage:
#   ./scripts/verify.sh                 # full run (build + DB + HTTP + security)
#   VERIFY_SKIP_BUILD=1 ./scripts/verify.sh
#   VERIFY_BASE_URL=http://127.0.0.1:3000 ./scripts/verify.sh
#
# Exit code 0 means every stage passed.

set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

TMP="$(mktemp -d "${TMPDIR:-/tmp}/nexa-verify.XXXXXX")"
PORT="${VERIFY_PORT:-3107}"
BASE="${VERIFY_BASE_URL:-http://127.0.0.1:${PORT}}"
SERVER_PID=""
PASS=0
FAIL=0

cleanup() {
  if [ -n "$SERVER_PID" ]; then
    kill "$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
  fi
  rm -rf "$TMP"
}
trap cleanup EXIT

stage() { printf '\n== %s ==\n' "$1"; }
pass() { PASS=$((PASS + 1)); printf '[PASS] %s\n' "$1"; }
fail() {
  FAIL=$((FAIL + 1))
  printf '[FAIL] %s\n' "$1"
  if [ -s "$TMP/last.log" ]; then
    sed -n '1,12p' "$TMP/last.log" | sed 's/^/       /'
  fi
}

run() {
  local label="$1"
  shift
  if "$@" >"$TMP/last.log" 2>&1; then
    pass "$label"
  else
    fail "$label"
  fi
}

http_code() {
  local url="$1"
  local cookie="${2:-}"
  if [ -n "$cookie" ]; then
    curl -s -o /dev/null -w '%{http_code}' -b "$cookie" "$url"
  else
    curl -s -o /dev/null -w '%{http_code}' "$url"
  fi
}

expect_status() {
  local label="$1" expected="$2" url="$3" cookie="${4:-}"
  local code
  code="$(http_code "$url" "$cookie")"
  if [ "$code" = "$expected" ]; then
    pass "$label"
  else
    printf 'HTTP %s\n' "$code" >"$TMP/last.log"
    fail "$label (diharapkan $expected)"
  fi
}

expect_json() {
  local label="$1" filter="$2" url="$3" cookie="${4:-}"
  local body
  body="$(curl -s -b "$cookie" "$url")"
  if command -v jq >/dev/null 2>&1; then
    if printf '%s' "$body" | jq -e "$filter" >/dev/null 2>&1; then
      pass "$label"
    else
      printf '%s\n' "$body" >"$TMP/last.log"
      fail "$label"
    fi
  elif printf '%s' "$body" | grep -q "\"success\":true"; then
    pass "$label"
  else
    printf '%s\n' "$body" >"$TMP/last.log"
    fail "$label"
  fi
}

login() {
  local username="$1" jar="$TMP/$1.jar"
  local code
  code="$(curl -s -c "$jar" -o /dev/null -w '%{http_code}' \
    -X POST "$BASE/api/v1/auth/login" \
    -H 'Content-Type: application/json' \
    -d "{\"username\":\"$username\",\"password\":\"password123\"}")"
  if [ "$code" = "200" ]; then
    pass "login $username"
  else
    printf 'HTTP %s\n' "$code" >"$TMP/last.log"
    fail "login $username"
  fi
}

db_url() {
  local url
  url="$(grep '^DATABASE_URL=' .env 2>/dev/null | cut -d= -f2- | tr -d '"' | sed 's/?schema=public//')"
  printf '%s' "${url:-${DATABASE_URL:-}}"
}

###############################################################################
stage "A. Kualitas statis (schema, tipe, lint, test, build)"
###############################################################################
run "prisma validate" npx prisma validate
run "typecheck (tsc --noEmit)" npm run typecheck
run "lint (next lint)" npm run lint
run "unit test (vitest run)" npx vitest run
if [ "${VERIFY_SKIP_BUILD:-0}" = "1" ]; then
  printf '[SKIP] production build (VERIFY_SKIP_BUILD=1)\n'
else
  run "production build (next build)" npm run build
fi

###############################################################################
stage "B. Database, migrasi, dan data referensi"
###############################################################################
run "prisma migrate status" npx prisma migrate status
DB="$(db_url)"
if [ -z "$DB" ]; then
  fail "DATABASE_URL tidak ditemukan pada .env"
elif ! command -v psql >/dev/null 2>&1; then
  printf '[SKIP] psql tidak tersedia, pemeriksaan SQL dilewati\n'
else
  counts="$(psql "$DB" -Atc "select (select count(*) from roles)||','||(select count(*) from units)||','||(select count(*) from diagnosis)||','||(select count(*) from tindakan)||','||(select count(*) from tarif_cbgs)||','||(select count(*) from cbg_rules)" 2>"$TMP/last.log")"
  if [ "$counts" = "7,7,30,18,15,19" ]; then
    pass "data referensi lengkap (7 role, 7 unit, 30 ICD-10, 18 ICD-9, 15 CBG, 19 aturan)"
  else
    printf 'counts=%s\n' "$counts" >"$TMP/last.log"
    fail "data referensi tidak sesuai"
  fi

  idx="$(psql "$DB" -Atc "select count(*) from pg_indexes where schemaname='public'" 2>"$TMP/last.log")"
  if [ "${idx:-0}" -ge 26 ]; then
    pass "indeks database tersedia (${idx} indeks)"
  else
    printf 'indexes=%s\n' "$idx" >"$TMP/last.log"
    fail "jumlah indeks terlalu sedikit"
  fi

  constraints="$(psql "$DB" -Atc "select count(*) from pg_indexes where schemaname='public' and indexname in ('uq_pasien_nik_active','uq_pasien_no_bpjs_active','uq_users_username_active','uq_rekam_diagnosis_primer','uq_rekam_icd10','uq_rekam_tindakan')" 2>"$TMP/last.log")"
  if [ "${constraints:-0}" = "6" ]; then
    pass "partial unique index (NIK, BPJS, username, diagnosis primer) aktif"
  else
    printf 'constraints=%s\n' "$constraints" >"$TMP/last.log"
    fail "partial unique index tidak lengkap"
  fi
fi

###############################################################################
stage "C. Smoke test HTTP, RBAC, dan keamanan sesi"
###############################################################################
if [ -z "${VERIFY_BASE_URL:-}" ]; then
  PORT="$PORT" npm start >"$TMP/server.log" 2>&1 &
  SERVER_PID=$!
  ready=0
  for _ in $(seq 1 60); do
    if curl -sf "$BASE/api/health" >/dev/null 2>&1; then
      ready=1
      break
    fi
    sleep 1
  done
  if [ "$ready" = "1" ]; then
    pass "server production siap pada $BASE"
  else
    cp "$TMP/server.log" "$TMP/last.log" 2>/dev/null || true
    fail "server production gagal start"
  fi
fi

if curl -sf "$BASE/api/health" >/dev/null 2>&1; then
  expect_json "health endpoint" '.success == true' "$BASE/api/health"

  expect_status "halaman terproteksi tanpa sesi dialihkan" 307 "$BASE/dashboard"
  expect_status "API tanpa sesi ditolak" 401 "$BASE/api/v1/pasien"

  for account in admin petugas dokter perawat casemix keuangan manajemen; do
    login "$account"
  done

  admin="$TMP/admin.jar"
  petugas="$TMP/petugas.jar"
  dokter="$TMP/dokter.jar"
  perawat="$TMP/perawat.jar"
  casemix="$TMP/casemix.jar"
  keuangan="$TMP/keuangan.jar"
  manajemen="$TMP/manajemen.jar"

  for page in dashboard pasien rekam-medis klaim keuangan laporan master admin; do
    expect_status "admin GET /$page" 200 "$BASE/$page" "$admin"
  done

  expect_status "petugas GET /pasien" 200 "$BASE/pasien" "$petugas"
  expect_status "petugas GET /klaim ditolak" 307 "$BASE/klaim" "$petugas"
  expect_status "petugas GET /admin ditolak" 307 "$BASE/admin" "$petugas"
  expect_status "dokter GET /keuangan ditolak" 307 "$BASE/keuangan" "$dokter"
  expect_status "perawat GET /rekam-medis" 200 "$BASE/rekam-medis" "$perawat"
  expect_status "perawat GET /admin ditolak" 307 "$BASE/admin" "$perawat"
  expect_status "casemix GET /klaim" 200 "$BASE/klaim" "$casemix"
  expect_status "keuangan GET /keuangan" 200 "$BASE/keuangan" "$keuangan"
  expect_status "keuangan GET /master ditolak" 307 "$BASE/master" "$keuangan"
  expect_status "manajemen GET /laporan" 200 "$BASE/laporan" "$manajemen"
  expect_status "manajemen GET /admin ditolak" 307 "$BASE/admin" "$manajemen"

  if curl -s -b "$admin" "$BASE/klaim" | grep -q 'Edit status klaim'; then
    pass "admin melihat tombol pensil edit status klaim"
  else
    fail "tombol pensil edit status klaim tidak muncul untuk admin"
  fi
  if curl -s -b "$keuangan" "$BASE/klaim" | grep -q 'Edit status klaim'; then
    fail "keuangan seharusnya tidak melihat tombol edit status klaim"
  else
    pass "keuangan tidak melihat tombol edit status klaim"
  fi

  expect_json "daftar pasien untuk petugas" '.success == true and (.data.items | length) >= 1' "$BASE/api/v1/pasien" "$petugas"
  expect_status "petugas membaca klaim ditolak" 403 "$BASE/api/v1/klaim" "$petugas"
  expect_status "dokter membuka admin API ditolak" 403 "$BASE/api/v1/admin/users" "$dokter"
  expect_json "analitik ringkasan admin" '.success == true and (.data.total_klaim | type) == "number"' "$BASE/api/v1/analytics/summary" "$admin"
  expect_json "pencarian ICD-10" '.success == true and (.data | length) >= 1' "$BASE/api/v1/master/icd10?q=pneu" "$dokter"

  # keuangan tidak boleh mengubah status klaim
  status_code="$(curl -s -o /dev/null -w '%{http_code}' -b "$keuangan" \
    -X PATCH "$BASE/api/v1/klaim/1/status" \
    -H 'Content-Type: application/json' \
    -d '{"status_klaim":"disetujui"}')"
  if [ "$status_code" = "403" ]; then
    pass "keuangan tidak dapat mengubah status klaim"
  else
    printf 'HTTP %s\n' "$status_code" >"$TMP/last.log"
    fail "keuangan seharusnya mendapat 403 saat mengubah status klaim"
  fi

  # admin harus dapat mengubah status klaim; gunakan klaim non-terminal lalu
  # kembalikan ke status awal agar verifikasi tetap idempoten.
  admin_claim_id="$(curl -s -b "$admin" "$BASE/api/v1/klaim?status=pending&limit=1" \
    | sed -n 's/.*"id_klaim"[[:space:]]*:[[:space:]]*\([0-9][0-9]*\).*/\1/p' | head -1)"
  admin_claim_source="pending"
  if [ -z "$admin_claim_id" ]; then
    admin_claim_id="$(curl -s -b "$admin" "$BASE/api/v1/klaim?status=draft&limit=1" \
      | sed -n 's/.*"id_klaim"[[:space:]]*:[[:space:]]*\([0-9][0-9]*\).*/\1/p' | head -1)"
    admin_claim_source="draft"
  fi

  if [ -n "$admin_claim_id" ]; then
    if [ "$admin_claim_source" = "pending" ]; then
      admin_target="draft"
      admin_restore="pending"
      admin_payload='{"status_klaim":"draft"}'
      admin_restore_payload='{"status_klaim":"pending","alasan_pending_tolak":"Dipulihkan oleh verifikasi otomatis"}'
    else
      admin_target="pending"
      admin_restore="draft"
      admin_payload='{"status_klaim":"pending","alasan_pending_tolak":"Diuji oleh verifikasi otomatis"}'
      admin_restore_payload='{"status_klaim":"draft"}'
    fi

    change_body="$(curl -s -b "$admin" \
      -X PATCH "$BASE/api/v1/klaim/$admin_claim_id/status" \
      -H 'Content-Type: application/json' \
      -d "$admin_payload")"
    if printf '%s' "$change_body" | grep -q "\"status_klaim\":\"$admin_target\""; then
      pass "admin dapat mengubah status klaim"
    else
      printf '%s\n' "$change_body" >"$TMP/last.log"
      fail "admin seharusnya dapat mengubah status klaim"
    fi

    restore_body="$(curl -s -b "$admin" \
      -X PATCH "$BASE/api/v1/klaim/$admin_claim_id/status" \
      -H 'Content-Type: application/json' \
      -d "$admin_restore_payload")"
    if printf '%s' "$restore_body" | grep -q "\"status_klaim\":\"$admin_restore\""; then
      pass "status klaim dipulihkan setelah uji admin"
    else
      printf '%s\n' "$restore_body" >"$TMP/last.log"
      fail "status klaim gagal dipulihkan setelah uji admin"
    fi
  else
    fail "tidak ada klaim pending/draft untuk menguji akses admin"
  fi

  # header keamanan dan atribut cookie
  headers="$(curl -sI "$BASE/login")"
  for header in content-security-policy x-frame-options x-content-type-options referrer-policy; do
    if printf '%s' "$headers" | grep -qi "^$header:"; then
      pass "security header $header"
    else
      fail "security header $header tidak ditemukan"
    fi
  done

  curl -s -D "$TMP/cookie-headers.txt" -o /dev/null \
    -X POST "$BASE/api/v1/auth/login" \
    -H 'Content-Type: application/json' \
    -d '{"username":"admin","password":"password123"}' >/dev/null
  set_cookie="$(grep -i '^set-cookie:' "$TMP/cookie-headers.txt" | head -1)"
  if printf '%s' "$set_cookie" | grep -qi 'HttpOnly'; then
    pass "cookie sesi HttpOnly"
  else
    fail "cookie sesi bukan HttpOnly"
  fi
  if printf '%s' "$set_cookie" | grep -qi 'SameSite=Lax'; then
    pass "cookie sesi SameSite=Lax"
  else
    fail "cookie sesi tanpa SameSite=Lax"
  fi
  if printf '%s' "$set_cookie" | grep -qi 'Max-Age=28800'; then
    pass "cookie sesi berlaku 8 jam"
  else
    fail "masa berlaku cookie sesi bukan 8 jam"
  fi
else
  fail "server tidak dapat dihubungi pada $BASE"
fi

###############################################################################
stage "D. Audit keamanan statis"
###############################################################################
if grep -rq '\$queryRawUnsafe' src 2>/dev/null; then
  fail "ditemukan prisma.\$queryRawUnsafe"
else
  pass "tidak ada \$queryRawUnsafe"
fi

if grep -rq 'localStorage\|sessionStorage' src 2>/dev/null; then
  fail "ditemukan penyimpanan token di localStorage/sessionStorage"
else
  pass "tidak ada token di localStorage/sessionStorage"
fi

if grep -rq 'console\.log' src --exclude-dir=__tests__ 2>/dev/null; then
  fail "ditemukan console.log pada kode aplikasi"
else
  pass "tidak ada console.log pada kode aplikasi"
fi

if grep -rqP '[\x{1F300}-\x{1FAFF}\x{2600}-\x{27BF}]' src README.md 2>/dev/null; then
  fail "ditemukan emoji pada src atau README"
else
  pass "tidak ada emoji pada src atau README"
fi

if git ls-files --error-unmatch .env >/dev/null 2>&1; then
  fail ".env ikut ter-track oleh git"
else
  pass ".env tidak ter-track oleh git"
fi

if grep -q 'httpOnly: true' src/lib/constants.ts 2>/dev/null; then
  pass "cookie sesi ditetapkan httpOnly"
else
  fail "cookie sesi tidak ditetapkan httpOnly"
fi

if grep -q "PASSWORD_HASH_ROUNDS = 12" src/lib/constants.ts 2>/dev/null; then
  pass "bcrypt cost minimal 12"
else
  fail "bcrypt cost bukan 12"
fi

if [ -f src/middleware.ts ] && grep -q 'consumeRateLimit' src/middleware.ts; then
  pass "middleware RBAC + rate limiter aktif"
else
  fail "middleware RBAC/rate limiter tidak ditemukan"
fi

###############################################################################
stage "E. Dokumentasi dan artefak"
###############################################################################
if [ -f docs/DevLog.md ] && grep -q 'Penggantian Stack' docs/DevLog.md; then
  pass "DevLog memuat catatan penggantian stack"
else
  fail "catatan penggantian stack belum ada di DevLog"
fi

if grep -q 'Next.js 14' README.md 2>/dev/null; then
  pass "README mendokumentasikan stack Next.js 14"
else
  fail "README belum mendokumentasikan stack baru"
fi

if [ -x scripts/verify.sh ]; then
  pass "scripts/verify.sh executable"
else
  fail "scripts/verify.sh tidak executable"
fi

if command -v docker >/dev/null 2>&1; then
  if docker compose config -q >"$TMP/last.log" 2>&1; then
    pass "docker compose config valid"
  else
    fail "docker compose config tidak valid"
  fi
else
  printf '[SKIP] docker tidak tersedia\n'
fi

if grep -rq "from '@/legacy\|from \"@/legacy\|require('legacy" src 2>/dev/null; then
  fail "kode baru masih mengimpor legacy/"
else
  pass "tidak ada impor dari legacy/"
fi

###############################################################################
printf '\n== Ringkasan ==\n'
printf 'Lulus: %d\nGagal: %d\n' "$PASS" "$FAIL"
if [ "$FAIL" -gt 0 ]; then
  printf 'Verifikasi GAGAL.\n'
  exit 1
fi
printf 'Verifikasi LULUS.\n'
exit 0
