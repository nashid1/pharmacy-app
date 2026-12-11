'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Hind_Siliguri } from 'next/font/google'
import { createClient } from '../../../utils/supabase/client'
import { useUser } from '../user-context'
import { Ic } from '../icons'
import '../salesmen/salesmen.css'
import '../medicines/medicines.css'
import '../history/history.css'
import './customers.css'

type CType = 'Regular' | 'VIP' | 'Wholesale'
type Cust = {
  id: string
  customer_code: string
  name: string
  phone: string
  address: string | null
  type: CType
  status: 'active' | 'inactive'
  created_at: string
}
type Stat = { bills: number; total: number; last: string }
type Modal = null | { t: 'view'; r: Cust } | { t: 'edit'; r: Cust } | { t: 'del'; r: Cust }

const PER = 8
const TYPES: CType[] = ['Regular', 'VIP', 'Wholesale']
const TYPE_COLOR: Record<CType, string> = { Regular: '#1363d6', VIP: '#7c3aed', Wholesale: '#f59e0b' }
const EMPTY = { name: '', phone: '', address: '', type: 'Regular' as CType }
const tkFont = Hind_Siliguri({ subsets: ['bengali', 'latin'], weight: ['500', '600', '700'], variable: '--tk-font' })

const TZ = 'Asia/Dhaka'
const money = (n: number) => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const taka = (n: number) => <span className="tk"><i>৳</i>{money(n)}</span>
const when = (s: string) => {
  const d = new Date(s)
  return `${d.toLocaleDateString('en-GB', { timeZone: TZ, day: '2-digit', month: 'short', year: 'numeric' })}, ${d.toLocaleTimeString('en-US', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: true })}`
}
function ago(s: string) {
  const m = Math.max(0, Math.round((Date.now() - new Date(s).getTime()) / 60000))
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  if (m < 1440) return `${Math.floor(m / 60)} hr ago`
  return `${Math.floor(m / 1440)} day ago`
}
const norm = (p: string | null) => {
  const d = (p || '').replace(/\D/g, '')
  return d.startsWith('880') ? '0' + d.slice(3) : d
}

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ic" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}
const USERS = 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8'
const CART = 'M6 6h15l-1.5 9h-12ZM6 6 5 3H2M9 20h.01M18 20h.01'
const TREND = 'M3 17l6-6 4 4 8-8M14 7h7v7'
const STAR = 'm12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.3-6.2 3.3L8 14.2 3 9.3l6.9-1L12 2Z'
const EYE = 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z'
const CLOCK = 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2'
const BARS = 'M3 3v18h18M7 15v3M12 9v9M17 5v13'
const HEART = 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8Z'
const USERADD = 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M19 8v6M22 11h-6'

async function fetchAll<T>(table: string, cols: string): Promise<T[] | null> {
  const db = createClient()
  const out: T[] = []
  for (let i = 0; i < 40; i++) {
    const r = await db.from(table).select(cols).range(i * 1000, i * 1000 + 999)
    if (r.error) return null
    const d = (r.data || []) as unknown as T[]
    out.push(...d)
    if (d.length < 1000) break
  }
  return out
}

