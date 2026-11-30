import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { getEnv } from '@/config/env'
import { fail, ok } from '@/lib/api'
import { getDbReady } from '@/lib/db'
import { Admin } from '@/models/Admin'
import { writeAuditLog } from '@/lib/audit'

const schema = z.object({
  secret: z.string().min(16),
  name: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(10).max(128),
})

export async function POST(request: Request) {
  try {
    const env = getEnv()
    if (!env.ADMIN_BOOTSTRAP_SECRET) {
      return fail('Bootstrap is not enabled', 'BOOTSTRAP_DISABLED', 403)
    }

    await getDbReady()
    const count = await Admin.countDocuments()
    if (count > 0) return fail('Bootstrap already completed', 'BOOTSTRAP_CLOSED', 403)

    const body = await request.json()
    const parsed = schema.safeParse(body)
    if (!parsed.success) return fail('Invalid bootstrap payload', 'VALIDATION_ERROR', 422)
    if (parsed.data.secret !== env.ADMIN_BOOTSTRAP_SECRET) {
      return fail('Invalid bootstrap secret', 'UNAUTHORIZED', 401)
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12)
    const admin = await Admin.create({
      name: parsed.data.name,
      email: parsed.data.email.toLowerCase(),
      passwordHash,
      role: 'SUPER_ADMIN',
    })

    await writeAuditLog({
      action: 'ADMIN_BOOTSTRAPPED',
      actorId: admin._id,
      entityType: 'Admin',
      entityId: admin._id.toString(),
    })

    return ok({ adminId: admin._id.toString(), email: admin.email })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Bootstrap failed'
    return fail(message, 'BOOTSTRAP_FAILED', 400)
  }
}