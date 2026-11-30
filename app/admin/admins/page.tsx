'use client'

import { useEffect, useState } from 'react'

type AdminRow = { _id: string; name: string; email: string; role: string }

export default function AdminAdminsPage() {
  const [admins, setAdmins] = useState<AdminRow[]>([])
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'ADMIN' })
  const [notice, setNotice] = useState('')

  const load = async () => {
    const response = await fetch('/api/admin/admins')
    const payload = await response.json()
    if (payload.success) setAdmins(payload.data)
    else setNotice(payload.error?.message || 'Unable to load admins.')
  }

  useEffect(() => {
    load()
  }, [])

  const create = async () => {
    const response = await fetch('/api/admin/admins', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    const payload = await response.json()
    setNotice(payload.success ? 'Admin created.' : payload.error?.message || 'Create failed.')
    if (payload.success) {
      setForm({ name: '', email: '', password: '', role: 'ADMIN' })
      load()
    }
  }

  return (
    <div>
      <div className="admin-top"><h1>Administrators</h1></div>
      {notice && <p className="check-in-status ok">{notice}</p>}
      <form className="admin-panel" onSubmit={(event) => { event.preventDefault(); create() }}>
        <label>Name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
        <label>Email<input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></label>
        <label>Password<input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required /></label>
        <label>Role
          <select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>
            <option value="SUPER_ADMIN">SUPER_ADMIN</option>
            <option value="ADMIN">ADMIN</option>
            <option value="CHECK_IN_STAFF">CHECK_IN_STAFF</option>
          </select>
        </label>
        <button className="button button-wine" type="submit">Create admin</button>
      </form>
      <table className="admin-table">
        <thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead>
        <tbody>{admins.map((admin) => <tr key={admin._id}><td>{admin.name}</td><td>{admin.email}</td><td>{admin.role}</td></tr>)}</tbody>
      </table>
    </div>
  )
}