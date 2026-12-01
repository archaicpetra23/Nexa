'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { AlertCircle, Eye, EyeOff, Loader2, Lock, LogIn } from 'lucide-react'
import { NexaLogo } from '@/components/brand/NexaLogo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ApiClientError, apiFetch } from '@/lib/apiClient'
import type { UserResponseDTO } from '@/types/auth'

export function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const nextPath = searchParams.get('next')
  const destination =
    nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : '/dashboard'

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return

    setError(null)
    setLoading(true)

    try {
      await apiFetch<UserResponseDTO>('/api/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username: username.trim(), password }),
      })
      router.replace(destination)
      router.refresh()
    } catch (requestError) {
      if (requestError instanceof ApiClientError) {
        setError(requestError.message)
      } else {
        setError('Tidak dapat terhubung ke server. Periksa koneksi Anda.')
      }
      setLoading(false)
    }
  }

  return (
    <section
      className="w-full max-w-[420px] rounded-md border border-[#E5E2DB] bg-white p-7 shadow-card"
      aria-labelledby="login-title"
    >
      <NexaLogo />

      <div className="mb-5 mt-7">
        <span className="text-[13px] font-medium text-primary">Sistem Informasi Casemix</span>
        <h1 id="login-title" className="mt-1.5 text-2xl font-semibold text-[#1F2937]">
          Masuk ke akun Anda
        </h1>
        <p className="mt-1 text-[13px] text-[#6B7280]">
          Gunakan akun staf rumah sakit yang telah terdaftar.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          aria-live="polite"
          className="mb-4 flex items-start gap-2 rounded-md border border-[#B54245]/30 bg-[#B54245]/5 px-3 py-2.5 text-[13px] text-[#8F3235]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      <form onSubmit={onSubmit} className="flex flex-col">
        <Label htmlFor="username" className="mb-1.5 mt-1">
          Username <span className="text-[#B54245]">*</span>
        </Label>
        <Input
          id="username"
          name="username"
          autoComplete="username"
          placeholder="Masukkan username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          disabled={loading}
          required
          aria-invalid={Boolean(error)}
        />

        <Label htmlFor="password" className="mb-1.5 mt-3.5">
          Password <span className="text-[#B54245]">*</span>
        </Label>
        <div className="relative">
          <Input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Masukkan password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={loading}
            required
            className="pr-10"
            aria-invalid={Boolean(error)}
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            className="absolute right-1 top-1 grid h-8 w-8 place-items-center rounded-sm text-[#6B7280] hover:bg-[#F7F6F3] hover:text-[#1F2937]"
            aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
            tabIndex={0}
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <Button type="submit" className="mt-6 w-full" disabled={loading || !username || !password}>
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <LogIn className="h-4 w-4" aria-hidden="true" />
          )}
          {loading ? 'Memproses' : 'Masuk'}
        </Button>
      </form>

      <footer className="mt-6 flex items-center justify-center gap-2 border-t border-[#E5E2DB] pt-4 text-xs text-[#6B7280]">
        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
        Sesi aman menggunakan HttpOnly cookie
      </footer>
    </section>
  )
}
