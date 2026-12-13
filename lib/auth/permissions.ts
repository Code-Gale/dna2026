import type { AdminRole } from '@/lib/constants'

export function canManagePayments(role: AdminRole) {
  return role === 'SUPER_ADMIN' || role === 'ADMIN'
}

export function canManageSettings(role: AdminRole) {
  return role === 'SUPER_ADMIN' || role === 'ADMIN'
}

export function canIssueTickets(role: AdminRole) {
  return role === 'SUPER_ADMIN' || role === 'ADMIN'
}

export function canCheckIn(role: AdminRole) {
  return role === 'SUPER_ADMIN' || role === 'ADMIN' || role === 'CHECK_IN_STAFF'
}

export function canManageAdmins(role: AdminRole) {
  return role === 'SUPER_ADMIN'
}

export function canExport(role: AdminRole) {
  return role === 'SUPER_ADMIN' || role === 'ADMIN'
}

export function canDeleteRegistrations(role: AdminRole) {
  return role === 'SUPER_ADMIN' || role === 'ADMIN'
}