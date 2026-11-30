'use client'

import { Suspense, useState } from 'react'
import { signIn } from 'next-auth/react'
import { useSearchParams } from 'next/navigation'

function LoginForm() {
  const searchParams = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    setPending(true)

    try {
      const result = await signIn('credentials', {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      })

      if (!result) {
        setError('Sign-in failed. Check your connection and try again.')
        return
      }

      if (result.error) {
        setError(
          result.error === 'CredentialsSignin'
            ? 'Invalid email or password.'
            : `Sign-in error (${result.error}). Check AUTH_SECRET and database on the server.`
        )
        return
      }

      if (!result.ok) {
        setError('Sign-in did not complete. Please try again.')
        return
      }

      const next = searchParams.get('next') || '/admin'
      window.location.assign(next)
    } catch {
      setError('Unable to reach the sign-in service. Try again in a moment.')
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="admin-login-card" onSubmit={submit}>
      <h1>Admin sign in</h1>
      <label>
        Email
        <input
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          type="email"
          autoComplete="username"
          disabled={pending}
          required
        />
      </label>
      <label>
        Password
        <input
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          type="password"
          autoComplete="current-password"
          disabled={pending}
          required
        />
      </label>
      {error && <p className="form-notice admin-login-error">{error}</p>}
      <button className="button button-wine" type="submit" disabled={pending}>
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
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