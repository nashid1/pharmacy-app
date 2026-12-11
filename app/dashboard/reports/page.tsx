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
import './reports.css'

type Sale = { id: string; invoice_no: string; salesman_name: string | null; customer_name: string | null; customer_phone: string | null; total: number; created_at: string }
type Cost = { sale_id: string; profit: number }
type It = { sale_id: string; medicine_id: string; qty: number; total: number }
type Mov = { id: string; medicine_id: string; type: 'in' | 'out' | 'adjust'; qty: number; created_at: string }
type Med = { id: string; name: string; category: string }

const tkFont = Hind_Siliguri({ subsets: ['bengali', 'latin'], weight: ['500', '600', '700'], variable: '--tk-font' })
const TZ = 'Asia/Dhaka'
const ymd = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: TZ })
const money = (n: number) => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const taka = (n: number) => <span className="tk"><i>৳</i>{money(n)}</span>
const timeOf = (s: string) => {
  const d = new Date(s)
  const t = d.toLocaleTimeString('en-US', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: true })
  return ymd(d) === ymd(new Date()) ? t : `${d.toLocaleDateString('en-GB', { timeZone: TZ, day: '2-digit', month: 'short' })}, ${t}`
}
const addDay = (s: string) => {
  const d = new Date(s + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ic" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}
const CHART = 'M3 3v18h18M7 15v3M12 9v9M17 5v13'
const CART = 'M6 6h15l-1.5 9h-12ZM6 6 5 3H2M9 20h.01M18 20h.01'
const MONEY = 'M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6'
const USERS = 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8'
const TREND = 'M3 17l6-6 4 4 8-8M14 7h7v7'
const CAL = 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z'
const TROPHY = 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4ZM7 4H4v2a3 3 0 0 0 3 3M17 4h3v2a3 3 0 0 1-3 3'
const PIE = 'M21.21 15.89A10 10 0 1 1 8 2.83M22 12A10 10 0 0 0 12 2v10z'
const CLOCK = 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2'
const REFRESH = 'M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5'

const CAT_COLOR: Record<string, string> = {
  Tablet: '#1363d6', Capsule: '#18a96b', Syrup: '#f59e0b', Injection: '#7c3aed', Cream: '#0f9d9a', Other: '#64748b',
}
const BAR_COLOR = ['#1363d6', '#18a96b', '#f59e0b', '#a855f7', '#38bdf8']

async function fetchAll<T>(table: string, cols: string, order?: string): Promise<T[] | null> {
  const db = createClient()
  const out: T[] = []
  for (let i = 0; i < 40; i++) {
    const base = db.from(table).select(cols)
    const r = await (order ? base.order(order, { ascending: false }) : base).range(i * 1000, i * 1000 + 999)
    if (r.error) return null
    const d = (r.data || []) as unknown as T[]
    out.push(...d)
    if (d.length < 1000) break
  }
  return out
}

export default function Reports() {
  const user = useUser()
  const isAdmin = user?.role === 'admin'
  const today = ymd(new Date())
  const [sales, setSales] = useState<Sale[]>([])
  const [costs, setCosts] = useState<Record<string, number>>({})
  const [items, setItems] = useState<It[] | null>([])
  const [movs, setMovs] = useState<Mov[]>([])
  const [meds, setMeds] = useState<Record<string, Med>>({})
  const [loading, setLoading] = useState(true)
  const [from, setFrom] = useState(today.slice(0, 8) + '01')
  const [to, setTo] = useState(today)
  const [man, setMan] = useState('all')

  const load = useCallback(async () => {
    setLoading(true)
    const [s, c, it, mv, md] = await Promise.all([
      fetchAll<Sale>('sales', 'id, invoice_no, salesman_name, customer_name, customer_phone, total, created_at', 'created_at'),
      fetchAll<Cost>('sale_costs', 'sale_id, profit'),
      fetchAll<Record<string, unknown>>('sale_items', '*'),
      fetchAll<Mov>('stock_movements', 'id, medicine_id, type, qty, created_at', 'created_at'),
      fetchAll<Med>('medicines', 'id, name, category'),
    ])
    setSales((s || []).map((x) => ({ ...x, total: Number(x.total) })))
    const co: Record<string, number> = {}
    ;(c || []).forEach((r) => { co[r.sale_id] = Number(r.profit) })
    setCosts(co)
    if (it === null) setItems(null)
    else {
      const g = (o: Record<string, unknown>, ...k: string[]) => {
        for (const x of k) if (o[x] !== undefined && o[x] !== null) return o[x]
        return undefined
      }
      setItems(it.map((o) => {
        const qty = Number(g(o, 'qty', 'quantity') ?? 0)
        const price = Number(g(o, 'unit_price', 'price', 'selling_price') ?? 0)
        return {
          sale_id: String(g(o, 'sale_id') ?? ''),
          medicine_id: String(g(o, 'medicine_id') ?? ''),
          qty,
          total: Number(g(o, 'line_total', 'total', 'amount') ?? qty * price),
        }
      }))
    }
    setMovs(mv || [])
    const mo: Record<string, Med> = {}
    ;(md || []).forEach((m) => { mo[m.id] = m })
    setMeds(mo)
    setLoading(false)
  }, [])

  useEffect(() => {
    if (user && isAdmin) load()
  }, [user, isAdmin, load])

  const salesmen = useMemo(() => Array.from(new Set(sales.map((r) => r.salesman_name || 'Unknown'))).sort(), [sales])

  const base = useMemo(
    () =>
      sales.filter((r) => {
        const d = ymd(new Date(r.created_at))
        if (from && d < from) return false
        if (to && d > to) return false
        if (man !== 'all' && (r.salesman_name || 'Unknown') !== man) return false
        return true
      }),
    [sales, from, to, man]
  )

  const revenue = base.reduce((a, r) => a + r.total, 0)
  const profit = base.reduce((a, r) => a + (costs[r.id] || 0), 0)
  const customers = new Set(base.map((r) => (r.customer_phone || r.customer_name || '').trim().toLowerCase()).filter(Boolean)).size

  // sales + profit per day (or per month for long ranges)
  const buckets = useMemo(() => {
    const first = from || (sales.length ? ymd(new Date(sales[sales.length - 1].created_at)) : today)
    const last = to || today
    const span = Math.max(1, Math.round((new Date(last).getTime() - new Date(first).getTime()) / 86400000) + 1)
    const monthly = span > 62
    const map = new Map<string, { sales: number; profit: number }>()
    let d = first
    for (let i = 0; i < 800 && d <= last; i++) {
      const k = monthly ? d.slice(0, 7) : d
      if (!map.has(k)) map.set(k, { sales: 0, profit: 0 })
      d = addDay(d)
    }
    base.forEach((r) => {
      const day = ymd(new Date(r.created_at))
      const k = monthly ? day.slice(0, 7) : day
      const b = map.get(k)
      if (b) { b.sales += r.total; b.profit += costs[r.id] || 0 }
    })
    return Array.from(map.entries()).map(([k, v]) => ({
      label: monthly
        ? new Date(k + '-01T00:00:00Z').toLocaleDateString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' })
        : new Date(k + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
      ...v,
    }))
  }, [base, costs, from, to, sales, today])

  const ids = useMemo(() => new Set(base.map((r) => r.id)), [base])
  const inRange = useMemo(() => (items || []).filter((i) => ids.has(i.sale_id)), [items, ids])

  const top = useMemo(() => {
    const o: Record<string, number> = {}
    inRange.forEach((i) => { o[i.medicine_id] = (o[i.medicine_id] || 0) + i.qty })
    const all = Object.values(o).reduce((a, b) => a + b, 0)
    return Object.entries(o)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id, qty]) => ({ name: meds[id]?.name || 'Deleted medicine', qty, pct: all ? (qty / all) * 100 : 0 }))
  }, [inRange, meds])

  const cats = useMemo(() => {
    const o: Record<string, number> = {}
    inRange.forEach((i) => {
      const c = meds[i.medicine_id]?.category || 'Other'
      o[c] = (o[c] || 0) + (i.total > 0 ? i.total : i.qty)
    })
    const all = Object.values(o).reduce((a, b) => a + b, 0)
    return Object.entries(o).sort((a, b) => b[1] - a[1]).map(([name, v]) => ({ name, pct: all ? (v / all) * 100 : 0 }))
  }, [inRange, meds])

  const pieBg = useMemo(() => {
    if (cats.length === 0) return '#e3ebf7'
    let acc = 0
    return `conic-gradient(${cats.map((c) => {
      const s = acc
      acc += c.pct
      return `${CAT_COLOR[c.name] || '#64748b'} ${s}% ${acc}%`
    }).join(',')})`
  }, [cats])

  const recent = useMemo(() => {
    const a = sales.slice(0, 8).map((s) => ({
      t: s.created_at, color: '#18a96b', text: `Sale: ${s.invoice_no} - ৳${money(s.total)}`,
    }))
    const b = movs.slice(0, 8).map((m) => ({
      t: m.created_at,
      color: m.type === 'in' ? '#1363d6' : m.type === 'out' ? '#e5484d' : '#f59e0b',
      text: `${m.type === 'in' ? 'New Stock' : m.type === 'out' ? 'Stock Out' : 'Adjustment'}: ${meds[m.medicine_id]?.name || 'Medicine'} (${m.qty} units)`,
    }))
    return [...a, ...b].sort((x, y) => (x.t < y.t ? 1 : -1)).slice(0, 8)
  }, [sales, movs, meds])

  if (!user) return null

  const header = (
    <div className="hd">
      <div className="sm-title">
        <span className="sm-badge"><Icon d={CHART} /></span>
        <div>
          <h1>Reports &amp; Analytics</h1>
          <p>Get insights and make better decisions.</p>
        </div>
      </div>
      <div className="sm-crumb">
        <Ic n="home" /><Link href="/dashboard">Dashboard</Link><span>&rsaquo;</span><b>Reports &amp; Analytics</b>
      </div>
    </div>
  )

  if (!isAdmin) {
    return (
      <>
        {header}
        <section className="pn sm-panel"><p className="sm-empty">Only admins can open Reports &amp; Analytics.</p></section>
      </>
    )
  }

  // chart geometry
  const W = 720, H = 270, L = 52, R = 16, T = 14, B = 34
  const peak = Math.max(4, ...buckets.map((b) => Math.max(b.sales, b.profit)))
  const mag = Math.pow(10, Math.floor(Math.log10(peak)))
  const top4 = Math.ceil(peak / mag / 4) * mag * 4
  const n = buckets.length || 1
  const slot = (W - L - R) / n
  const x = (i: number) => L + slot * i + slot / 2
  const y = (v: number) => T + (H - T - B) * (1 - v / top4)
  const step = Math.ceil(n / 8)
  const short = (v: number) => (v >= 100000 ? `${Math.round(v / 1000) / 100}L` : v >= 1000 ? `${Math.round(v / 100) / 10}k` : String(Math.round(v)))

  return (
    <div className={`hs-page ${tkFont.variable}`} style={{ display: 'contents' }}>
      {header}

      <div className="cards">
        <div className="cd b"><span className="cd-ic"><Icon d={CART} /></span><div><h4>Total Sales</h4><strong>{base.length}</strong><small>Bills</small></div></div>
        <div className="cd g"><span className="cd-ic"><Icon d={MONEY} /></span><div><h4>Total Revenue</h4><strong>{taka(revenue)}</strong><small>Total sell amount</small></div></div>
        <div className="cd am"><span className="cd-ic"><Icon d={USERS} /></span><div><h4>Total Customers</h4><strong>{customers}</strong><small>Unique customers</small></div></div>
        <div className="cd v"><span className="cd-ic"><Icon d={TREND} /></span><div><h4>Total Profit</h4><strong>{taka(profit)}</strong><small>Earned</small></div></div>
      </div>

      <section className="pn hs-gap">
        <div className="hs-bar">
          <label className="hs-fb"><Icon d={CAL} /><span>From</span>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="hs-fb"><Icon d={CAL} /><span>To</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
          <label className="hs-fb"><Icon d={USERS} /><span>Salesman</span>
            <select value={man} onChange={(e) => setMan(e.target.value)}>
              <option value="all">All Salesmen</option>
              {salesmen.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <span className="rp-spacer" />
          <button className="hs-btn" onClick={load} disabled={loading}><Icon d={REFRESH} />{loading ? 'Loading...' : 'Refresh'}</button>
        </div>
      </section>

      <div className="rp-two hs-gap">
        <section className="pn rp-card">
          <div className="rp-head">
            <h3><Icon d={CHART} />Sales Overview</h3>
            <div className="rp-leg"><span><i className="a" />Sales</span><span><i className="b" />Profit</span></div>
          </div>
          <svg viewBox={`0 0 ${W} ${H}`} className="rp-chart" role="img" aria-label="Sales and profit over time">
            {[0, 1, 2, 3, 4].map((g) => (
              <g key={g}>
                <line x1={L} x2={W - R} y1={y((top4 / 4) * g)} y2={y((top4 / 4) * g)} stroke="#e3ebf7" />
                <text x={L - 8} y={y((top4 / 4) * g) + 4} textAnchor="end" fontSize="11" fill="#5b6b86">{short((top4 / 4) * g)}</text>
              </g>
            ))}
            {buckets.map((b, i) => {
              const bw = Math.min(26, slot * 0.62)
              return (
                <g key={i}>
                  <rect x={x(i) - bw / 2} y={y(b.sales)} width={bw} height={Math.max(0, y(0) - y(b.sales))} rx="3" fill="#1363d6" opacity="0.9">
                    <title>{`${b.label}: sales ৳${money(b.sales)}, profit ৳${money(b.profit)}`}</title>
                  </rect>
                  {i % step === 0 && <text x={x(i)} y={H - 10} textAnchor="middle" fontSize="11" fill="#0f2a5c">{b.label}</text>}
                </g>
              )
            })}
            <polyline points={buckets.map((b, i) => `${x(i)},${y(b.profit)}`).join(' ')} fill="none" stroke="#18a96b" strokeWidth="2.5" />
            {buckets.length <= 31 && buckets.map((b, i) => <circle key={i} cx={x(i)} cy={y(b.profit)} r="3.5" fill="#18a96b" />)}
          </svg>
          {base.length === 0 && <p className="rp-empty">{loading ? 'Loading...' : 'No sales in this range.'}</p>}
        </section>

        <section className="pn rp-card">
          <div className="rp-head"><h3><Icon d={TROPHY} />Top Selling Medicines</h3></div>
          {items === null && <p className="rp-empty">Item details are not available.</p>}
          {items !== null && top.length === 0 && <p className="rp-empty">{loading ? 'Loading...' : 'No medicines sold in this range.'}</p>}
          <div className="rp-top">
            {top.map((t, i) => (
              <div key={t.name + i} className="rp-trow">
                <span className="rp-n">{i + 1}</span>
                <b>{t.name}</b>
                <div className="rp-track"><i style={{ width: `${Math.max(3, t.pct)}%`, background: BAR_COLOR[i % BAR_COLOR.length] }} /></div>
                <span className="rp-p">{t.pct.toFixed(1)}%</span>
                <span className="rp-q">{t.qty} pcs</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="rp-two b hs-gap">
        <section className="pn rp-card">
          <div className="rp-head"><h3><Icon d={PIE} />Sales by Category</h3></div>
          {cats.length === 0 ? (
            <p className="rp-empty">{items === null ? 'Item details are not available.' : loading ? 'Loading...' : 'No sales in this range.'}</p>
          ) : (
            <div className="rp-pie">
              <div className="rp-circle" style={{ background: pieBg }} role="img" aria-label="Sales by category" />
              <div className="rp-cats">
                {cats.map((c) => (
                  <div key={c.name}><i style={{ background: CAT_COLOR[c.name] || '#64748b' }} /><span>{c.name}</span><b>{c.pct.toFixed(1)}%</b></div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="pn rp-card">
          <div className="rp-head"><h3><Icon d={CLOCK} />Recent Activities</h3></div>
          {recent.length === 0 && <p className="rp-empty">{loading ? 'Loading...' : 'No activity yet.'}</p>}
          <div className="rp-act">
            {recent.map((a, i) => (
              <div key={i}><i style={{ background: a.color }} /><span>{a.text}</span><small>{timeOf(a.t)}</small></div>
            ))}
          </div>
        </section>
      </div>

      <div className="ft">
        <span>&copy; 2026 Pharmacy Management Software | University Project</span>
        <span>Healthier Community &bull; Brighter Tomorrow</span>
      </div>
    </div>
  )
}
