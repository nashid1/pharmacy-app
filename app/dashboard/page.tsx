'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Hind_Siliguri } from 'next/font/google'
import { createClient } from '../../utils/supabase/client'
import { useUser } from './user-context'
import './live.css'

type Med = { id: string; name: string; company_id: string | null; batch_no: string | null; stock_qty: number; min_stock: number; expiry_date: string | null; created_at: string }
type Sale = { id: string; invoice_no: string; total: number; created_at: string }
type St = 'expired' | 'out' | 'low' | 'soon' | 'ok'

const tkFont = Hind_Siliguri({ subsets: ['bengali', 'latin'], weight: ['500', '600', '700'], variable: '--tk-font' })
const TZ = 'Asia/Dhaka'
const ymd = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: TZ })
const money = (n: number) => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const taka = (n: number) => <span className="tk"><i>৳</i>{money(n)}</span>
const shortDate = (s: string) =>
  `${new Date(s).toLocaleDateString('en-GB', { timeZone: TZ, day: '2-digit', month: 'short' })}, ${new Date(s).toLocaleTimeString('en-US', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: true })}`
const mmyyyy = (d: string | null) => (d ? `${d.split('-')[1]} ${d.split('-')[0]}` : '-')
const LABEL: Record<St, string> = { ok: 'Normal', low: 'Low Stock', out: 'Out of Stock', soon: 'Near Expiry', expired: 'Expired' }

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ic" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}
const PILL = 'm10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7ZM8.5 8.5l7 7'
const MONEY = 'M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6'
const BOX = 'M21 8 12 3 3 8v8l9 5 9-5V8ZM3 8l9 5 9-5M12 13v8'
const CAL = 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z'
const CART = 'M6 6h15l-1.5 9h-12ZM6 6 5 3H2M9 20h.01M18 20h.01'
const BARS = 'M3 3v18h18M7 15v3M12 9v9M17 5v13'
const BELL = 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0'
const ALERT = 'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0ZM12 9v4M12 17h.01'
const BUILD = 'M4 21V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v17M14 9h5a1 1 0 0 1 1 1v11M2 21h20M8 7h2M8 11h2M8 15h2'
const FILE = 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6ZM14 2v6h6M8 13h8M8 17h8'
const USERS = 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8'
const CLOCK = 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2'

async function fetchAll<T>(table: string, cols: string): Promise<T[] | null> {
  const db = createClient()
  const out: T[] = []
  for (let i = 0; i < 60; i++) {
    const r = await db.from(table).select(cols).range(i * 1000, i * 1000 + 999)
    if (r.error) return null
    const d = (r.data || []) as unknown as T[]
    out.push(...d)
    if (d.length < 1000) break
  }
  return out
}

