'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createClient } from '../../../utils/supabase/client'
import { useUser } from '../user-context'
import { Ic } from '../icons'
import '../salesmen/salesmen.css'
import './medicines.css'
import '../units.css'

type Med = {
  id: string
  name: string
  generic_name: string | null
  company_id: string | null
  category: string
  batch_no: string | null
  purchase_price: number
  selling_price: number
  pieces_per_box: number
  stock_qty: number
  min_stock: number
  expiry_date: string | null
}
type Comp = { id: string; name: string }
type Modal = null | { t: 'add' } | { t: 'edit'; r: Med } | { t: 'view'; r: Med } | { t: 'del'; r: Med }

const PER = 8
const CATS = ['Tablet', 'Syrup', 'Capsule', 'Injection', 'Cream', 'Other']
const TABS: [string, string][] = [
  ['all', 'All Medicines'], ['Tablet', 'Tablets'], ['Syrup', 'Syrups'],
  ['Capsule', 'Capsules'], ['Injection', 'Injections'], ['others', 'Others'],
]
const EMPTY = {
  name: '', generic_name: '', company_id: '', category: 'Tablet', batch_no: '',
  purchase_price: '', selling_price: '', pieces_per_box: '1', stock_qty: '', min_stock: '50', expiry_date: '',
}

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ic" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}
const PILL = 'm10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7ZM8.5 8.5l7 7'
const BOX = 'M21 8 12 3 3 8v8l9 5 9-5V8ZM3 8l9 5 9-5M12 13v8'
const ALERT = 'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0ZM12 9v4M12 17h.01'
const CAL = 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z'
const EYE = 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z'

const TAB_ICON: Record<string, string> = {
  all: 'M3 3h7v7H3ZM14 3h7v7h-7ZM14 14h7v7h-7ZM3 14h7v7H3Z',
  Tablet: 'M7 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM17 22a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM12 17h10M3.46 10.54l7.08-7.08',
  Syrup: 'M9 2h6M10 2v3L7 9v11a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V9l-3-4V2M7 13h10',
  Capsule: PILL,
  Injection: 'm18 2 4 4M17 7l3-3M19 9 8.7 19.3a2.1 2.1 0 0 1-3.4 0l-.6-.6a2.1 2.1 0 0 1 0-3.4L15 5M9 11l4 4M5 19l-3 3M14 4l6 6',
  others: 'M5 12h.01M12 12h.01M19 12h.01',
}
const boxText = (qty: number, ppb: number) => `${Math.floor(qty / ppb)} box + ${qty % ppb} pcs`

const today = () => new Date().toISOString().slice(0, 10)
const inDays = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10)

const isExpired = (m: Med) => !!m.expiry_date && m.expiry_date < today()
const isSoon = (m: Med) => !!m.expiry_date && m.expiry_date >= today() && m.expiry_date <= inDays(30)
const isLow = (m: Med) => !isExpired(m) && m.stock_qty <= m.min_stock
function daysLeft(d: string) {
  return Math.ceil((new Date(d).getTime() - new Date(today()).getTime()) / 86400000)
}
const taka = (n: number) => `৳${Number(n).toFixed(2)}`
function mmyyyy(d: string | null) {
  if (!d) return '-'
  const [y, m] = d.split('-')
  return `${m}-${y}`
}

