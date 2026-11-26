'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createClient } from '../../../utils/supabase/client'
import { useUser } from '../user-context'
import { Ic } from '../icons'
import '../salesmen/salesmen.css'
import './companies.css'

type Row = {
  id: string
  company_code: string
  name: string
  contact_person: string | null
  phone: string | null
  email: string | null
  address: string | null
  status: 'active' | 'inactive'
  created_at: string
}
type Modal = null | { t: 'add' } | { t: 'edit'; r: Row } | { t: 'view'; r: Row } | { t: 'del'; r: Row }

const PER = 5
const EMPTY = { name: '', contact_person: '', phone: '', email: '', address: '', status: 'active' }

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ic" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}
const BUILDING = 'M4 21V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v17M14 9h5a1 1 0 0 1 1 1v11M2 21h20M8 7h2M8 11h2M8 15h2M17 13h1M17 17h1'
const CHECK = 'M20 6 9 17l-5-5'
const PILL = 'm10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7ZM8.5 8.5l7 7'
const EYE = 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z'

export default function Companies() {
  const user = useUser()
  const isAdmin = user?.role === 'admin'
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [flt, setFlt] = useState<'all' | 'active' | 'inactive'>('all')
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState<Modal>(null)
  const [toast, setToast] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [form, setForm] = useState(EMPTY)
  const [counts, setCounts] = useState<Record<string, number>>({})

  const load = useCallback(async () => {
    const { data, error } = await createClient()
      .from('companies')
      .select('*')
      .order('created_at', { ascending: true })
    if (!error) setRows((data || []) as Row[])
    const m = await createClient().from('medicines').select('company_id')
    if (!m.error) {
      const o: Record<string, number> = {}
      ;(m.data || []).forEach((x: { company_id: string | null }) => {
        if (x.company_id) o[x.company_id] = (o[x.company_id] || 0) + 1
      })
      setCounts(o)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    if (user) load()
  }, [user, load])

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    return rows.filter((r) => {
      if (flt !== 'all' && r.status !== flt) return false
      if (!s) return true
      return [r.name, r.company_code, r.contact_person, r.phone, r.email]
        .some((v) => (v || '').toLowerCase().includes(s))
    })
  }, [rows, q, flt])

  const total = rows.length
  const active = rows.filter((r) => r.status === 'active').length
  const pages = Math.max(1, Math.ceil(filtered.length / PER))
  const cur = Math.min(page, pages)
  const shown = filtered.slice((cur - 1) * PER, cur * PER)

  function say(m: string) {
    setToast(m)
    setTimeout(() => setToast(''), 3000)
  }

  function open(m: Modal) {
    setErr('')
    if (m && (m.t === 'edit' || m.t === 'view')) {
      setForm({
        name: m.r.name,
        contact_person: m.r.contact_person || '',
        phone: m.r.phone || '',
        email: m.r.email || '',
        address: m.r.address || '',
        status: m.r.status,
      })
    } else {
      setForm(EMPTY)
    }
    setModal(m)
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!modal || modal.t === 'view') return
    setBusy(true)
    setErr('')
    const db = createClient()
    const body = {
      name: form.name.trim(),
      contact_person: form.contact_person.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      address: form.address.trim(),
      status: form.status,
    }
    let error: { message: string; code?: string } | null = null
    if (modal.t === 'add') {
      error = (await db.from('companies').insert(body)).error
      if (!error) say('Company added')
    } else if (modal.t === 'edit') {
      error = (await db.from('companies').update(body).eq('id', modal.r.id)).error
      if (!error) say('Company updated')
    } else {
      error = (await db.from('companies').delete().eq('id', modal.r.id)).error
      if (!error) say('Company deleted')
    }
    if (error) {
      setErr(error.code === '23503' ? 'This company has medicines. Delete or move its medicines first.' : error.message || 'Something went wrong')
    } else {
      setModal(null)
      await load()
    }
    setBusy(false)
  }

  if (!user) return null

  const emptyText = loading
    ? 'Loading...'
    : rows.length === 0
      ? 'No companies yet. Click "Add Company" to create the first one.'
      : 'No companies match your search.'

  const viewing = modal?.t === 'view'

  return (
    <>
      <div className="hd">
        <div className="sm-title">
          <span className="sm-badge"><Icon d={BUILDING} /></span>
          <div>
            <h1>Medicine Companies</h1>
            <p>Manage pharmaceutical companies, suppliers and their medicine collections.</p>
          </div>
        </div>
        <div className="sm-crumb">
          <Ic n="home" /><Link href="/dashboard">Dashboard</Link><span>&rsaquo;</span><b>Medicine Companies</b>
        </div>
      </div>

      <div className="cards">
        <div className="cd b"><span className="cd-ic"><Icon d={BUILDING} /></span><div><h4>Total Companies</h4><strong>{total}</strong><small>All companies</small></div></div>
        <div className="cd g"><span className="cd-ic"><Icon d={CHECK} /></span><div><h4>Active Companies</h4><strong>{active}</strong><small>Currently supplying</small></div></div>
        <div className="cd v"><span className="cd-ic"><Icon d={PILL} /></span><div><h4>Total Medicines</h4><strong>{Object.values(counts).reduce((a, b) => a + b, 0)}</strong><small>Across all companies</small></div></div>
        <div className="cp-banner">
          <img src="/companies-banner.jpg" alt="Trusted Brands for Better Health" />
        </div>
      </div>

      <section className="pn sm-panel">
        <div className="sm-bar">
          <div className="sm-tools">
            <div className="sm-search">
              <Ic n="search" />
              <input
                placeholder="Search company name..."
                value={q}
                onChange={(e) => { setQ(e.target.value); setPage(1) }}
                aria-label="Search companies"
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
          {isAdmin && (
            <button className="sm-add cp-addbtn" onClick={() => open({ t: 'add' })}><Ic n="plus" />Add Company</button>
          )}
        </div>

        <div className="sm-scroll">
          <table className="sm-table">
            <thead>
              <tr>
                <th>#</th><th>Company Name</th><th>Company ID</th><th>Contact Person</th>
                <th>Total Medicines</th><th>Status</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 && (
                <tr><td colSpan={7} className="sm-empty">{emptyText}</td></tr>
              )}
              {shown.map((r, i) => (
                <tr key={r.id}>
                  <td>{(cur - 1) * PER + i + 1}</td>
                  <td>
                    <b>{r.name}</b>
                    <small className="sm-time">Pharmaceutical Company</small>
                  </td>
                  <td><b>{r.company_code}</b></td>
                  <td>{r.contact_person || '-'}</td>
                  <td>{counts[r.id] || 0}</td>
                  <td><span className={`chip ${r.status === 'active' ? 'paid' : 'near'}`}>{r.status === 'active' ? 'Active' : 'Inactive'}</span></td>
                  <td>
                    <div className="sm-acts">
                      <button className="sm-ib" title="View" aria-label="View" onClick={() => open({ t: 'view', r })}><Icon d={EYE} /></button>
                      {isAdmin && (
                        <>
                          <button className="sm-ib" title="Edit" aria-label="Edit" onClick={() => open({ t: 'edit', r })}><Ic n="edit" /></button>
                          <button className="sm-ib del" title="Delete" aria-label="Delete" onClick={() => open({ t: 'del', r })}><Ic n="trash" /></button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="sm-foot">
          <span>
            {filtered.length === 0
              ? 'Showing 0 companies'
              : `Showing ${(cur - 1) * PER + 1} to ${(cur - 1) * PER + shown.length} of ${filtered.length} companies`}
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
              {modal.t === 'add' && 'Add Company'}
              {modal.t === 'edit' && 'Edit Company'}
              {modal.t === 'view' && 'Company Details'}
              {modal.t === 'del' && 'Delete Company'}
            </h2>

            {modal.t === 'del' ? (
              <p className="sm-note">
                Delete <b>{modal.r.name}</b> ({modal.r.company_code})? This cannot be undone.
              </p>
            ) : (
              <>
                {viewing && <p className="sm-note">Company ID: <b>{modal.r.company_code}</b></p>}
                <label>Company name
                  <input required disabled={viewing} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Square Pharmaceuticals" />
                </label>
                <label>Contact person
                  <input disabled={viewing} value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} placeholder="e.g. Md. Rafiq Islam" />
                </label>
                <label>Phone
                  <input disabled={viewing} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="01XXXXXXXXX" />
                </label>
                <label>Email
                  <input type="email" disabled={viewing} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.com" />
                </label>
                <label>Address
                  <input disabled={viewing} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Company address" />
                </label>
                <label>Status
                  <select disabled={viewing} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </label>
              </>
            )}

            {err && <p className="sm-err" role="alert">{err}</p>}
            <div className="sm-btns">
              <button type="button" className="sm-cancel" onClick={() => setModal(null)}>{viewing ? 'Close' : 'Cancel'}</button>
              {!viewing && (
                <button type="submit" className={`sm-save${modal.t === 'del' ? ' danger' : ''}`} disabled={busy}>
                  {busy ? 'Please wait...' : modal.t === 'del' ? 'Delete' : modal.t === 'add' ? 'Create' : 'Save'}
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {toast && <div className="sm-toast" role="status">{toast}</div>}
    </>
  )
}
