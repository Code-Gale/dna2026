import bcrypt from 'bcryptjs'
import { EventSettings } from '@/models/EventSettings'

async function getSettingsWithNonePassword() {
  return EventSettings.findOne({ key: 'global' }).select('+committeeNonePasswordHash')
}

export async function committeeNonePasswordConfigured() {
  const settings = await getSettingsWithNonePassword()
  return Boolean(settings?.committeeNonePasswordHash)
}

export async function verifyCommitteeNonePassword(password: string) {
  const settings = await getSettingsWithNonePassword()
  const hash = settings?.committeeNonePasswordHash
  if (!hash) return false
  return bcrypt.compare(password, hash)
}

export async function setCommitteeNonePassword(plainPassword: string) {
  const hash = await bcrypt.hash(plainPassword, 12)
  await EventSettings.updateOne({ key: 'global' }, { $set: { committeeNonePasswordHash: hash } })
}