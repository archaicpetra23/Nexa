import type { NextRequest } from 'next/server'

interface RateLimitEntry {
  count: number
  resetAt: number
}

const globalForRateLimit = globalThis as unknown as {
  __nexaRateLimit?: Map<string, RateLimitEntry>
}

const store = globalForRateLimit.__nexaRateLimit ?? new Map<string, RateLimitEntry>()
globalForRateLimit.__nexaRateLimit = store

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  retryAfterSeconds: number
  resetAt: number
}

function pruneExpired(now: number) {
  if (store.size < 1000) return
  for (const [key, entry] of store) {
    if (entry.resetAt <= now) store.delete(key)
  }
}

export function consumeRateLimit(key: string, max: number, windowMs: number): RateLimitResult {
  const now = Date.now()
  pruneExpired(now)

  const entry = store.get(key)
  if (!entry || entry.resetAt <= now) {
    const resetAt = now + windowMs
    store.set(key, { count: 1, resetAt })
    return { allowed: true, remaining: Math.max(0, max - 1), retryAfterSeconds: 0, resetAt }
  }

  if (entry.count >= max) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
      resetAt: entry.resetAt,
    }
  }

  entry.count += 1
  return {
    allowed: true,
    remaining: Math.max(0, max - entry.count),
    retryAfterSeconds: 0,
    resetAt: entry.resetAt,
  }
}

export function getAttemptCount(key: string): { count: number; retryAfterSeconds: number } {
  const now = Date.now()
  const entry = store.get(key)
  if (!entry || entry.resetAt <= now) return { count: 0, retryAfterSeconds: 0 }
  return {
    count: entry.count,
    retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
  }
}

export function resetRateLimit(key: string) {
  store.delete(key)
}

export function getLoginAttemptCount(ip: string) {
  return getAttemptCount(`login:${ip}`)
}

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim()
    if (first) return first
  }

  return request.headers.get('x-real-ip')?.trim() || 'unknown'
}

export function __resetRateLimitStoreForTests() {
  store.clear()
}
