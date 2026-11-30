import { NextResponse } from 'next/server'
import { fail } from '@/lib/api'
import { getAdminSession } from '@/lib/admin/session'
import { canManagePayments } from '@/lib/auth/permissions'
import { getPrivateObjectBuffer } from '@/lib/storage'

export async function GET(request: Request) {
  const session = await getAdminSession()
  if (!session || !canManagePayments(session.role)) return fail('Unauthorized', 'UNAUTHORIZED', 401)

  const key = new URL(request.url).searchParams.get('key')
  if (!key) return fail('Missing key', 'VALIDATION_ERROR', 422)

  try {
    const buffer = await getPrivateObjectBuffer(key)
    const isPdf = key.endsWith('.pdf')
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': isPdf ? 'application/pdf' : 'image/jpeg',
        'Cache-Control': 'private, max-age=60',
      },
    })
  } catch {
    return fail('File not found', 'NOT_FOUND', 404)
  }
}