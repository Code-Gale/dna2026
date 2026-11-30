import { NextResponse } from 'next/server'

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status })
}

export function fail(message: string, code = 'BAD_REQUEST', status = 400) {
  return NextResponse.json({ success: false, error: { message, code } }, { status })
}