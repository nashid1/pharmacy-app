'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Hind_Siliguri } from 'next/font/google'
import { createClient } from '../../../utils/supabase/client'
import { useUser } from '../user-context'
import { Ic } from '../icons'
import '../salesmen/salesmen.css'
import '../medicines/medicines.css'
import '../history/history.css'
import './alerts.css'

type Cat = 'stock' | 'expiry' | 'sales' | 'system'
type Kind = 'urgent' | 'warning' | 'info' | 'success'
type Alert = { id: string; cat: Cat; kind: Kind; icon: string; title: string; msg: string; t?: string; link: string }
type Med = { id: string; name: string; stock_qty: number; min_stock: number; expiry_date: string | null; created_at: string }
type Settings = Record<Cat, boolean>

const PER = 5
const tkFont = Hind_Siliguri({ subsets: ['bengali', 'latin'], weight: ['500', '600', '700'], variable: '--tk-font' })
const TZ = 'Asia/Dhaka'
const DEFAULTS: Settings = { stock: true, expiry: true, sales: true, system: true }
const KIND_LABEL: Record<Kind, string> = { urgent: 'Urgent', warning: 'Warning', info: 'Info', success: 'Success' }

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ic" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}
const BELL = 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0'
const ALERT = 'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0ZM12 9v4M12 17h.01'
const BOX = 'M21 8 12 3 3 8v8l9 5 9-5V8ZM3 8l9 5 9-5M12 13v8'
const CAL = 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z'
const CART = 'M6 6h15l-1.5 9h-12ZM6 6 5 3H2M9 20h.01M18 20h.01'
const INFO = 'M12 16v-4M12 8h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z'
const GEAR = 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z'
const BOLT = 'M13 2 3 14h9l-1 8 10-12h-9l1-8Z'
const CLOCK = 'M12 6v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z'
const CHECK = 'M20 6 9 17l-5-5'
const TREND = 'M3 17l6-6 4 4 8-8M14 7h7v7'
const CHEV = 'm9 6 6 6-6 6'

