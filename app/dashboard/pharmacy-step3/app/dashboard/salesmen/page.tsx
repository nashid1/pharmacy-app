'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '../../../utils/supabase/client'
import { useUser } from '../user-context'
import { Ic } from '../icons'
import './salesmen.css'

type Row = {
  id: string
  full_name: string | null
  email: string | null
  phone: string | null
  status: 'active' | 'inactive'
  salesman_code: string | null
  created_at: string
}
type Modal = null | { t: 'add' } | { t: 'edit'; r: Row } | { t: 'pass'; r: Row } | { t: 'del'; r: Row }

const COLORS = ['#1363d6', '#18a96b', '#7c3aed', '#f59e0b', '#6b7280', '#e5484d']
const PER = 5

async function call(method: 'POST' | 'PATCH' | 'DELETE', body: object) {
  const { data } = await createClient().auth.getSession()
  const res = await fetch('/api/salesmen', {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${data.session?.access_token ?? ''}`,
    },
    body: JSON.stringify(body),
  })
  const j = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(j.error || 'Something went wrong')
  return j
}

export default function Salesmen() {
  const router = useRouter()
  const user = useUser()
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [flt, setFlt] = useState<'all' | 'active' | 'inactive'>('all')
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState<Modal>(null)
  const [toast, setToast] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' })

  const load = useCallback(async () => {
    const { data, error } = await createClient()
      .from('profiles')
      .select('id, full_name, email, phone, status, salesman_code, created_at')
      .eq('role', 'salesman')
      .order('created_at', { ascending: true })
    if (!error) setRows((data || []) as Row[])
    setLoading(false)
  }, [])

  useEffect(() => {
    if (user && user.role !== 'admin') router.replace('/dashboard')
  }, [user, router])

  useEffect(() => {
    if (user?.role === 'admin') load()
  }, [user, load])

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    return rows.filter((r) => {
      if (flt !== 'all' && r.status !== flt) return false
      if (!s) return true
      return [r.full_name, r.email, r.salesman_code, r.phone]
        .some((v) => (v || '').toLowerCase().includes(s))
    })
  }, [rows, q, flt])

  const total = rows.length
  const active = rows.filter((r) => r.status === 'active').length
  const inactive = total - active
  const pages = Math.max(1, Math.ceil(filtered.length / PER))
  const cur = Math.min(page, pages)
  const shown = filtered.slice((cur - 1) * PER, cur * PER)

  function say(m: string) {
    setToast(m)
    setTimeout(() => setToast(''), 3000)
  }

  function open(m: Modal) {
    setErr('')
    if (m && m.t === 'edit') {
      setForm({ name: m.r.full_name || '', email: m.r.email || '', phone: m.r.phone || '', password: '' })
    } else {
      setForm({ name: '', email: '', phone: '', password: '' })
    }
    setModal(m)
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!modal) return
    setBusy(true)
    setErr('')
    try {
      if (modal.t === 'add') {
        const r = await call('POST', form)
        say(`Salesman ${r.code} created`)
      } else if (modal.t === 'edit') {
        await call('PATCH', { id: modal.r.id, name: form.name, email: form.email, phone: form.phone })
        say('Salesman updated')
      } else if (modal.t === 'pass') {
        await call('PATCH', { id: modal.r.id, password: form.password })
        say('Password changed')
      } else {
        await call('DELETE', { id: modal.r.id })
        say('Salesman deleted')
      }
      setModal(null)
      await load()
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Something went wrong')
    }
    setBusy(false)
  }

  async function toggle(r: Row) {
    try {
      await call('PATCH', { id: r.id, status: r.status === 'active' ? 'inactive' : 'active' })
      await load()
    } catch (x) {
      say(x instanceof Error ? x.message : 'Something went wrong')
    }
  }

  if (!user || user.role !== 'admin') return null

  const emptyText = loading
    ? 'Loading...'
    : rows.length === 0
      ? 'No salesmen yet. Click "Add Salesman" to create the first one.'
      : 'No salesmen match your search.'

  return (
    <>
      <div className="hd">
        <div className="sm-title">
          <span className="sm-badge"><Ic n="users" /></span>
          <div>
            <h1>Salesman Management</h1>
            <p>Manage your salesmen, add new accounts, and control their access.</p>
          </div>
        </div>
        <div className="sm-crumb">
          <Ic n="home" /><Link href="/dashboard">Dashboard</Link><span>&rsaquo;</span><b>Salesman Management</b>
        </div>
      </div>

      <div className="cards">
        <div className="cd b"><span className="cd-ic"><Ic n="users" /></span><div><h4>Total Salesmen</h4><strong>{total}</strong><small>Active accounts</small></div></div>
        <div className="cd g"><span className="cd-ic"><Ic n="userplus" /></span><div><h4>Active Salesmen</h4><strong>{active}</strong><small>Can access the system</small></div></div>
        <div className="cd n"><span className="cd-ic"><Ic n="userx" /></span><div><h4>Inactive Salesmen</h4><strong>{inactive}</strong><small>Temporarily disabled</small></div></div>
        <div className="cd p">
          <span className="cd-ic"><Ic n="userplus" /></span>
          <div>
            <h4>Add New Salesman</h4>
            <small>Create a new salesman account</small>
            <button className="sm-add" onClick={() => open({ t: 'add' })}><Ic n="plus" />Add Salesman</button>
          </div>
        </div>
      </div>

      <section className="pn sm-panel">
        <div className="sm-bar">
          <h3><span><Ic n="users" />Salesman List</span></h3>
          <div className="sm-tools">
            <div className="sm-search">
              <Ic n="search" />
              <input
                placeholder="Search by name, ID or email..."
                value={q}
                onChange={(e) => { setQ(e.target.value); setPage(1) }}
                aria-label="Search salesmen"
              />
            </div>
            <select
              value={flt}
              onChange={(e) => { setFlt(e.target.value as 'all' | 'active' | 'inactive'); setPage(1) }}
              aria-label="Filter by status"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div className="sm-scroll">
          <table className="sm-table">
            <thead>
              <tr>
                <th>#</th><th>Salesman ID</th><th>Name</th><th>Email</th><th>Phone</th>
                <th>Status</th><th>Created At</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 && (
                <tr><td colSpan={8} className="sm-empty">{emptyText}</td></tr>
              )}
              {shown.map((r, i) => {
                const d = new Date(r.created_at)
                return (
                  <tr key={r.id}>
                    <td>{(cur - 1) * PER + i + 1}</td>
                    <td>
                      <span className="sm-id">
                        <span className="sm-av" style={{ background: COLORS[((cur - 1) * PER + i) % COLORS.length] }}><Ic n="user" /></span>
                        {r.salesman_code || '-'}
                      </span>
                    </td>
                    <td><b>{r.full_name || '-'}</b></td>
                    <td>{r.email || '-'}</td>
                    <td>{r.phone || '-'}</td>
                    <td><span className={`chip ${r.status === 'active' ? 'paid' : 'near'}`}>{r.status === 'active' ? 'Active' : 'Inactive'}</span></td>
                    <td>
                      {d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                      <small className="sm-time">{d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</small>
                    </td>
                    <td>
                      <div className="sm-acts">
                        <button className="sm-ib" title="Edit" aria-label="Edit" onClick={() => open({ t: 'edit', r })}><Ic n="edit" /></button>
                        <button className="sm-ib" title="Change password" aria-label="Change password" onClick={() => open({ t: 'pass', r })}><Ic n="lock" /></button>
                        <button
                          className={`sm-sw${r.status === 'active' ? ' on' : ''}`}
                          role="switch"
                          aria-checked={r.status === 'active'}
                          aria-label="Active or inactive"
                          title={r.status === 'active' ? 'Deactivate' : 'Activate'}
                          onClick={() => toggle(r)}
                        ><i /></button>
                        <button className="sm-ib del" title="Delete" aria-label="Delete" onClick={() => open({ t: 'del', r })}><Ic n="trash" /></button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="sm-foot">
          <span>
            {filtered.length === 0
              ? 'Showing 0 salesmen'
              : `Showing ${(cur - 1) * PER + 1} to ${(cur - 1) * PER + shown.length} of ${filtered.length} salesmen`}
          </span>
          <div className="sm-pg">
            <button disabled={cur <= 1} onClick={() => setPage(cur - 1)} aria-label="Previous page"><Ic n="left" /></button>
            {Array.from({ length: pages }, (_, k) => k + 1).map((n) => (
              <button key={n} className={n === cur ? 'on' : ''} onClick={() => setPage(n)}>{n}</button>
            ))}
            <button disabled={cur >= pages} onClick={() => setPage(cur + 1)} aria-label="Next page"><Ic n="right" /></button>
          </div>
        </div>
      </section>

      <div className="ft">
        <span>&copy; 2026 Pharmacy Management Software | University Project</span>
        <span>Healthier Community &bull; Brighter Tomorrow</span>
      </div>

      {modal && (
        <div className="sm-ov" onClick={() => setModal(null)}>
          <form className="sm-modal" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
            <button type="button" className="sm-x" aria-label="Close" onClick={() => setModal(null)}><Ic n="x" /></button>
            <h2>
              {modal.t === 'add' && 'Add New Salesman'}
              {modal.t === 'edit' && 'Edit Salesman'}
              {modal.t === 'pass' && 'Change Password'}
              {modal.t === 'del' && 'Delete Salesman'}
            </h2>

            {modal.t === 'del' && (
              <p className="sm-note">
                Delete <b>{modal.r.full_name}</b> ({modal.r.salesman_code})? This removes the account and cannot be undone.
              </p>
            )}
            {modal.t === 'pass' && (
              <>
                <p className="sm-note">New password for <b>{modal.r.full_name}</b></p>
                <label>New password
                  <input type="password" minLength={6} required value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="At least 6 characters" />
                </label>
              </>
            )}
            {(modal.t === 'add' || modal.t === 'edit') && (
              <>
                <label>Full name
                  <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Rahim Ahmed" />
                </label>
                <label>Email
                  <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.com" />
                </label>
                <label>Phone
                  <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="01XXXXXXXXX" />
                </label>
                {modal.t === 'add' && (
                  <label>Password
                    <input type="password" minLength={6} required value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="At least 6 characters" />
                  </label>
                )}
              </>
            )}

            {err && <p className="sm-err" role="alert">{err}</p>}
            <div className="sm-btns">
              <button type="button" className="sm-cancel" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className={`sm-save${modal.t === 'del' ? ' danger' : ''}`} disabled={busy}>
                {busy ? 'Please wait...' : modal.t === 'del' ? 'Delete' : modal.t === 'add' ? 'Create' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}

      {toast && <div className="sm-toast" role="status">{toast}</div>}
    </>
  )
}
