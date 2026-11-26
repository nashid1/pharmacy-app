'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createClient } from '../../../utils/supabase/client'
import { useUser } from '../user-context'
import { Ic } from '../icons'
import '../salesmen/salesmen.css'
import '../medicines/medicines.css'
import './stock.css'

type Med = {
  id: string
  name: string
  company_id: string | null
  category: string
  batch_no: string | null
  purchase_price: number
  selling_price: number
  stock_qty: number
  min_stock: number
  expiry_date: string | null
}
type Comp = { id: string; name: string }
type Kind = 'in' | 'out' | 'adjust'
type Mov = { id: string; medicine_id: string; type: Kind; qty: number; note: string | null; created_at: string }
type Tab = 'overview' | 'in' | 'out' | 'adjust' | 'batch' | 'history' | 'alerts' | 'reports'
type Status = 'expired' | 'out' | 'low' | 'soon' | 'ok'
type Row = Med & { sin: number; sout: number; opening: number; status: Status }
type Modal = null | { t: 'view'; r: Row } | { t: 'del'; r: Row }

const PER = 8
const EMPTY = { medicine_id: '', qty: '', note: '' }
const LABEL: Record<Status, string> = {
  ok: 'In Stock', low: 'Low Stock', out: 'Out of Stock', soon: 'Expiring Soon', expired: 'Expired',
}
const KIND_LABEL: Record<Kind, string> = { in: 'Stock In', out: 'Stock Out', adjust: 'Adjustment' }

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ic" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}
const PILL = 'm10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7ZM8.5 8.5l7 7'
const BOX = 'M21 8 12 3 3 8v8l9 5 9-5V8ZM3 8l9 5 9-5M12 13v8'
const CHECK = 'M22 11.1V12a10 10 0 1 1-5.9-9.1M22 4 12 14l-3-3'
const ALERT = 'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0ZM12 9v4M12 17h.01'
const CAL = 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z'
const EYE = 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z'
const SHIELD = 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10ZM9 12l2 2 4-4'
const TABS: [Tab, string, string][] = [
  ['overview', 'Stock Overview', 'M3 3v18h18M7 15v3M12 9v9M17 5v13'],
  ['in', 'Stock In', 'M12 5v14M5 12h14'],
  ['out', 'Stock Out', 'M5 12h14'],
  ['adjust', 'Stock Adjustment', 'M7 7h13M7 7l3-3M7 7l3 3M17 17H4M17 17l-3-3M17 17l-3 3'],
  ['batch', 'Batch Management', 'm12 2 10 5-10 5L2 7l10-5ZM2 17l10 5 10-5M2 12l10 5 10-5'],
  ['history', 'Stock History', 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2'],
  ['alerts', 'Stock Alerts', 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0'],
  ['reports', 'Stock Reports', 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6ZM14 2v6h6M8 13h8M8 17h8'],
]

const pad = (n: number) => String(n).padStart(2, '0')
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const today = () => new Date().toISOString().slice(0, 10)
const inDays = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10)
const isExpired = (m: Med) => !!m.expiry_date && m.expiry_date < today()
const isSoon = (m: Med) => !!m.expiry_date && m.expiry_date >= today() && m.expiry_date <= inDays(30)
function statusOf(m: Med): Status {
  if (isExpired(m)) return 'expired'
  if (m.stock_qty <= 0) return 'out'
  if (m.stock_qty <= m.min_stock) return 'low'
  if (isSoon(m)) return 'soon'
  return 'ok'
}
function daysLeft(d: string) {
  return Math.ceil((new Date(d).getTime() - new Date(today()).getTime()) / 86400000)
}
const taka = (n: number) => `৳${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
function mmyyyy(d: string | null) {
  if (!d) return '-'
  const [y, m] = d.split('-')
  return `${m}-${y}`
}
const when = (s: string) => new Date(s).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

function Chart({ days }: { days: { label: string; in: number; out: number }[] }) {
  const W = 520, H = 220, L = 44, R = 12, T = 12, B = 30
  const peak = Math.max(4, ...days.map((d) => Math.max(d.in, d.out)))
  const top = Math.ceil(peak / 4) * 4
  const x = (i: number) => L + (i * (W - L - R)) / 6
  const y = (v: number) => T + (H - T - B) * (1 - v / top)
  const line = (k: 'in' | 'out') => days.map((d, i) => `${x(i)},${y(d[k])}`).join(' ')
  const area = (k: 'in' | 'out') => `${x(0)},${y(0)} ${line(k)} ${x(6)},${y(0)}`
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="st-chart" role="img" aria-label="Stock in and stock out for the last 7 days">
      {[0, 1, 2, 3, 4].map((g) => (
        <g key={g}>
          <line x1={L} x2={W - R} y1={y((top / 4) * g)} y2={y((top / 4) * g)} stroke="#e3ebf7" />
          <text x={L - 8} y={y((top / 4) * g) + 4} textAnchor="end" fontSize="11" fill="#5b6b86">{(top / 4) * g}</text>
        </g>
      ))}
      <polygon points={area('in')} fill="#1363d6" opacity="0.12" />
      <polygon points={area('out')} fill="#0f8a57" opacity="0.12" />
      <polyline points={line('in')} fill="none" stroke="#1363d6" strokeWidth="2.5" />
      <polyline points={line('out')} fill="none" stroke="#0f8a57" strokeWidth="2.5" />
      {days.map((d, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(d.in)} r="4" fill="#1363d6" />
          <circle cx={x(i)} cy={y(d.out)} r="4" fill="#0f8a57" />
          <text x={x(i)} y={H - 9} textAnchor="middle" fontSize="11.5" fill="#0f2a5c">{d.label}</text>
        </g>
      ))}
    </svg>
  )
}

export default function StockManagement() {
  const user = useUser()
  const isAdmin = user?.role === 'admin'
  const [meds, setMeds] = useState<Med[]>([])
  const [comps, setComps] = useState<Comp[]>([])
  const [movs, setMovs] = useState<Mov[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<Tab>('overview')
  const [q, setQ] = useState('')
  const [st, setSt] = useState('all')
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState<Modal>(null)
  const [f, setF] = useState(EMPTY)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState('')
    const [wipe, setWipe] = useState<null | { hist: boolean; sales: boolean; text: string }>(null)

  const load = useCallback(async () => {
    const db = createClient()
    const [m, c, v] = await Promise.all([
      db.from('medicines').select('*').order('created_at', { ascending: true }),
      db.from('companies').select('id, name').order('name', { ascending: true }),
      db.from('stock_movements').select('*').order('created_at', { ascending: false }),
    ])
    if (!m.error) setMeds((m.data || []) as Med[])
    if (!c.error) setComps((c.data || []) as Comp[])
    if (!v.error) setMovs((v.data || []) as Mov[])
    setLoading(false)
  }, [])

  useEffect(() => {
    if (user && isAdmin) load()
  }, [user, isAdmin, load])

  const cname = useMemo(() => {
    const o: Record<string, string> = {}
    comps.forEach((c) => { o[c.id] = c.name })
    return o
  }, [comps])
  const mname = useMemo(() => {
    const o: Record<string, string> = {}
    meds.forEach((m) => { o[m.id] = m.name })
    return o
  }, [meds])

  // Opening stock = current - in + out - adjustments
  const rows = useMemo<Row[]>(() => {
    const sin: Record<string, number> = {}, sout: Record<string, number> = {}, adj: Record<string, number> = {}
    movs.forEach((v) => {
      const t = v.type === 'in' ? sin : v.type === 'out' ? sout : adj
      t[v.medicine_id] = (t[v.medicine_id] || 0) + v.qty
    })
    return meds.map((m) => {
      const i = sin[m.id] || 0, o = sout[m.id] || 0, a = adj[m.id] || 0
      return { ...m, sin: i, sout: o, opening: m.stock_qty - i + o - a, status: statusOf(m) }
    })
  }, [meds, movs])

  const days = useMemo(() => {
    const arr = Array.from({ length: 7 }, (_, k) => {
      const d = new Date()
      d.setDate(d.getDate() - (6 - k))
      return { key: ymd(d), label: d.toLocaleDateString('en-US', { weekday: 'short' }), in: 0, out: 0 }
    })
    movs.forEach((v) => {
      const d = arr.find((x) => x.key === ymd(new Date(v.created_at)))
      if (!d) return
      if (v.type === 'in') d.in += v.qty
      if (v.type === 'out') d.out += v.qty
    })
    return arr
  }, [movs])

  const alerts = useMemo(() => {
    const order: Record<Status, number> = { out: 0, expired: 1, low: 2, soon: 3, ok: 4 }
    return rows
      .filter((r) => r.status !== 'ok')
      .sort((a, b) => order[a.status] - order[b.status])
      .map((r) => ({
        r,
        text:
          r.status === 'out' ? 'Out of Stock'
          : r.status === 'low' ? `Only ${r.stock_qty} units left!`
          : r.status === 'expired' ? `Expired on ${mmyyyy(r.expiry_date)}`
          : `Expires in ${daysLeft(r.expiry_date || today())} days`,
      }))
  }, [rows])

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    return rows.filter((r) => {
      if (st !== 'all' && r.status !== st) return false
      if (!s) return true
      return [r.name, r.batch_no, r.company_id ? cname[r.company_id] : ''].some((v) => (v || '').toLowerCase().includes(s))
    })
  }, [rows, q, st, cname])

  const units = rows.reduce((a, r) => a + r.stock_qty, 0)
  const available = rows.filter((r) => r.status !== 'expired').reduce((a, r) => a + r.stock_qty, 0)
  const lowCount = rows.filter((r) => r.status === 'low' || r.status === 'out').length
  const soonCount = rows.filter((r) => r.status === 'soon').length
  const expiredCount = rows.filter((r) => r.status === 'expired').length
  const valueBuy = rows.reduce((a, r) => a + r.stock_qty * r.purchase_price, 0)
  const valueSell = rows.reduce((a, r) => a + r.stock_qty * r.selling_price, 0)
  const pages = Math.max(1, Math.ceil(filtered.length / PER))
  const cur = Math.min(page, pages)
  const shown = filtered.slice((cur - 1) * PER, cur * PER)

  function say(m: string) {
    setToast(m)
    setTimeout(() => setToast(''), 3000)
  }
  function go(t: Tab, id = '') {
    setTab(t)
    setErr('')
    setF({ ...EMPTY, medicine_id: id })
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (tab !== 'in' && tab !== 'out' && tab !== 'adjust') return
    const kind: Kind = tab
    const med = meds.find((m) => m.id === f.medicine_id)
    if (!med) return setErr('Select a medicine first.')
    const n = Math.trunc(Number(f.qty))
    if (!n) return setErr('Enter a quantity.')
    if (kind !== 'adjust' && n < 0) return setErr('Quantity must be above 0.')
    if (kind === 'adjust' && !f.note.trim()) return setErr('Write a reason for the adjustment.')
    const delta = kind === 'out' ? -n : n
    const next = med.stock_qty + delta
    if (next < 0) return setErr(`Only ${med.stock_qty} units of ${med.name} are in stock.`)

    setBusy(true)
    setErr('')
    const db = createClient()
    // only update if stock has not changed since we loaded it
    const up = await db.from('medicines').update({ stock_qty: next }).eq('id', med.id).eq('stock_qty', med.stock_qty).select('id')
    if (up.error) {
      setErr(up.error.message || 'Something went wrong')
    } else if (!up.data || up.data.length === 0) {
      setErr('Stock was changed by someone else. Reloaded, please try again.')
      await load()
    } else {
      const ins = await db.from('stock_movements').insert({ medicine_id: med.id, type: kind, qty: n, note: f.note.trim() || null })
      if (ins.error) setErr(`Stock updated, but history was not saved: ${ins.error.message}`)
      else say(`${KIND_LABEL[kind]} saved for ${med.name}`)
      setF(EMPTY)
      await load()
    }
    setBusy(false)
  }
  async function wipeData(e: React.FormEvent) {
    e.preventDefault()
    if (!wipe || wipe.text !== 'DELETE') return
    setBusy(true)
    setErr('')
    const db = createClient()
    if (wipe.hist) {
      const r = await db.rpc('clear_stock_history')
      if (r.error) { setErr(r.error.message || 'Something went wrong'); setBusy(false); return }
    }
    if (wipe.sales) {
      const r = await db.rpc('clear_sales_data')
      if (r.error) { setErr(r.error.message || 'Something went wrong'); setBusy(false); return }
    }
    say('Data deleted')
    setWipe(null)
    await load()
    setBusy(false)
  }
  async function del(e: React.FormEvent) {
    e.preventDefault()
    if (!modal || modal.t !== 'del') return
    setBusy(true)
    setErr('')
    const { error } = await createClient().from('medicines').delete().eq('id', modal.r.id)
    if (error) setErr(error.message || 'Something went wrong')
    else {
      say('Medicine deleted')
      setModal(null)
      await load()
    }
    setBusy(false)
  }

  if (!user) return null

  const header = (
    <div className="hd">
      <div className="sm-title">
        <span className="sm-badge"><Icon d={BOX} /></span>
        <div>
          <h1>Stock Management</h1>
          <p>Track and manage your medicine stock efficiently.</p>
        </div>
      </div>
      <div className="st-right">
        <div className="sm-crumb">
          <Ic n="home" /><Link href="/dashboard">Dashboard</Link><span>&rsaquo;</span><b>Stock Management</b>
        </div>
      </div>
    </div>
  )

  if (!isAdmin) {
    return (
      <>
        {header}
        <section className="pn sm-panel"><p className="sm-empty">Only admins can open Stock Management.</p></section>
      </>
    )
  }

  const status = (s: Status) => <span className={`mc-st ${s === 'ok' ? 'available' : s}`}><i />{LABEL[s]}</span>

  const movTable = (list: Mov[]) => (
    <div className="sm-scroll">
      <table className="sm-table">
        <thead><tr><th>Date</th><th>Type</th><th>Medicine</th><th>Qty</th><th>Note</th></tr></thead>
        <tbody>
          {list.length === 0 && <tr><td colSpan={5} className="sm-empty">{loading ? 'Loading...' : 'No stock movements yet.'}</td></tr>}
          {list.map((v) => (
            <tr key={v.id}>
              <td>{when(v.created_at)}</td>
              <td><span className={`st-type ${v.type}`}>{KIND_LABEL[v.type]}</span></td>
              <td><b>{mname[v.medicine_id] || 'Deleted medicine'}</b></td>
              <td>{v.type === 'adjust' && v.qty > 0 ? `+${v.qty}` : v.qty}</td>
              <td>{v.note || '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )

  const alertBox = (list: typeof alerts) =>
    list.map(({ r, text }) => (
      <div key={r.id} className={`st-al ${r.status === 'soon' ? 'amber' : 'red'}`}>
        <div><b>{r.name}</b><small>{text}</small></div>
        {status(r.status)}
      </div>
    ))

  return (
    <>
      {header}

      <div className="cards">
        <div className="cd b"><span className="cd-ic"><Icon d={BOX} /></span><div><h4>Total Stock Units</h4><strong>{units.toLocaleString()}</strong><small>{rows.length} medicines</small></div></div>
        <div className="cd g"><span className="cd-ic"><Icon d={CHECK} /></span><div><h4>Available Stock</h4><strong>{available.toLocaleString()}</strong><small>Not expired</small></div></div>
        <div className="cd am click" onClick={() => { go('overview'); setSt('low'); setPage(1) }} title="Show low stock medicines"><span className="cd-ic"><Icon d={ALERT} /></span><div><h4>Low Stock Medicines</h4><strong>{lowCount}</strong><small>Click to view list</small></div></div>
        <div className="cd rd click" onClick={() => { go('overview'); setSt('soon'); setPage(1) }} title="Show expiring soon medicines"><span className="cd-ic"><Icon d={CAL} /></span><div><h4>Expiring Soon</h4><strong>{soonCount}</strong><small>Within 30 days. Click to view</small></div></div>
      </div>

      <div className="mc-tabs st-tabs">
        {TABS.map(([v, l, d]) => (
          <button key={v} className={`t-${v}${tab === v ? ' on' : ''}`} onClick={() => go(v)}><Icon d={d} />{l}</button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="st-two">
          <section className="pn st-card">
<div className="st-head">
              <h3>Stock Overview</h3>
              <div className="st-hr">
                <span className="st-note">Last 7 Days</span>
                <button type="button" className="st-del" onClick={() => { setErr(''); setWipe({ hist: true, sales: false, text: '' }) }}><Ic n="trash" />Delete</button>
              </div>
            </div>            <div className="st-leg"><span><i className="in" />Stock In</span><span><i className="out" />Stock Out</span></div>
            <Chart days={days} />
          </section>
          <section className="pn st-card">
            <div className="st-head">
              <h3>Stock Alerts</h3>
              <button className="st-link" onClick={() => go('alerts')}>View All</button>
            </div>
            <div className="st-als">
              {alerts.length === 0 && <p className="st-note">No alerts. Every medicine is in stock and in date.</p>}
              {alertBox(alerts.slice(0, 3))}
            </div>
          </section>
        </div>
      )}

      {(tab === 'in' || tab === 'out' || tab === 'adjust') && (
        <>
          <form className="pn st-card st-form" onSubmit={save}>
            <h3>{KIND_LABEL[tab]}</h3>
            <div className="mc-grid">
              <label className="full">Medicine
                <select required value={f.medicine_id} onChange={(e) => setF({ ...f, medicine_id: e.target.value })}>
                  <option value="">Select medicine</option>
                  {rows.map((r) => <option key={r.id} value={r.id}>{r.name} - Batch {r.batch_no || 'N/A'} (stock {r.stock_qty})</option>)}
                </select>
              </label>
              <label>{tab === 'adjust' ? 'Adjustment (use - to reduce)' : 'Quantity'}
                <input type="number" step="1" min={tab === 'adjust' ? undefined : 1} required value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} placeholder={tab === 'adjust' ? 'e.g. -5 or 10' : '0'} />
              </label>
              <label>{tab === 'adjust' ? 'Reason' : 'Note (optional)'}
                <input required={tab === 'adjust'} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder={tab === 'adjust' ? 'e.g. damaged, counting mistake' : 'e.g. supplier invoice no.'} />
              </label>
            </div>
            {err && <p className="sm-err" role="alert">{err}</p>}
            <div className="sm-btns">
              <button type="submit" className="sm-save" disabled={busy}>{busy ? 'Please wait...' : `Save ${KIND_LABEL[tab].toLowerCase()}`}</button>
            </div>
          </form>
          <section className="pn sm-panel st-gap">
            <div className="st-head st-pad"><h3>Recent {KIND_LABEL[tab]}</h3></div>
            {movTable(movs.filter((v) => v.type === tab).slice(0, 8))}
          </section>
        </>
      )}

      {tab === 'batch' && (
        <section className="pn sm-panel st-gap">
          <div className="st-head st-pad"><h3>Batch Management</h3><span className="st-note">Earliest expiry first</span></div>
          <div className="sm-scroll">
            <table className="sm-table">
              <thead><tr><th>Batch No</th><th>Medicine</th><th>Company</th><th>Current Stock</th><th>Expiry Date</th><th>Days Left</th><th>Status</th></tr></thead>
              <tbody>
                {rows.length === 0 && <tr><td colSpan={7} className="sm-empty">{loading ? 'Loading...' : 'No medicines yet.'}</td></tr>}
                {[...rows].sort((a, b) => (a.expiry_date || '9999').localeCompare(b.expiry_date || '9999')).map((r) => (
                  <tr key={r.id}>
                    <td>{r.batch_no || '-'}</td><td><b>{r.name}</b></td>
                    <td>{r.company_id ? cname[r.company_id] || '-' : '-'}</td>
                    <td>{r.stock_qty}</td><td>{mmyyyy(r.expiry_date)}</td>
                    <td>{r.expiry_date ? daysLeft(r.expiry_date) : '-'}</td>
                    <td>{status(r.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'history' && (
        <section className="pn sm-panel st-gap">
          <div className="st-head st-pad"><h3>Stock History</h3></div>
          {movTable(movs.slice(0, 100))}
        </section>
      )}

      {tab === 'alerts' && (
        <section className="pn st-card st-gap">
          <h3>Stock Alerts</h3>
          <div className="st-als">
            {alerts.length === 0 && <p className="st-note">No alerts. Every medicine is in stock and in date.</p>}
            {alertBox(alerts)}
          </div>
        </section>
      )}

      {tab === 'reports' && (
  <section className="pn st-card st-gap st-print">
<div className="st-printlogo"><img src="/logo-wide.png" alt="Pharmacy Management Software" /></div>
    <div className="st-head"><h3>Stock Report</h3><button className="sm-add st-noprint" onClick={() => window.print()}>Print report</button></div>
    <p className="st-printdate">Pharmacy Management Software | Printed {new Date().toLocaleString('en-GB')}</p>
          <div className="st-rep">
            {[
              ['Total medicines', String(rows.length)],
              ['Total stock units', units.toLocaleString()],
              ['Stock value (purchase)', taka(valueBuy)],
              ['Stock value (selling)', taka(valueSell)],
              ['Low or out of stock', String(lowCount)],
              ['Expiring within 30 days', String(soonCount)],
              ['Expired', String(expiredCount)],
            ].map(([k, v]) => (
              <div key={k} className="st-box"><small>{k}</small><strong>{v}</strong></div>
            ))}
          </div>
        </section>
      )}

      {(tab === 'overview') && (
        <section className="pn sm-panel st-gap">
          <div className="sm-bar mc-filters st-listbar">
            <h3 className="st-h">Medicine Stock List</h3>
            <div className="sm-search mc-grow">
              <Ic n="search" />
              <input placeholder="Search medicine..." value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} aria-label="Search medicines" />
            </div>
            <div className="sm-tools">
              <select value={st} onChange={(e) => { setSt(e.target.value); setPage(1) }} aria-label="Filter by status">
                <option value="all">All Status</option>
                <option value="ok">In Stock</option>
                <option value="low">Low Stock</option>
                <option value="out">Out of Stock</option>
                <option value="soon">Expiring Soon</option>
                <option value="expired">Expired</option>
              </select>
            </div>
            <button className="sm-add cp-addbtn" onClick={() => go('in')}><Ic n="plus" />Add Stock</button>
          </div>

          <div className="sm-scroll">
            <table className="sm-table mc-table st-table">
              <thead>
                <tr>
                  <th>#</th><th>Image</th><th>Medicine Name</th><th>Company</th><th>Batch No</th><th>Opening Stock</th>
                  <th>Stock In</th><th>Stock Out</th><th>Current Stock</th><th>Min Stock</th><th>Expiry Date</th><th>Status</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {shown.length === 0 && (
                  <tr><td colSpan={13} className="sm-empty">{loading ? 'Loading...' : rows.length === 0 ? 'No medicines yet. Add medicines in Medicine Management first.' : 'No medicines match your search.'}</td></tr>
                )}
                {shown.map((r, i) => (
                  <tr key={r.id}>
                    <td>{(cur - 1) * PER + i + 1}</td>
                    <td><span className="st-img"><Icon d={PILL} /></span></td>
                    <td><b>{r.name}</b></td>
                    <td>{r.company_id ? cname[r.company_id] || '-' : '-'}</td>
                    <td>{r.batch_no || '-'}</td>
                    <td>{r.opening}</td>
                    <td>{r.sin}</td>
                    <td>{r.sout}</td>
                    <td><b className="st-cur">{r.stock_qty}</b></td>
                    <td>{r.min_stock}</td>
                    <td>{mmyyyy(r.expiry_date)}</td>
                    <td>{status(r.status)}</td>
                    <td>
                      <div className="sm-acts">
                        <button className="sm-ib" title="View" aria-label="View" onClick={() => { setErr(''); setModal({ t: 'view', r }) }}><Icon d={EYE} /></button>
                        <button className="sm-ib" title="Adjust stock" aria-label="Adjust stock" onClick={() => go('adjust', r.id)}><Ic n="edit" /></button>
                        <button className="sm-ib del" title="Delete" aria-label="Delete" onClick={() => { setErr(''); setModal({ t: 'del', r }) }}><Ic n="trash" /></button>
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
      )}

      <div className="ft">
        <span>&copy; 2026 Pharmacy Management Software | University Project</span>
        <span>Healthier Community &bull; Brighter Tomorrow</span>
      </div>

      {modal && (
        <div className="sm-ov" onClick={() => setModal(null)}>
          <form className="sm-modal mc-modal" onClick={(e) => e.stopPropagation()} onSubmit={del}>
            <button type="button" className="sm-x" aria-label="Close" onClick={() => setModal(null)}><Ic n="x" /></button>
            <h2>{modal.t === 'view' ? 'Stock Details' : 'Delete Medicine'}</h2>
            {modal.t === 'view' ? (
              <div className="st-dl">
                {[
                  ['Medicine', modal.r.name], ['Company', modal.r.company_id ? cname[modal.r.company_id] || '-' : '-'],
                  ['Batch No', modal.r.batch_no || '-'], ['Opening stock', modal.r.opening], ['Stock in', modal.r.sin],
                  ['Stock out', modal.r.sout], ['Current stock', modal.r.stock_qty], ['Min stock', modal.r.min_stock],
                  ['Expiry', mmyyyy(modal.r.expiry_date)], ['Stock value', taka(modal.r.stock_qty * modal.r.purchase_price)],
                ].map(([k, v]) => <div key={String(k)}><span>{k}</span><b>{v}</b></div>)}
              </div>
            ) : (
              <p className="sm-note">Delete <b>{modal.r.name}</b> and its stock history? This cannot be undone.</p>
            )}
            {err && <p className="sm-err" role="alert">{err}</p>}
            <div className="sm-btns">
              <button type="button" className="sm-cancel" onClick={() => setModal(null)}>{modal.t === 'view' ? 'Close' : 'Cancel'}</button>
              {modal.t === 'del' && <button type="submit" className="sm-save danger" disabled={busy}>{busy ? 'Please wait...' : 'Delete'}</button>}
            </div>
          </form>
        </div>
      )}
      {wipe && (
        <div className="sm-ov" onClick={() => setWipe(null)}>
          <form className="sm-modal" onClick={(e) => e.stopPropagation()} onSubmit={wipeData}>
            <button type="button" className="sm-x" aria-label="Close" onClick={() => setWipe(null)}><Ic n="x" /></button>
            <h2>Delete data</h2>
            <p className="sm-note">Choose what to delete. This cannot be undone. Medicine stock numbers are not changed.</p>
            <label className="st-chk">
              <input type="checkbox" checked={wipe.hist} onChange={(e) => setWipe({ ...wipe, hist: e.target.checked })} />
              <span><b>Stock history</b> (Stock In, Stock Out, Adjustments and the chart)</span>
            </label>
            <label className="st-chk">
              <input type="checkbox" checked={wipe.sales} onChange={(e) => setWipe({ ...wipe, sales: e.target.checked })} />
              <span><b>Sales data</b> (all bills, sales history and profit)</span>
            </label>
            <label>Type <b>DELETE</b> to confirm
              <input value={wipe.text} onChange={(e) => setWipe({ ...wipe, text: e.target.value })} placeholder="DELETE" />
            </label>
            {err && <p className="sm-err" role="alert">{err}</p>}
            <div className="sm-btns">
              <button type="button" className="sm-cancel" onClick={() => setWipe(null)}>Cancel</button>
              <button type="submit" className="sm-save danger" disabled={busy || wipe.text !== 'DELETE' || (!wipe.hist && !wipe.sales)}>{busy ? 'Please wait...' : 'Delete'}</button>
            </div>
          </form>
        </div>
      )}
      {toast && <div className="sm-toast" role="status">{toast}</div>}
    </>
  )
}