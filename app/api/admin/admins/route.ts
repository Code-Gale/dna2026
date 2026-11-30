import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { fail, ok } from '@/lib/api'
import { getDbReady } from '@/lib/db'
import { getAdminSession } from '@/lib/admin/session'
import { canManageAdmins } from '@/lib/auth/permissions'
import { Admin } from '@/models/Admin'
import { ADMIN_ROLES } from '@/lib/constants'
import { writeAuditLog } from '@/lib/audit'
import { Types } from 'mongoose'

const createSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(10),
  role: z.enum(ADMIN_ROLES),
})

export async function GET() {
  const session = await getAdminSession()
  if (!session || !canManageAdmins(session.role)) return fail('Unauthorized', 'UNAUTHORIZED', 401)
  await getDbReady()
  const admins = await Admin.find().select('-passwordHash').sort({ createdAt: -1 })
  return ok(admins)
}

export async function POST(request: Request) {
  const session = await getAdminSession()
  if (!session || !canManageAdmins(session.role)) return fail('Unauthorized', 'UNAUTHORIZED', 401)
  await getDbReady()

  const body = await request.json()
  const parsed = createSchema.safeParse(body)
  if (!parsed.success) return fail('Invalid admin payload', 'VALIDATION_ERROR', 422)

  const passwordHash = await bcrypt.hash(parsed.data.password, 12)
  try {
    const admin = await Admin.create({
      name: parsed.data.name,
      email: parsed.data.email.toLowerCase(),
      passwordHash,
      role: parsed.data.role,
    })
    await writeAuditLog({
      action: 'ADMIN_CREATED',
      actorId: new Types.ObjectId(session.id),
      entityType: 'Admin',
      entityId: admin._id.toString(),
    })
    return ok({ id: admin._id.toString(), email: admin.email, role: admin.role })
  } catch {
    return fail('Admin already exists', 'CONFLICT', 409)
  }
}