export default function Medicines() {
  const user = useUser()
  const isAdmin = user?.role === 'admin'
  const [rows, setRows] = useState<Med[]>([])
  const [comps, setComps] = useState<Comp[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('all')
  const [comp, setComp] = useState('all')
  const [st, setSt] = useState('all')
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState<Modal>(null)
  const [toast, setToast] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [form, setForm] = useState(EMPTY)

  const load = useCallback(async () => {
    const db = createClient()
    const [m, c] = await Promise.all([
      db.from('medicines').select('*').order('created_at', { ascending: true }),
      db.from('companies').select('id, name').order('name', { ascending: true }),
    ])
    if (!m.error) setRows((m.data || []) as Med[])
    if (!c.error) setComps((c.data || []) as Comp[])
    setLoading(false)
  }, [])

  useEffect(() => {
    if (user) load()
  }, [user, load])

  const cname = useMemo(() => {
    const o: Record<string, string> = {}
    comps.forEach((c) => { o[c.id] = c.name })
    return o
  }, [comps])

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    return rows.filter((r) => {
      if (cat === 'others') { if (r.category !== 'Cream' && r.category !== 'Other') return false }
      else if (cat !== 'all' && r.category !== cat) return false
      if (comp !== 'all' && r.company_id !== comp) return false
      if (st === 'expired' && !isExpired(r)) return false
      if (st === 'soon' && !isSoon(r)) return false
      if (st === 'low' && !isLow(r)) return false
      if (st === 'available' && (isExpired(r) || isSoon(r) || isLow(r))) return false
      if (!s) return true
      return [r.name, r.generic_name, r.batch_no, r.company_id ? cname[r.company_id] : '']
        .some((v) => (v || '').toLowerCase().includes(s))
    })
  }, [rows, q, cat, comp, st, cname])

  const total = rows.length
  const units = rows.reduce((a, r) => a + r.stock_qty, 0)
  const low = rows.filter(isLow).length
  const soon = rows.filter(isSoon).length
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
      const r = m.r
      setForm({
        name: r.name, generic_name: r.generic_name || '', company_id: r.company_id || '',
        category: r.category, batch_no: r.batch_no || '',
        purchase_price: String(r.purchase_price), selling_price: String(r.selling_price),
        pieces_per_box: String(r.pieces_per_box || 1),
        stock_qty: String(r.stock_qty), min_stock: String(r.min_stock), expiry_date: r.expiry_date || '',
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
      generic_name: form.generic_name.trim(),
      company_id: form.company_id || null,
      category: form.category,
      batch_no: form.batch_no.trim(),
      purchase_price: Number(form.purchase_price) || 0,
      selling_price: Number(form.selling_price) || 0,
      pieces_per_box: Math.max(1, Math.floor(Number(form.pieces_per_box) || 1)),
      stock_qty: Math.floor(Number(form.stock_qty) || 0),
      min_stock: Math.floor(Number(form.min_stock) || 0),
      expiry_date: form.expiry_date || null,
    }
    let error: { message: string } | null = null
    if (modal.t === 'add') {
      error = (await db.from('medicines').insert(body)).error
      if (!error) say('Medicine added')
    } else if (modal.t === 'edit') {
      error = (await db.from('medicines').update(body).eq('id', modal.r.id)).error
      if (!error) say('Medicine updated')
    } else {
      error = (await db.from('medicines').delete().eq('id', modal.r.id)).error
      if (!error) say('Medicine deleted')
    }
    if (error) {
      setErr(error.message || 'Something went wrong')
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
      ? 'No medicines yet. Click "Add New Medicine" to create the first one.'
      : 'No medicines match your search.'
  const viewing = modal?.t === 'view'
  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value })

  return (
    <>
      <div className="hd">
        <div className="sm-title">
          <span className="sm-badge"><Icon d={PILL} /></span>
          <div>
            <h1>Medicine Management</h1>
            <p>Manage all medicines, stock and expiry details efficiently.</p>
          </div>
        </div>
        <div className="sm-crumb">
          <Ic n="home" /><Link href="/dashboard">Dashboard</Link><span>&rsaquo;</span><b>Medicine Management</b>
        </div>
      </div>

      <div className="cards">
        <div className="cd b"><span className="cd-ic"><Icon d={PILL} /></span><div><h4>Total Medicines</h4><strong>{total}</strong><small>All medicines</small></div></div>
        <div className="cd g"><span className="cd-ic"><Icon d={BOX} /></span><div><h4>Total Stock Units</h4><strong>{units}</strong><small>In stock</small></div></div>
        <div className={`cd am click${st === 'low' ? ' sel' : ''}`} onClick={() => { setSt(st === 'low' ? 'all' : 'low'); setPage(1) }} title="Click to show only low stock medicines"><span className="cd-ic"><Icon d={ALERT} /></span><div><h4>Low Stock</h4><strong>{low}</strong><small>{st === 'low' ? 'Showing below (click to clear)' : 'Click to view list'}</small></div></div>
        <div className={`cd rd click${st === 'soon' ? ' sel' : ''}`} onClick={() => { setSt(st === 'soon' ? 'all' : 'soon'); setPage(1) }} title="Click to show only expiring soon medicines"><span className="cd-ic"><Icon d={CAL} /></span><div><h4>Expiring Soon</h4><strong>{soon}</strong><small>{st === 'soon' ? 'Showing below (click to clear)' : 'Within 30 days. Click to view'}</small></div></div>
      </div>

      <section className="pn sm-panel">
        <div className="sm-bar">
          <div className="mc-tabs">
            {TABS.map(([v, l]) => (
              <button key={v} className={`t-${v}${cat === v ? ' on' : ''}`} onClick={() => { setCat(v); setPage(1) }}><Icon d={TAB_ICON[v]} />{l}</button>
            ))}
          </div>
          {isAdmin && (
            <button className="sm-add cp-addbtn" onClick={() => open({ t: 'add' })}><Ic n="plus" />Add New Medicine</button>
          )}
        </div>

        <div className="sm-bar mc-filters">
          <div className="sm-search mc-grow">
            <Ic n="search" />
            <input
              placeholder="Search medicine name, brand or company..."
              value={q}
              onChange={(e) => { setQ(e.target.value); setPage(1) }}
              aria-label="Search medicines"
            />
          </div>
          <div className="sm-tools">
            <select value={comp} onChange={(e) => { setComp(e.target.value); setPage(1) }} aria-label="Filter by company">
              <option value="all">All Companies</option>
              {comps.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={cat} onChange={(e) => { setCat(e.target.value); setPage(1) }} aria-label="Filter by category">
              <option value="all">All Categories</option>
              <option value="Tablet">Tablets</option>
              <option value="Syrup">Syrups</option>
              <option value="Capsule">Capsules</option>
              <option value="Injection">Injections</option>
              <option value="others">Others</option>
            </select>
            <select value={st} onChange={(e) => { setSt(e.target.value); setPage(1) }} aria-label="Filter by status">
              <option value="all">All Status</option>
              <option value="available">Available</option>
              <option value="low">Low Stock</option>
              <option value="soon">Expiring Soon</option>
              <option value="expired">Expired</option>
            </select>
          </div>
        </div>

        <div className="sm-scroll">
          <table className="sm-table mc-table">
            <thead>
              <tr>
                <th>#</th><th>Medicine Name</th><th>Generic Name</th><th>Company</th><th>Category</th>
                <th>Batch No</th><th>Purchase (per pc)</th><th>Selling (per pc)</th><th>Stock Qty</th>
                <th>Expiry Date</th><th>Status</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 && (
                <tr><td colSpan={12} className="sm-empty">{emptyText}</td></tr>
              )}
              {shown.map((r, i) => {
                return (
                  <tr key={r.id}>
                    <td>{(cur - 1) * PER + i + 1}</td>
                    <td><b>{r.name}</b></td>
                    <td>{r.generic_name || '-'}</td>
                    <td>{r.company_id ? cname[r.company_id] || '-' : '-'}</td>
                    <td><span className={`mc-cat ${r.category}`}>{r.category}</span></td>
                    <td>{r.batch_no || '-'}</td>
                    <td>{taka(r.purchase_price)}</td>
                    <td>
                      {taka(r.selling_price)}
                      {r.pieces_per_box > 1 && <small className="sm-time">Box: {taka(r.selling_price * r.pieces_per_box)}</small>}
                    </td>
                    <td>
                      {r.stock_qty}
                      {r.pieces_per_box > 1 && <small className="sm-time">{boxText(r.stock_qty, r.pieces_per_box)}</small>}
                    </td>
                    <td>
                      {mmyyyy(r.expiry_date)}
                      {isSoon(r) && r.expiry_date && <small className="sm-time">{daysLeft(r.expiry_date)} days left</small>}
                    </td>
                    <td>
                      <div className="mc-sts">
                        {isExpired(r) && <span className="mc-st expired"><i />Expired</span>}
                        {isSoon(r) && <span className="mc-st soon"><i />Expiring Soon</span>}
                        {isLow(r) && <span className="mc-st low"><i />Low Stock</span>}
                        {!isExpired(r) && !isSoon(r) && !isLow(r) && <span className="mc-st available"><i />Available</span>}
                      </div>
                    </td>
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
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="sm-foot">
          <span>
            {filtered.length === 0
              ? 'Showing 0 medicines'
              : `Showing ${(cur - 1) * PER + 1} to ${(cur - 1) * PER + shown.length} of ${filtered.length} medicines`}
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
          <form className="sm-modal mc-modal" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
            <button type="button" className="sm-x" aria-label="Close" onClick={() => setModal(null)}><Ic n="x" /></button>
            <h2>
              {modal.t === 'add' && 'Add New Medicine'}
              {modal.t === 'edit' && 'Edit Medicine'}
              {modal.t === 'view' && 'Medicine Details'}
              {modal.t === 'del' && 'Delete Medicine'}
            </h2>

            {modal.t === 'del' ? (
              <p className="sm-note">Delete <b>{modal.r.name}</b>? This cannot be undone.</p>
            ) : (
              <>
                {modal.t === 'add' && comps.length === 0 && (
                  <p className="sm-err">No company yet. Please add a company in Medicine Companies first.</p>
                )}
                <div className="mc-grid">
                  <label>Medicine name
                    <input required disabled={viewing} value={form.name} onChange={set('name')} placeholder="e.g. Napa 500mg" />
                  </label>
                  <label>Generic name
                    <input disabled={viewing} value={form.generic_name} onChange={set('generic_name')} placeholder="e.g. Paracetamol" />
                  </label>
                  <label>Company
                    <select required disabled={viewing} value={form.company_id} onChange={set('company_id')}>
                      <option value="">Select company</option>
                      {comps.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </label>
                  <label>Category
                    <select disabled={viewing} value={form.category} onChange={set('category')}>
                      {CATS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </label>
                  <label>Batch no
                    <input disabled={viewing} value={form.batch_no} onChange={set('batch_no')} placeholder="e.g. BEX123" />
                  </label>
                  <label>Expiry date
                    <input type="date" disabled={viewing} value={form.expiry_date} onChange={set('expiry_date')} />
                  </label>
                  <label>Purchase price per piece (৳)
                    <input type="number" min="0" step="0.01" required disabled={viewing} value={form.purchase_price} onChange={set('purchase_price')} placeholder="0.00" />
                  </label>
                  <label>Selling price per piece (৳)
                    <input type="number" min="0" step="0.01" required disabled={viewing} value={form.selling_price} onChange={set('selling_price')} placeholder="0.00" />
                  </label>
                  <label>Pieces in one box
                    <input type="number" min="1" step="1" required disabled={viewing} value={form.pieces_per_box} onChange={set('pieces_per_box')} placeholder="1" />
                    <small className="mc-help">
                      {Number(form.pieces_per_box) > 1 && Number(form.selling_price) > 0
                        ? `Box price will be ${taka(Number(form.selling_price) * Number(form.pieces_per_box))}`
                        : 'Put 1 if sold only as single piece or bottle'}
                    </small>
                  </label>
                  <label>Stock quantity (total pieces)
                    <input type="number" min="0" step="1" required disabled={viewing} value={form.stock_qty} onChange={set('stock_qty')} placeholder="0" />
                    {Number(form.pieces_per_box) > 1 && form.stock_qty !== '' && (
                      <small className="mc-help">= {boxText(Math.floor(Number(form.stock_qty) || 0), Math.max(1, Math.floor(Number(form.pieces_per_box) || 1)))}</small>
                    )}
                  </label>
                  <label>Low stock alert at (pieces)
                    <input type="number" min="0" step="1" required disabled={viewing} value={form.min_stock} onChange={set('min_stock')} placeholder="50" />
                  </label>
                </div>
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