const mmyyyy = (d: string | null) => (d ? `${d.split('-')[1]}-${d.split('-')[0]}` : '-')
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ })
const daysTo = (d: string) => Math.ceil((new Date(d).getTime() - new Date(today()).getTime()) / 86400000)
function ago(s: string) {
  const m = Math.max(0, Math.round((Date.now() - new Date(s).getTime()) / 60000))
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  if (m < 1440) return `${Math.floor(m / 60)} hr ago`
  return `${Math.floor(m / 1440)} day ago`
}
// show the taka sign in a font that supports it
function rich(text: string) {
  return text.split(/(৳[\d,.]+)/).map((p, i) =>
    p.startsWith('৳') ? <span key={i} className="tk"><i>৳</i>{p.slice(1)}</span> : <span key={i}>{p}</span>
  )
}
const money = (n: number) => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default function Alerts() {
  const user = useUser()
  const router = useRouter()
  const isAdmin = user?.role === 'admin'
  const [uid, setUid] = useState('')
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [loading, setLoading] = useState(true)
  const [read, setRead] = useState<Set<string>>(new Set())
  const [set, setSet] = useState<Settings>(DEFAULTS)
  const [tab, setTab] = useState<'all' | Cat>('all')
  const [page, setPage] = useState(1)

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => {
      const id = data.user?.id || 'me'
      setUid(id)
      try {
        const r = localStorage.getItem(`alerts-read:${id}`)
        if (r) setRead(new Set(JSON.parse(r) as string[]))
        const s = localStorage.getItem(`alerts-set:${id}`)
        if (s) setSet({ ...DEFAULTS, ...(JSON.parse(s) as Partial<Settings>) })
      } catch {}
    })
  }, [])

  const load = useCallback(async () => {
    const db = createClient()
    const [m, s, v, c] = await Promise.all([
      db.from('medicines').select('id, name, stock_qty, min_stock, expiry_date, created_at'),
      db.from('sales').select('id, invoice_no, salesman_name, total, created_at').order('created_at', { ascending: false }).limit(8),
      db.from('stock_movements').select('id, medicine_id, type, qty, created_at').order('created_at', { ascending: false }).limit(8),
      db.from('customers').select('id, name, created_at').order('created_at', { ascending: false }).limit(3),
    ])
    const meds = (m.error ? [] : m.data || []) as Med[]
    const mname: Record<string, string> = {}
    meds.forEach((x) => { mname[x.id] = x.name })
    const out: Alert[] = []
    const stockLink = isAdmin ? '/dashboard/stock' : '/dashboard/sales'
    const medLink = isAdmin ? '/dashboard/medicines' : '/dashboard/sales'
    const td = today()

    meds.forEach((x) => {
      const expired = !!x.expiry_date && x.expiry_date < td
      if (expired) {
        out.push({ id: `exp:${x.id}:${x.expiry_date}`, cat: 'expiry', kind: 'urgent', icon: CAL, title: 'Medicine Expired', msg: `${x.name} expired on ${mmyyyy(x.expiry_date)}.`, link: medLink })
        return
      }
      if (x.expiry_date) {
        const d = daysTo(x.expiry_date)
        if (d <= 30) out.push({ id: `exp:${x.id}:${x.expiry_date}`, cat: 'expiry', kind: d <= 7 ? 'urgent' : 'warning', icon: CAL, title: 'Expiry Soon', msg: `${x.name} will expire in ${d} day${d === 1 ? '' : 's'}.`, link: medLink })
      }
      if (x.stock_qty <= 0) {
        out.push({ id: `low:${x.id}:${x.stock_qty}`, cat: 'stock', kind: 'urgent', icon: ALERT, title: 'Out of Stock', msg: `${x.name} is out of stock.`, link: stockLink })
      } else if (x.stock_qty <= x.min_stock) {
        out.push({ id: `low:${x.id}:${x.stock_qty}`, cat: 'stock', kind: x.stock_qty <= x.min_stock / 2 ? 'urgent' : 'warning', icon: ALERT, title: 'Low Stock Alert', msg: `${x.name} stock is low: only ${x.stock_qty} left (alert level ${x.min_stock}).`, link: stockLink })
      }
    })

    ;(s.error ? [] : s.data || []).forEach((x: { id: string; invoice_no: string; salesman_name: string | null; total: number; created_at: string }) => {
      out.push({
        id: `sale:${x.id}`, cat: 'sales', kind: 'info', icon: CART, title: 'New Sale', t: x.created_at, link: '/dashboard/history',
        msg: `Invoice #${x.invoice_no} generated (৳${money(Number(x.total))})${isAdmin && x.salesman_name ? ` by ${x.salesman_name}` : ''}.`,
      })
    })
    ;(v.error ? [] : v.data || []).forEach((x: { id: string; medicine_id: string; type: string; qty: number; created_at: string }) => {
      const n = mname[x.medicine_id] || 'Medicine'
      out.push({
        id: `mov:${x.id}`, cat: 'stock', kind: x.type === 'in' ? 'success' : 'info', icon: BOX, t: x.created_at, link: stockLink,
        title: x.type === 'in' ? 'Stock Update' : x.type === 'out' ? 'Stock Out' : 'Stock Adjustment',
        msg: x.type === 'in' ? `${n} stock added (${x.qty} units).` : x.type === 'out' ? `${n}: ${x.qty} units removed.` : `${n} stock adjusted (${x.qty > 0 ? '+' : ''}${x.qty}).`,
      })
    })
    ;(c.error ? [] : c.data || []).forEach((x: { id: string; name: string; created_at: string }) => {
      out.push({ id: `cust:${x.id}`, cat: 'system', kind: 'info', icon: INFO, title: 'New Customer', t: x.created_at, link: '/dashboard/customers', msg: `${x.name} was added as a customer.` })
    })
    ;[...meds].sort((a, b) => (a.created_at < b.created_at ? 1 : -1)).slice(0, 3).forEach((x) => {
      out.push({ id: `med:${x.id}`, cat: 'system', kind: 'info', icon: INFO, title: 'New Medicine', t: x.created_at, link: medLink, msg: `${x.name} was added to the medicine list.` })
    })

    const rank = (k: Kind) => (k === 'urgent' ? 0 : k === 'warning' ? 1 : 2)
    out.sort((a, b) => rank(a.kind) - rank(b.kind) || ((b.t || '9') > (a.t || '9') ? 1 : -1))
    setAlerts(out)
    setLoading(false)
  }, [isAdmin])

  useEffect(() => {
    if (user) load()
  }, [user, load])

  const visible = useMemo(() => alerts.filter((a) => set[a.cat]), [alerts, set])
  const counts = useMemo(() => {
    const o: Record<string, number> = { all: visible.length, stock: 0, expiry: 0, sales: 0, system: 0 }
    visible.forEach((a) => { o[a.cat] += 1 })
    return o
  }, [visible])
  const list = useMemo(() => (tab === 'all' ? visible : visible.filter((a) => a.cat === tab)), [visible, tab])
  const unread = visible.filter((a) => !read.has(a.id)).length
  const lowCount = alerts.filter((a) => a.cat === 'stock' && a.title !== 'Stock Update' && a.id.startsWith('low:')).length
  const soonCount = alerts.filter((a) => a.cat === 'expiry' && a.title === 'Expiry Soon').length
  const pages = Math.max(1, Math.ceil(list.length / PER))
  const cur = Math.min(page, pages)
  const shown = list.slice((cur - 1) * PER, cur * PER)

  function saveRead(next: Set<string>) {
    setRead(next)
    try { localStorage.setItem(`alerts-read:${uid}`, JSON.stringify(Array.from(next).slice(-500))) } catch {}
  }
  function markAll() {
    saveRead(new Set([...Array.from(read), ...visible.map((a) => a.id)]))
  }
  function openAlert(a: Alert) {
    saveRead(new Set([...Array.from(read), a.id]))
    router.push(a.link)
  }
  function toggle(c: Cat) {
    const next = { ...set, [c]: !set[c] }
    setSet(next)
    setPage(1)
    try { localStorage.setItem(`alerts-set:${uid}`, JSON.stringify(next)) } catch {}
  }

  if (!user) return null

  const TABS: ['all' | Cat, string, string][] = [
    ['all', 'All', 'M3 3h7v7H3ZM14 3h7v7h-7ZM14 14h7v7h-7ZM3 14h7v7H3Z'],
    ['stock', 'Stock Alerts', BOX], ['expiry', 'Expiry Alerts', CAL], ['sales', 'Sales Alerts', CART], ['system', 'System Alerts', GEAR],
  ]
  const QUICK: [string, string, string, string][] = isAdmin
    ? [
        ['Check Stock Status', '/dashboard/stock', BOX, 'blue'],
        ['View Expiry Medicines', '/dashboard/medicines', CAL, 'orange'],
        ['View Reports', '/dashboard/reports', TREND, 'green'],
        ['Sales History', '/dashboard/history', CART, 'purple'],
      ]
    : [
        ['Sales & Billing', '/dashboard/sales', CART, 'blue'],
        ['Sales History', '/dashboard/history', CLOCK, 'purple'],
      ]
  const SETS: [Cat, string, string][] = [
    ['stock', 'Low Stock Alerts', BOX], ['expiry', 'Expiry Reminder', CAL], ['sales', 'Sales Notifications', CART], ['system', 'System Notifications', INFO],
  ]

  return (
    <div className={`hs-page ${tkFont.variable}`} style={{ display: 'contents' }}>
      <div className="hd">
        <div className="sm-title">
          <span className="sm-badge"><Icon d={BELL} /></span>
          <div>
            <h1>Alert &amp; Notifications</h1>
            <p>Stay informed about important updates and alerts.</p>
          </div>
        </div>
        <div className="sm-crumb">
          <Ic n="home" /><Link href="/dashboard">Dashboard</Link><span>&rsaquo;</span><b>Alert &amp; Notifications</b>
        </div>
      </div>

      <div className="cards">
        <div className="cd b"><span className="cd-ic"><Icon d={BELL} /></span><div><h4>Unread Alerts</h4><strong>{unread}</strong><small>Need your attention</small></div></div>
        <div className="cd g"><span className="cd-ic"><Icon d={ALERT} /></span><div><h4>Total Alerts</h4><strong>{visible.length}</strong><small>All alerts</small></div></div>
        <div className="cd am"><span className="cd-ic"><Icon d={BOX} /></span><div><h4>Low Stock</h4><strong>{lowCount}</strong><small>Medicines</small></div></div>
        <div className="cd v"><span className="cd-ic"><Icon d={CAL} /></span><div><h4>Expiring Soon</h4><strong>{soonCount}</strong><small>Within 30 days</small></div></div>
      </div>

      <div className="al-grid hs-gap">
        <section className="pn sm-panel al-main">
          <div className="al-top">
            <h3><Icon d={BELL} />Alerts &amp; Notifications</h3>
            <button className="hs-btn ghost" onClick={markAll} disabled={unread === 0}><Icon d={CHECK} />Mark All as Read</button>
          </div>

          <div className="al-tabs">
            {TABS.map(([v, l, d]) => (
              <button key={v} className={tab === v ? 'on' : ''} onClick={() => { setTab(v); setPage(1) }}>
                <Icon d={d} />{l} ({counts[v]})
              </button>
            ))}
          </div>

          <div className="al-list">
            {shown.length === 0 && <p className="al-empty">{loading ? 'Loading...' : 'No alerts here. Everything looks good.'}</p>}
            {shown.map((a) => {
              const isRead = read.has(a.id)
              return (
                <button key={a.id} className={`al-row ${a.kind}${isRead ? ' read' : ''}`} onClick={() => openAlert(a)}>
                  <span className="al-ic"><Icon d={a.icon} /></span>
                  <span className="al-txt">
                    <b>{a.title}{!isRead && <i className="al-dot" />}</b>
                    <small>{rich(a.msg)}</small>
                  </span>
                  <span className="al-time"><Icon d={CLOCK} />{a.t ? ago(a.t) : 'Active now'}</span>
                  <span className={`al-badge ${a.kind}`}>{KIND_LABEL[a.kind]}</span>
                  <span className="al-go"><Icon d={CHEV} /></span>
                </button>
              )
            })}
          </div>

          <div className="sm-foot">
            <span>{list.length === 0 ? 'Showing 0 alerts' : `Showing ${(cur - 1) * PER + 1} to ${(cur - 1) * PER + shown.length} of ${list.length} alerts`}</span>
            <div className="sm-pg">
              <button disabled={cur <= 1} onClick={() => setPage(cur - 1)} aria-label="Previous page"><Ic n="left" /></button>
              {Array.from({ length: pages }, (_, k) => k + 1).map((n) => (
                <button key={n} className={n === cur ? 'on' : ''} onClick={() => setPage(n)}>{n}</button>
              ))}
              <button disabled={cur >= pages} onClick={() => setPage(cur + 1)} aria-label="Next page"><Ic n="right" /></button>
            </div>
          </div>
        </section>

        <aside className="al-side">
          <section className="pn al-card">
            <h3><Icon d={BOLT} />Quick Actions</h3>
            <div className="al-quick">
              {QUICK.map(([l, href, d, c]) => (
                <Link key={l} href={href} className={`al-q ${c}`}><Icon d={d} /><span>{l}</span></Link>
              ))}
            </div>
          </section>

          <section className="pn al-card">
            <h3><Icon d={GEAR} />Alert Settings</h3>
            <div className="al-set">
              {SETS.map(([c, l, d]) => (
                <div key={c}>
                  <Icon d={d} /><span>{l}</span>
                  <button className={`sm-sw${set[c] ? ' on' : ''}`} role="switch" aria-checked={set[c]} aria-label={l} onClick={() => toggle(c)}><i /></button>
                </div>
              ))}
            </div>
            <p className="al-hint">These settings are saved on this device.</p>
          </section>
        </aside>
      </div>

      <div className="ft">
        <span>&copy; 2026 Pharmacy Management Software | University Project</span>
        <span>Healthier Community &bull; Brighter Tomorrow</span>
      </div>
    </div>
  )
}