export default function Customers() {
  const user = useUser()
  const isAdmin = user?.role === 'admin'
  const [rows, setRows] = useState<Cust[]>([])
  const [stats, setStats] = useState<Record<string, Stat>>({})
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [ft, setFt] = useState('all')
  const [area, setArea] = useState('all')
  const [sort, setSort] = useState('latest')
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState<Modal>(null)
  const [add, setAdd] = useState(EMPTY)
  const [edit, setEdit] = useState({ ...EMPTY, status: 'active' as 'active' | 'inactive' })
  const [err, setErr] = useState('')
  const [addErr, setAddErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState('')

  const load = useCallback(async () => {
    const c = await fetchAll<Cust>('customers', '*')
    setRows((c || []).sort((a, b) => (a.created_at < b.created_at ? 1 : -1)))
    if (isAdmin) {
      const s = await fetchAll<{ customer_phone: string | null; total: number; created_at: string }>('sales', 'customer_phone, total, created_at')
      const o: Record<string, Stat> = {}
      ;(s || []).forEach((r) => {
        const k = norm(r.customer_phone)
        if (!k) return
        const e = o[k] || { bills: 0, total: 0, last: '' }
        e.bills += 1
        e.total += Number(r.total)
        if (r.created_at > e.last) e.last = r.created_at
        o[k] = e
      })
      setStats(o)
    }
    setLoading(false)
  }, [isAdmin])

  useEffect(() => {
    if (user) load()
  }, [user, load])

  const stat = (c: Cust): Stat => stats[norm(c.phone)] || { bills: 0, total: 0, last: '' }
  const areas = useMemo(() => Array.from(new Set(rows.map((r) => (r.address || '').trim()).filter(Boolean))).sort(), [rows])

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    const list = rows.filter((r) => {
      if (ft !== 'all' && r.type !== ft) return false
      if (area !== 'all' && (r.address || '').trim() !== area) return false
      if (!s) return true
      return [r.name, r.customer_code, isAdmin ? r.phone : ''].some((v) => (v || '').toLowerCase().includes(s))
    })
    const st = (c: Cust) => (stats[norm(c.phone)]?.total || 0)
    if (sort === 'oldest') list.sort((a, b) => (a.created_at > b.created_at ? 1 : -1))
    else if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name))
    else if (sort === 'top') list.sort((a, b) => st(b) - st(a))
    else list.sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    return list
  }, [rows, q, ft, area, sort, stats, isAdmin])

  const total = rows.length
  const purchase = Object.values(stats).reduce((a, s) => a + s.total, 0)
  const avg = total ? purchase / total : 0
  const loyal = rows.filter((r) => (stats[norm(r.phone)]?.bills || 0) >= 2).length
  const loyalPct = total ? Math.round((loyal / total) * 100) : 0
  const pages = Math.max(1, Math.ceil(filtered.length / PER))
  const cur = Math.min(page, pages)
  const shown = filtered.slice((cur - 1) * PER, cur * PER)
  const recent = rows.slice(0, 4)

  const mix = TYPES.map((t) => ({ t, n: rows.filter((r) => r.type === t).length }))
  const donut = useMemo(() => {
    if (!total) return '#e3ebf7'
    let acc = 0
    return `conic-gradient(${mix.map((m) => {
      const s = acc
      acc += (m.n / total) * 100
      return `${TYPE_COLOR[m.t]} ${s}% ${acc}%`
    }).join(',')})`
  }, [mix, total])

  function say(m: string) {
    setToast(m)
    setTimeout(() => setToast(''), 3000)
  }
  function nice(msg: string) {
    return /duplicate|unique/i.test(msg) ? 'A customer with this phone number already exists.' : msg || 'Something went wrong'
  }
  function check(f: { name: string; phone: string }) {
    if (!f.name.trim()) return 'Customer name is required.'
    if (f.phone.replace(/\D/g, '').length < 10) return 'Enter a valid phone number (at least 10 digits).'
    return ''
  }

  async function saveNew(e: React.FormEvent) {
    e.preventDefault()
    const c = check(add)
    if (c) return setAddErr(c)
    setBusy(true)
    setAddErr('')
    const { error } = await createClient().from('customers').insert({
      name: add.name.trim(), phone: add.phone.trim(), address: add.address.trim() || null, type: add.type,
    })
    if (error) setAddErr(nice(error.message))
    else {
      say('Customer added')
      setAdd(EMPTY)
      await load()
    }
    setBusy(false)
  }

  function open(m: Modal) {
    setErr('')
    if (m && m.t === 'edit') setEdit({ name: m.r.name, phone: m.r.phone, address: m.r.address || '', type: m.r.type, status: m.r.status })
    setModal(m)
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!modal || modal.t === 'view') return
    const db = createClient()
    setBusy(true)
    setErr('')
    let error: { message: string } | null = null
    if (modal.t === 'edit') {
      const c = check(edit)
      if (c) { setErr(c); setBusy(false); return }
      error = (await db.from('customers').update({
        name: edit.name.trim(), phone: edit.phone.trim(), address: edit.address.trim() || null, type: edit.type, status: edit.status,
      }).eq('id', modal.r.id)).error
      if (!error) say('Customer updated')
    } else {
      error = (await db.from('customers').delete().eq('id', modal.r.id)).error
      if (!error) say('Customer deleted')
    }
    if (error) setErr(nice(error.message))
    else {
      setModal(null)
      await load()
    }
    setBusy(false)
  }

  if (!user) return null

  const cols = isAdmin ? 8 : 6

  return (
    <div className={`hs-page ${tkFont.variable}`} style={{ display: 'contents' }}>
      <div className="hd">
        <div className="sm-title">
          <span className="sm-badge"><Icon d={USERS} /></span>
          <div>
            <h1>Customer Management</h1>
            <p>Manage your customers and track their purchase history.</p>
          </div>
        </div>
        <div className="sm-crumb">
          <Ic n="home" /><Link href="/dashboard">Dashboard</Link><span>&rsaquo;</span><b>Customer Management</b>
        </div>
      </div>

      <div className="cards">
        <div className="cd b"><span className="cd-ic"><Icon d={USERS} /></span><div><h4>Total Customers</h4><strong>{total}</strong><small>Registered</small></div></div>
        {isAdmin && (
          <>
            <div className="cd g"><span className="cd-ic"><Icon d={CART} /></span><div><h4>Total Purchase</h4><strong>{taka(purchase)}</strong><small>All customers</small></div></div>
            <div className="cd am"><span className="cd-ic"><Icon d={TREND} /></span><div><h4>Avg. Purchase</h4><strong>{taka(avg)}</strong><small>Per customer</small></div></div>
          </>
        )}
        <div className="cd v"><span className="cd-ic"><Icon d={STAR} /></span><div><h4>Loyal Customers</h4><strong>{isAdmin ? `${loyalPct}%` : total}</strong><small>{isAdmin ? 'Bought 2+ times' : 'Customers'}</small></div></div>
      </div>

      <div className="cm-grid hs-gap">
        <div className="cm-left">
          <section className="pn sm-panel">
            <div className="hs-bar">
              <div className="hs-fb hs-fs">
                <Ic n="search" />
                <input
                  placeholder={isAdmin ? 'Search by name, phone or Customer ID...' : 'Search by name or Customer ID...'}
                  value={q}
                  onChange={(e) => { setQ(e.target.value); setPage(1) }}
                  aria-label="Search customers"
                />
              </div>
              <label className="hs-fb">
                <select value={ft} onChange={(e) => { setFt(e.target.value); setPage(1) }} aria-label="Customer type">
                  <option value="all">All Customers</option>
                  {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </label>
              <label className="hs-fb">
                <select value={area} onChange={(e) => { setArea(e.target.value); setPage(1) }} aria-label="Area">
                  <option value="all">All Areas</option>
                  {areas.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </label>
              <label className="hs-fb"><span>Sort By:</span>
                <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1) }} aria-label="Sort">
                  <option value="latest">Latest</option>
                  <option value="oldest">Oldest</option>
                  <option value="name">Name (A-Z)</option>
                  {isAdmin && <option value="top">Highest purchase</option>}
                </select>
              </label>
            </div>

            <div className="sm-scroll">
              <table className="sm-table cm-table">
                <thead>
                  <tr>
                    <th>#</th><th>Customer ID</th><th>Name</th>
                    {isAdmin && <th>Phone</th>}
                    <th>Address</th>
                    {isAdmin && <th>Total Purchase</th>}
                    <th>Status</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.length === 0 && (
                    <tr><td colSpan={cols} className="sm-empty">{loading ? 'Loading...' : rows.length === 0 ? 'No customers yet. Add one, or they appear here automatically after a sale.' : 'No customers match your filters.'}</td></tr>
                  )}
                  {shown.map((r, i) => (
                    <tr key={r.id}>
                      <td>{(cur - 1) * PER + i + 1}</td>
                      <td><b className="hs-inv">{r.customer_code}</b></td>
                      <td><span className="hs-av" style={{ background: TYPE_COLOR[r.type] }}>{r.name.trim().charAt(0)}</span><b>{r.name}</b>{r.type !== 'Regular' && <span className={`cm-tag ${r.type}`}>{r.type}</span>}</td>
                      {isAdmin && <td>{r.phone}</td>}
                      <td>{r.address || '-'}</td>
                      {isAdmin && <td><b>{taka(stat(r).total)}</b></td>}
                      <td><span className={`mc-st ${r.status === 'active' ? 'available' : 'expired'}`}><i />{r.status === 'active' ? 'Active' : 'Inactive'}</span></td>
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
                  ? 'Showing 0 customers'
                  : `Showing ${(cur - 1) * PER + 1} to ${(cur - 1) * PER + shown.length} of ${filtered.length} customers`}
              </span>
              <div className="sm-pg">
                <button disabled={cur <= 1} onClick={() => setPage(cur - 1)} aria-label="Previous page"><Ic n="left" /></button>
                {Array.from({ length: pages }, (_, k) => k + 1).slice(Math.max(0, cur - 3), Math.max(0, cur - 3) + 5).map((n) => (
                  <button key={n} className={n === cur ? 'on' : ''} onClick={() => setPage(n)}>{n}</button>
                ))}
                <button disabled={cur >= pages} onClick={() => setPage(cur + 1)} aria-label="Next page"><Ic n="right" /></button>
              </div>
            </div>
          </section>

          <div className="cm-two hs-gap">
            <section className="pn rp-card cm-card">
              <div className="cm-head"><h3><Icon d={CLOCK} />Recent Customers</h3></div>
              {recent.length === 0 && <p className="cm-empty">No customers yet.</p>}
              <div className="cm-rec">
                {recent.map((r) => (
                  <div key={r.id}>
                    <span className="hs-av" style={{ background: TYPE_COLOR[r.type] }}>{r.name.trim().charAt(0)}</span>
                    <b>{r.name}</b>
                    <span className="cm-ph">{isAdmin ? r.phone : r.customer_code}</span>
                    <small>{ago(r.created_at)}</small>
                  </div>
                ))}
              </div>
            </section>

            <section className="pn rp-card cm-card">
              <div className="cm-head"><h3><Icon d={BARS} />Customer Insights</h3></div>
              <div className="cm-ins">
                <div className="cm-donut" style={{ background: donut }}>
                  <div><strong>{total}</strong><small>Total</small></div>
                </div>
                <div className="cm-leg">
                  {mix.map((m) => (
                    <div key={m.t}><i style={{ background: TYPE_COLOR[m.t] }} /><span>{m.t}</span><b>{total ? Math.round((m.n / total) * 100) : 0}%</b></div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        </div>

        <aside className="cm-right">
          <form className="pn cm-form" onSubmit={saveNew}>
            <div className="cm-fh"><Icon d={USERADD} />Add New Customer</div>
            <div className="cm-fb">
              <label>Customer Name <em>*</em>
                <input value={add.name} onChange={(e) => setAdd({ ...add, name: e.target.value })} placeholder="Enter customer name" />
              </label>
              <label>Phone Number <em>*</em>
                <input type="tel" inputMode="tel" value={add.phone} onChange={(e) => setAdd({ ...add, phone: e.target.value })} placeholder="01XXXXXXXXX" />
              </label>
              <label>Address
                <input value={add.address} onChange={(e) => setAdd({ ...add, address: e.target.value })} placeholder="Enter address..." />
              </label>
              <div className="cm-types">
                <span>Customer Type</span>
                <div>
                  {TYPES.map((t) => (
                    <label key={t} className={add.type === t ? 'on' : ''}>
                      <input type="radio" name="ctype" checked={add.type === t} onChange={() => setAdd({ ...add, type: t })} />{t}
                    </label>
                  ))}
                </div>
              </div>
              {addErr && <p className="sm-err" role="alert">{addErr}</p>}
              <button type="submit" className="cm-save" disabled={busy}>{busy ? 'Please wait...' : 'Save Customer'}</button>
            </div>
          </form>

          <div className="cm-happy">
            <span className="cm-hi"><Icon d={HEART} /></span>
            <div><b>Happy Customers</b><b>Healthy Business!</b></div>
          </div>
        </aside>
      </div>

      <div className="ft">
        <span>&copy; 2026 Pharmacy Management Software | University Project</span>
        <span>Healthier Community &bull; Brighter Tomorrow</span>
      </div>

      {modal && (
        <div className="sm-ov" onClick={() => setModal(null)}>
          <form className="sm-modal" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
            <button type="button" className="sm-x" aria-label="Close" onClick={() => setModal(null)}><Ic n="x" /></button>
            <h2>{modal.t === 'view' ? 'Customer Details' : modal.t === 'edit' ? 'Edit Customer' : 'Delete Customer'}</h2>

            {modal.t === 'view' && (
              <div className="hs-dl">
                <div><span>Customer ID</span><b>{modal.r.customer_code}</b></div>
                <div><span>Name</span><b>{modal.r.name}</b></div>
                {isAdmin && <div><span>Phone</span><b>{modal.r.phone}</b></div>}
                <div><span>Address</span><b>{modal.r.address || '-'}</b></div>
                <div><span>Type</span><b>{modal.r.type}</b></div>
                <div><span>Status</span><b>{modal.r.status === 'active' ? 'Active' : 'Inactive'}</b></div>
                <div><span>Added</span><b>{when(modal.r.created_at)}</b></div>
                {isAdmin && (
                  <>
                    <div><span>Bills</span><b>{stat(modal.r).bills}</b></div>
                    <div><span>Total purchase</span><b>{taka(stat(modal.r).total)}</b></div>
                    <div><span>Last purchase</span><b>{stat(modal.r).last ? when(stat(modal.r).last) : '-'}</b></div>
                  </>
                )}
              </div>
            )}

            {modal.t === 'edit' && (
              <>
                <label>Customer name
                  <input required value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
                </label>
                <label>Phone number
                  <input required type="tel" value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} />
                </label>
                <label>Address
                  <input value={edit.address} onChange={(e) => setEdit({ ...edit, address: e.target.value })} />
                </label>
                <div className="cm-two2">
                  <label>Type
                    <select value={edit.type} onChange={(e) => setEdit({ ...edit, type: e.target.value as CType })}>
                      {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </label>
                  <label>Status
                    <select value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value as 'active' | 'inactive' })}>
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </label>
                </div>
              </>
            )}

            {modal.t === 'del' && (
              <p className="sm-note">Delete <b>{modal.r.name}</b> ({modal.r.customer_code})? Their past bills stay in Sales History.</p>
            )}

            {err && <p className="sm-err" role="alert">{err}</p>}
            <div className="sm-btns">
              <button type="button" className="sm-cancel" onClick={() => setModal(null)}>{modal.t === 'view' ? 'Close' : 'Cancel'}</button>
              {modal.t !== 'view' && (
                <button type="submit" className={`sm-save${modal.t === 'del' ? ' danger' : ''}`} disabled={busy}>
                  {busy ? 'Please wait...' : modal.t === 'del' ? 'Delete' : 'Save'}
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {toast && <div className="sm-toast" role="status">{toast}</div>}
    </div>
  )
}
