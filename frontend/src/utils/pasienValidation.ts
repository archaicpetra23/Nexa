export interface ValidationResult {
  valid: boolean
  errors: Record<string, string>
}

export function validatePasienForm(form: {
  nik?: string
  nama?: string
  tanggal_lahir?: string | Date | null
  jenis_kelamin?: string
  alamat?: string
  no_bpjs?: string
  no_hp?: string
}): ValidationResult {
  const errors: Record<string, string> = {}

  if (!form.nik?.trim()) {
    errors.nik = 'NIK wajib diisi'
  } else if (form.nik.length !== 16) {
    errors.nik = 'NIK harus 16 digit'
  }

  if (!form.nama?.trim()) {
    errors.nama = 'Nama wajib diisi'
  }

  if (!form.tanggal_lahir) {
    errors.tanggal_lahir = 'Tanggal Lahir wajib diisi'
  }

  if (!form.jenis_kelamin || !['L', 'P'].includes(form.jenis_kelamin)) {
    errors.jenis_kelamin = 'Jenis Kelamin wajib dipilih (L/P)'
  }

  if (!form.alamat?.trim()) {
    errors.alamat = 'Alamat wajib diisi'
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  }
}