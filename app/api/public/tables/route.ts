import { fail, ok } from '@/lib/api'
import { getDbReady } from '@/lib/db'
import { getPublicTableAvailability } from '@/lib/services/table-capacity'

export async function GET() {
  try {
    await getDbReady()
    const tables = await getPublicTableAvailability()
    return ok({ tables })
  } catch {
    return fail('Could not load table availability', 'TABLE_AVAILABILITY_FAILED', 500)
  }
}