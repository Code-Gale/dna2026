import { z } from 'zod'
import { fail, ok } from '@/lib/api'
import { verifyCommitteeNonePassword } from '@/lib/committee-none'
import { getDbReady } from '@/lib/db'
import { getEnv } from '@/config/env'
import { rateLimit } from '@/lib/rate-limit'

const bodySchema = z.object({
  password: z.string().min(1).max(120),
})

export async function POST(request: Request) {
  try {
    const env = getEnv()
    await getDbReady()

    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'anonymous'
    const limit = rateLimit(`table-none:${ip}`, Math.min(env.RATE_LIMIT_MAX, 30))
    if (!limit.allowed) {
      return fail('Too many attempts', 'RATE_LIMITED', 429)
    }

    const body = await request.json()
    const parsed = bodySchema.safeParse(body)
    if (!parsed.success) {
      return fail('Invalid request', 'VALIDATION_ERROR', 422)
    }

    const valid = await verifyCommitteeNonePassword(parsed.data.password)
    return ok({ valid })
  } catch {
    return fail('Verification failed', 'VERIFY_FAILED', 500)
  }
}