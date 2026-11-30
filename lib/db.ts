import { getEnv } from '@/config/env'
import { connectDb } from '@/lib/db/connect'
import { ensureEventSettings } from '@/lib/settings'

let ready: Promise<void> | null = null

export async function getDbReady() {
  if (!ready) {
    ready = (async () => {
      const env = getEnv()
      await connectDb(env.MONGODB_URI)
      await ensureEventSettings()
    })()
  }
  await ready
}