export default function Dashboard() {
  const user = useUser()
  const router = useRouter()
  const isAdmin = user?.role === 'admin'
  const [meds, setMeds] = useState<Med[]>([])
  const [comps, setComps] = useState<Record<string, string>>({})
  const [week, setWeek] = useState<Sale[]>([])
  const [recent, setRecent] = useState<Sale[]>([])
  const [costs, setCosts] = useState<Record<string, number>>({})
  const [sold, setSold] = useState<number | null>(0)
  const [loading, setLoading] = useState(true)
  const [now, setNow] = useState(new Date())

  const load = useCallback(async () => {
    const db = createClient()
    const since = new Date(Date.now() - 9 * 86400000).toISOString()
    const [m, c, w, r] = await Promise.all([
      fetchAll<Med>('medicines', 'id, name, company_id, batch_no, stock_qty, min_stock, expiry_date, created_at'),
      db.from('companies').select('id, name'),
      db.from('sales').select('id, invoice_no, total, created_at').gte('created_at', since).order('created_at', { ascending: false }).limit(1000),
      db.from('sales').select('id, invoice_no, total, created_at').order('created_at', { ascending: false }).limit(5),
    ])
    setMeds(m || [])
    const co: Record<string, string> = {}
    ;(c.data || []).forEach((x: { id: string; name: string }) => { co[x.id] = x.name })
    setComps(co)
    const ws = ((w.data || []) as Sale[]).map((x) => ({ ...x, total: Number(x.total) }))
    setWeek(ws)
    setRecent(((r.data || []) as Sale[]).map((x) => ({ ...x, total: Number(x.total) })))

    if (isAdmin) {
      const k = await fetchAll<{ sale_id: string; profit: number }>('sale_costs', 'sale_id, profit')
      const o: Record<string, number> = {}
      ;(k || []).forEach((x) => { o[x.sale_id] = Number(x.profit) })
      setCosts(o)
    }

    const today = ymd(new Date())
    const ids = ws.filter((x) => ymd(new Date(x.created_at)) === today).map((x) => x.id)
    if (ids.length === 0) setSold(0)
    else {
      const it = await db.from('sale_items').select('*').in('sale_id', ids)
      if (it.error) setSold(null)
      else setSold((it.data || []).reduce((a: number, o: Record<string, unknown>) => a + Number(o.qty ?? o.quantity ?? 0), 0))
    }
    setLoading(false)
  }, [isAdmin])

  useEffect(() => {
    if (user) load()
  }, [user, load])

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(t)
  }, [])

  const today = ymd(now)
  const yesterday = ymd(new Date(now.getTime() - 86400000))
  const dayTotal = (d: string) => week.filter((x) => ymd(new Date(x.created_at)) === d).reduce((a, x) => a + x.total, 0)
  const dayProfit = (d: string) => week.filter((x) => ymd(new Date(x.created_at)) === d).reduce((a, x) => a + (costs[x.id] || 0), 0)
  const todaySales = dayTotal(today)
  const ySales = dayTotal(yesterday)
  const change = ySales > 0 ? Math.round(((todaySales - ySales) / ySales) * 100) : null
  const todayProfit = dayProfit(today)

  const statusOf = (m: Med): St => {
    if (m.expiry_date && m.expiry_date < today) return 'expired'
    if (m.stock_qty <= 0) return 'out'
    if (m.stock_qty <= m.min_stock) return 'low'
    if (m.expiry_date && m.expiry_date <= ymd(new Date(now.getTime() + 30 * 86400000))) return 'soon'
    return 'ok'
  }
  const rows = useMemo(() => meds.map((m) => ({ m, s: statusOf(m) })), [meds, today]) // eslint-disable-line react-hooks/exhaustive-deps
  const lowCount = rows.filter((r) => r.s === 'low' || r.s === 'out').length
  const soonCount = rows.filter((r) => r.s === 'soon').length
  const expiredCount = rows.filter((r) => r.s === 'expired').length
  const newThisWeek = meds.filter((m) => m.created_at >= new Date(now.getTime() - 7 * 86400000).toISOString()).length
  const stockList = useMemo(() => {
    const rank: Record<St, number> = { expired: 0, out: 1, low: 2, soon: 3, ok: 4 }
    return [...rows].sort((a, b) => rank[a.s] - rank[b.s] || (a.m.expiry_date || '9').localeCompare(b.m.expiry_date || '9')).slice(0, 5)
  }, [rows])

  const days = useMemo(
    () =>
      Array.from({ length: 7 }, (_, k) => {
        const d = new Date(now.getTime() - (6 - k) * 86400000)
        const key = ymd(d)
        return { label: d.toLocaleDateString('en-GB', { timeZone: TZ, day: 'numeric', month: 'short' }), sales: dayTotal(key), profit: dayProfit(key) }
      }),
    [week, costs, today] // eslint-disable-line react-hooks/exhaustive-deps
  )

  if (!user) return null

  // chart
  const W = 560, H = 250, L = 52, R = 14, T = 12, B = 30
  const peak = Math.max(4, ...days.map((d) => Math.max(d.sales, isAdmin ? d.profit : 0)))
  const mag = Math.pow(10, Math.floor(Math.log10(peak)))
  const top = Math.ceil(peak / mag / 4) * mag * 4
  const x = (i: number) => L + (i * (W - L - R)) / 6
  const y = (v: number) => T + (H - T - B) * (1 - v / top)
  const line = (k: 'sales' | 'profit') => days.map((d, i) => `${x(i)},${y(d[k])}`).join(' ')
  const area = (k: 'sales' | 'profit') => `${x(0)},${y(0)} ${line(k)} ${x(6)},${y(0)}`
  const tick = (v: number) => (v >= 1000 ? `${Math.round(v / 100) / 10}K` : String(Math.round(v)))

  const QUICK: [string, string, string][] = isAdmin
    ? [
        ['Add Medicine', '/dashboard/medicines', PILL], ['Add Company', '/dashboard/companies', BUILD],
        ['Add Stock', '/dashboard/stock', BOX], ['Create Sale', '/dashboard/sales', CART],
        ['View Reports', '/dashboard/reports', BARS], ['Generate Invoice', '/dashboard/sales', FILE],
      ]
    : [
        ['Create Sale', '/dashboard/sales', CART], ['Sales History', '/dashboard/history', CLOCK],
        ['Customers', '/dashboard/customers', USERS], ['Alerts', '/dashboard/alerts', BELL],
      ]
  const alerts: [string, string, string, string][] = [
    [`${soonCount} medicine${soonCount === 1 ? ' is' : 's are'} near expiry`, '(within 30 days)', 'amber', CAL],
    [`${lowCount} item${lowCount === 1 ? ' is' : 's are'} low in stock`, '(below minimum level)', 'orange', BOX],
    [`${expiredCount} medicine${expiredCount === 1 ? ' is' : 's are'} already expired`, '(immediate attention)', 'red', ALERT],
  ]

  const dotColor: Record<string, [string, string]> = { amber: ['#fff3e3', '#b45309'], orange: ['#ffe9d2', '#c2610c'], red: ['#fdecee', '#d1323a'] }
  const chipOf = (s: St) => (s === 'ok' ? 'normal' : s === 'low' || s === 'out' ? 'low' : 'near')

  return (
    <div className={tkFont.variable} style={{ display: 'contents' }}>
      <div className="hd">
        <div>
          <h1>{isAdmin ? 'Admin Dashboard' : 'Salesman Dashboard'}</h1>
          <p>Welcome back, {user.name}! Here&apos;s what&apos;s happening with your pharmacy today.</p>
        </div>
        <div className="dt">
          <b><Icon d={CAL} />{now.toLocaleDateString('en-GB', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</b>
          <small>{now.toLocaleTimeString('en-US', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: true })}</small>
        </div>
      </div>

      <div className="cards">
        <div className="cd b"><span className="cd-ic"><Icon d={PILL} /></span><div><h4>Total Medicines</h4><strong>{meds.length}</strong><small>+{newThisWeek} this week</small></div></div>
        <div className="cd g"><span className="cd-ic"><Icon d={MONEY} /></span><div><h4>Today&apos;s Sales</h4><strong>{taka(todaySales)}</strong><small>{change === null ? 'No sales yesterday' : `${change >= 0 ? '+' : ''}${change}% from yesterday`}</small></div></div>
        <div className="cd o"><span className="cd-ic"><Icon d={BOX} /></span><div><h4>Low Stock</h4><strong>{String(lowCount).padStart(2, '0')}</strong><small>Needs attention</small></div></div>
        <div className="cd r"><span className="cd-ic"><Icon d={CAL} /></span><div><h4>Expiry Alerts</h4><strong>{String(soonCount + expiredCount).padStart(2, '0')}</strong><small>Within 30 days</small></div></div>
      </div>

      <div className="grid">
        <section className="pn a-sales">
          <h3><span><Icon d={BARS} />Sales Overview</span></h3>
          <div className="legend">
            <span><i style={{ background: '#1363d6' }} />Sales Amount</span>
            {isAdmin && <span><i style={{ background: '#18a96b' }} />Profit</span>}
          </div>
          <svg viewBox={`0 0 ${W} ${H}`} className="dl-chart" role="img" aria-label="Sales of the last 7 days">
            {[0, 1, 2, 3, 4].map((g) => (
              <g key={g}>
                <line x1={L} x2={W - R} y1={y((top / 4) * g)} y2={y((top / 4) * g)} stroke="#e3ebf7" />
                <text x={L - 8} y={y((top / 4) * g) + 4} textAnchor="end" fontSize="11" fill="#5b6f93">{tick((top / 4) * g)}</text>
              </g>
            ))}
            <polygon points={area('sales')} fill="#1363d6" opacity="0.1" />
            <polyline points={line('sales')} fill="none" stroke="#1363d6" strokeWidth="2.5" />
            {isAdmin && <polyline points={line('profit')} fill="none" stroke="#18a96b" strokeWidth="2.5" />}
            {days.map((d, i) => (
              <g key={i}>
                <circle cx={x(i)} cy={y(d.sales)} r="4" fill="#1363d6"><title>{`${d.label}: ৳${money(d.sales)}`}</title></circle>
                {isAdmin && <circle cx={x(i)} cy={y(d.profit)} r="4" fill="#18a96b"><title>{`${d.label} profit: ৳${money(d.profit)}`}</title></circle>}
                <text x={x(i)} y={H - 9} textAnchor="middle" fontSize="11.5" fill="#0f2a5c">{d.label}</text>
              </g>
            ))}
          </svg>
        </section>

        <section className="pn a-recent">
          <h3><span><Icon d={CART} />Recent Sales</span><a href="/dashboard/history" onClick={(e) => { e.preventDefault(); router.push('/dashboard/history') }}>View All</a></h3>
          <table>
            <thead><tr><th>Invoice No.</th><th>Date &amp; Time</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>
              {recent.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', color: '#5b6f93' }}>{loading ? 'Loading...' : 'No sales yet.'}</td></tr>}
              {recent.map((r) => (
                <tr key={r.id}>
                  <td style={{ color: '#1363d6', fontWeight: 600 }}>{r.invoice_no}</td>
                  <td>{shortDate(r.created_at)}</td>
                  <td>{taka(r.total)}</td>
                  <td><span className="chip paid">Paid</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <div className="a-side">
          <section className="pn">
            <h3><span>Quick Actions</span></h3>
            <div className="qa">
              {QUICK.map(([l, href, d]) => <button key={l} type="button" onClick={() => router.push(href)}><Icon d={d} />{l}</button>)}
            </div>
          </section>
          <section className="pn">
            <h3><span><Icon d={BELL} />Alerts</span><a href="/dashboard/alerts" onClick={(e) => { e.preventDefault(); router.push('/dashboard/alerts') }}>View All</a></h3>
            {alerts.map(([t, s, c, d]) => (
              <div key={t} className="al">
                <span className="dot" style={{ background: dotColor[c][0], color: dotColor[c][1] }}><Icon d={d} /></span>
                <span>{t}<small>{s}</small></span>
              </div>
            ))}
          </section>
        </div>

        <section className="pn a-stock">
          <h3><span><Icon d={BOX} />Stock Status</span><a href={isAdmin ? '/dashboard/stock' : '/dashboard/sales'} onClick={(e) => { e.preventDefault(); router.push(isAdmin ? '/dashboard/stock' : '/dashboard/sales') }}>View All</a></h3>
          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead><tr><th>Medicine Name</th><th>Company</th><th>Batch No.</th><th>Qty</th><th>Expiry</th><th>Status</th></tr></thead>
              <tbody>
                {stockList.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', color: '#5b6f93' }}>{loading ? 'Loading...' : 'No medicines yet.'}</td></tr>}
                {stockList.map(({ m, s }) => (
                  <tr key={m.id}>
                    <td>{m.name}</td>
                    <td>{m.company_id ? comps[m.company_id] || '-' : '-'}</td>
                    <td>{m.batch_no || '-'}</td>
                    <td style={s === 'low' || s === 'out' ? { color: '#d1323a', fontWeight: 700 } : undefined}>{m.stock_qty}</td>
                    <td>{mmyyyy(m.expiry_date)}</td>
                    <td><span className={`chip ${chipOf(s)}`}>{LABEL[s]}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="pn a-sum">
          <h3><span><Icon d={BARS} />Daily Summary</span></h3>
          <div className="sum">
            <div><small>Total Sales</small><strong>{taka(todaySales)}</strong></div>
            {isAdmin && <div><small>Total Profit</small><strong>{taka(todayProfit)}</strong></div>}
            <div><small>Total Items Sold</small><strong>{sold === null ? '-' : sold}</strong></div>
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
