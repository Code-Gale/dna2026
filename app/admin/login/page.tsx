'use client'

import { Suspense, useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    const result = await signIn('credentials', {
      email,
      password,
      redirect: false,
    })
    if (result?.error) {
      setError('Invalid credentials.')
      return
    }
    router.push(searchParams.get('next') || '/admin')
  }

  return (
    <form className="admin-login-card" onSubmit={submit}>
      <h1>Admin sign in</h1>
      <label>Email<input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required /></label>
      <label>Password<input value={password} onChange={(event) => setPassword(event.target.value)} type="password" required /></label>
      {error && <p className="form-notice">{error}</p>}
      <button className="button button-wine" type="submit">Sign in</button>
    </form>
  )
}

export default function AdminLoginPage() {
  return (
    <div className="admin-login">
      <Suspense fallback={<div className="admin-login-card">Loading…</div>}>
        <LoginForm />
      </Suspense>
    </div>
  )
}