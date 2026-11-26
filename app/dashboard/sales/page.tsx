'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createClient } from '../../../utils/supabase/client'
import { useUser } from '../user-context'
import { Hind_Siliguri } from 'next/font/google'
import { Ic } from '../icons'
import '../salesmen/salesmen.css'
import '../medicines/medicines.css'
import '../units.css'
import './sales.css'

type Med = {
  id: string
  name: string
  company_id: string | null
  category: string
  batch_no: string | null
  selling_price: number
  pieces_per_box: number
  stock_qty: number
  min_stock: number
  expiry_date: string | null
}
type Comp = { id: string; name: string }
type Sale = {
  id: string
  invoice_no: string
  salesman_id: string | null
  salesman_name: string | null
  customer_name: string | null
  customer_phone: string | null
  total: number
  created_at: string
}
type Line = { id: string; name: string; price: number; ppb: number; unit: 'pcs' | 'box'; qty: number; stock: number }
type Shop = { shop_name: string; address: string; phone: string }
type Cust = { name: string; phone: string }
type Receipt = {
  mode: 'amt' | 'pct'
  invoice: string; date: string; salesman: string; customer: Cust
  lines: Line[]; subtotal: number; pct: number; disc: number; total: number; draft: boolean
}
type Held = { cart: Line[]; cust: Cust; dmode: 'amt' | 'pct'; dval: string }
type Modal = null | 'cust' | 'done' | 'clean'

const CATS: [string, string, string][] = [
  ['all', 'All', 'M3 3h7v7H3ZM14 3h7v7h-7ZM14 14h7v7h-7ZM3 14h7v7H3Z'],
  ['Tablet', 'Tablet', 'M7 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM17 22a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM12 17h10M3.46 10.54l7.08-7.08'],
  ['Capsule', 'Capsule', 'm10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7ZM8.5 8.5l7 7'],
  ['Syrup', 'Syrup', 'M9 2h6M10 2v3L7 9v11a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V9l-3-4V2M7 13h10'],
  ['Injection', 'Injection', 'm18 2 4 4M17 7l3-3M19 9 8.7 19.3a2.1 2.1 0 0 1-3.4 0l-.6-.6a2.1 2.1 0 0 1 0-3.4L15 5M9 11l4 4M5 19l-3 3M14 4l6 6'],
  ['Cream', 'Cream', 'M8 3h8v4H8ZM6 7h12l-1 14H7L6 7Z'],
  ['Other', 'Others', 'M5 12h.01M12 12h.01M19 12h.01'],
]
const tkFont = Hind_Siliguri({ subsets: ['bengali', 'latin'], weight: ['500', '600', '700'], variable: '--tk-font' })
const EMPTY_CUST: Cust = { name: '', phone: '' }

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ic" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}
const CART = 'M3 3h2l2.4 12.4a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 7H6M9 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2ZM18 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z'
const BILLS = 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6ZM14 2v6h6M8 13h8M8 17h8'
const USERS = 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8'
const MONEY = 'M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6'
const USERADD = 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM19 8v6M22 11h-6'
const TAG = 'M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8ZM7 7h.01'
const PRINT = 'M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6Z'
const HOLD = 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6ZM14 2v6h6M10 12v5M14 12v5'
const REFRESH = 'M21 12a9 9 0 0 0-15-6.7L3 8M3 3v5h5M3 12a9 9 0 0 0 15 6.7L21 16M21 21v-5h-5'
const OKAY = 'M20 6 9 17l-5-5'
const CLOCK = 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 6v6l4 2'

const per = (l: Line) => (l.unit === 'box' ? l.ppb : 1)
const unitPrice = (l: Line) => l.price * per(l)
const lk = (l: Line) => `${l.id}:${l.unit}`
const BOXD = 'M21 8 12 3 3 8v8l9 5 9-5V8ZM3 8l9 5 9-5M12 13v8'
const pad = (n: number) => String(n).padStart(2, '0')
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const today = () => new Date().toISOString().slice(0, 10)
const isExpired = (m: Med) => !!m.expiry_date && m.expiry_date < today()
const taka = (n: number) => (
  <span className="tk"><i>৳</i>{Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
)
const stamp = (d: Date) => d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export default function Billing() {
  const user = useUser()
  const u = user as unknown as { role?: string; name?: string; full_name?: string; email?: string } | null
  const isAdmin = u?.role === 'admin'
  const salesman = u?.name || u?.full_name || u?.email || 'Salesman'

  const [meds, setMeds] = useState<Med[]>([])
  const [comps, setComps] = useState<Comp[]>([])
  const [sales, setSales] = useState<Sale[]>([])
  const [profits, setProfits] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('all')
  const [cart, setCart] = useState<Line[]>([])
  const [dmode, setDmode] = useState<'amt' | 'pct'>('amt')
  const [dval, setDval] = useState('')
  const [paper, setPaper] = useState<'80' | '58'>('80')
  const [sure, setSure] = useState('')
  const [qtyEdit, setQtyEdit] = useState<Record<string, string>>({})
  const [shop, setShop] = useState<Shop>({ shop_name: 'My Pharmacy', address: '', phone: '' })
  const [shopForm, setShopForm] = useState<Shop>({ shop_name: 'My Pharmacy', address: '', phone: '' })
  const [cust, setCust] = useState<Cust>(EMPTY_CUST)
  const [custErr, setCustErr] = useState('')
  const [held, setHeld] = useState<Held[]>([])
  const [modal, setModal] = useState<Modal>(null)
  const [receipt, setReceipt] = useState<Receipt | null>(null)
  const [period, setPeriod] = useState('today')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [toast, setToast] = useState('')

  const load = useCallback(async () => {
    const db = createClient()
    // purchase price is NOT loaded here on purpose
    const [m, c, s] = await Promise.all([
      db.from('medicines').select('id, name, company_id, category, batch_no, selling_price, pieces_per_box, stock_qty, min_stock, expiry_date').order('name', { ascending: true }),
      db.from('companies').select('id, name'),
      db.from('sales').select('id, invoice_no, salesman_id, salesman_name, customer_name, customer_phone, total, created_at').order('created_at', { ascending: false }).limit(1000),
    ])
    if (!m.error) setMeds((m.data || []) as Med[])
    if (!c.error) setComps((c.data || []) as Comp[])
    if (!s.error) setSales(((s.data || []) as Sale[]).map((x) => ({ ...x, total: Number(x.total) })))
    const sh = await db.from('shop_settings').select('shop_name, address, phone').eq('id', 1).maybeSingle()
    if (sh.data) {
      const v = { shop_name: sh.data.shop_name || 'My Pharmacy', address: sh.data.address || '', phone: sh.data.phone || '' }
      setShop(v)
      setShopForm(v)
    }
    if (isAdmin) {
      const p = await db.from('sale_costs').select('sale_id, profit').limit(1000)
      if (!p.error) {
        const o: Record<string, number> = {}
        ;(p.data || []).forEach((r: { sale_id: string; profit: number }) => { o[r.sale_id] = Number(r.profit) })
        setProfits(o)
      }
    }
    setLoading(false)
  }, [isAdmin])

  useEffect(() => {
    if (user) load()
  }, [user, load])

  useEffect(() => {
    try {
      const p = localStorage.getItem('paper')
      if (p === '58' || p === '80') setPaper(p)
    } catch {}
  }, [])
  function pickPaper(p: '80' | '58') {
    setPaper(p)
    try { localStorage.setItem('paper', p) } catch {}
  }

  const cname = useMemo(() => {
    const o: Record<string, string> = {}
    comps.forEach((c) => { o[c.id] = c.name })
    return o
  }, [comps])

  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return meds.filter((m) => {
      if (cat !== 'all' && m.category !== cat) return false
      if (!s) return true
      return [m.name, m.batch_no, m.company_id ? cname[m.company_id] : ''].some((v) => (v || '').toLowerCase().includes(s))
    })
  }, [meds, q, cat, cname])

  // Today's numbers (a salesman only receives his own sales from the database)
  const tk = ymd(new Date())
  const todays = sales.filter((s) => ymd(new Date(s.created_at)) === tk)
  const todaySales = todays.reduce((a, s) => a + s.total, 0)
  const customers = new Set(todays.map((s) => (s.customer_phone || s.customer_name || '').trim().toLowerCase()).filter(Boolean)).size
  const todayProfit = todays.reduce((a, s) => a + (profits[s.id] || 0), 0)

  const perSalesman = useMemo(() => {
    const now = new Date()
    const ok = (s: Sale) => {
      const d = new Date(s.created_at)
      if (period === 'today') return ymd(d) === ymd(now)
      if (period === 'week') return now.getTime() - d.getTime() <= 7 * 86400000
      if (period === 'month') return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
      return true
    }
    const map: Record<string, { name: string; bills: number; total: number; profit: number }> = {}
    sales.filter(ok).forEach((s) => {
      const k = s.salesman_id || s.salesman_name || 'unknown'
      if (!map[k]) map[k] = { name: s.salesman_name || 'Unknown', bills: 0, total: 0, profit: 0 }
      map[k].bills += 1
      map[k].total += s.total
      map[k].profit += profits[s.id] || 0
    })
    return Object.values(map).sort((a, b) => b.total - a.total)
  }, [sales, profits, period])

  const subtotal = cart.reduce((a, l) => a + unitPrice(l) * l.qty, 0)
  const dnum = Math.max(0, Number(dval) || 0)
  const disc = dmode === 'pct'
    ? Math.round(subtotal * Math.min(100, dnum)) / 100
    : Math.min(subtotal, Math.round(dnum * 100) / 100)
  // percent sent to the server (it expects a percent)
  const pct = subtotal > 0 ? Math.round((disc / subtotal) * 1e8) / 1e6 : 0
  const total = subtotal - disc

  function say(m: string) {
    setToast(m)
    setTimeout(() => setToast(''), 3000)
  }

  function add(m: Med, unit: 'pcs' | 'box' = 'pcs') {
    if (m.stock_qty <= 0 || isExpired(m)) return
    const ppb = Math.max(1, m.pieces_per_box || 1)
    const step = unit === 'box' ? ppb : 1
    const used = cart.filter((x) => x.id === m.id).reduce((a, x) => a + x.qty * per(x), 0)
    if (used + step > m.stock_qty) return say('Not enough stock')
    setErr('')
    const ex = cart.find((x) => x.id === m.id && x.unit === unit)
    if (ex) setCart(cart.map((x) => (x === ex ? { ...x, qty: x.qty + 1 } : x)))
    else setCart([...cart, { id: m.id, name: m.name, price: Number(m.selling_price), ppb, unit, qty: 0, stock: m.stock_qty }])
  }
  function maxQty(l: Line) {
    const others = cart.filter((x) => x.id === l.id && x.unit !== l.unit).reduce((a, x) => a + x.qty * per(x), 0)
    return Math.max(1, Math.floor((l.stock - others) / per(l)))
  }
  function typeQty(l: Line, v: string) {
    const k = lk(l)
    if (v === '') {
      setQtyEdit((o) => ({ ...o, [k]: '' }))
      setCart((c) => c.map((x) => (lk(x) === k ? { ...x, qty: 0 } : x)))
      return
    }
    const want = Math.floor(Number(v)) || 0
    const max = maxQty(l)
    if (want > max) say(`Only ${max} available`)
    const n = Math.max(0, Math.min(max, want))
    setQtyEdit((o) => ({ ...o, [k]: String(n) }))
    setCart((c) => c.map((x) => (lk(x) === k ? { ...x, qty: n } : x)))
  }
  function doneQty(l: Line) {
    const k = lk(l)
    setQtyEdit((o) => { const n = { ...o }; delete n[k]; return n })
  }
  async function saveShop() {
    setBusy(true)
    const { error } = await createClient().from('shop_settings').upsert({
      id: 1,
      shop_name: shopForm.shop_name.trim() || 'My Pharmacy',
      address: shopForm.address.trim(),
      phone: shopForm.phone.trim(),
    })
    if (error) say(error.message || 'Something went wrong')
    else { say('Shop details saved'); await load() }
    setBusy(false)
  }
  function clearBill() {
    setCart([])
    setCust(EMPTY_CUST)
    setDval('')
    setErr('')
  }
  function hold() {
    if (cart.length === 0) return say('Add medicines first')
    setHeld((h) => [...h, { cart, cust, dmode, dval }])
    clearBill()
    say('Bill is on hold')
  }
  function resume() {
    const last = held[held.length - 1]
    if (!last) return
    if (cart.length > 0) return say('Finish or clear the current bill first')
    setCart(last.cart)
    setCust(last.cust)
    setDmode(last.dmode)
    setDval(last.dval)
    setHeld((h) => h.slice(0, -1))
  }
  function onSearchKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== 'Enter' || !q.trim()) return
    const exact = meds.find((m) => (m.batch_no || '').toLowerCase() === q.trim().toLowerCase())
    const pick = exact || list[0]
    if (pick) { add(pick); setQ('') }
  }

  function draft(): Receipt {
    return { mode: dmode, invoice: 'Not saved yet', date: stamp(new Date()), salesman, customer: cust, lines: cart, subtotal, pct, disc, total, draft: true }
  }
  function printReceipt(r: Receipt) {
    const esc = (v: string) =>
      v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))
    const T = (n: number) =>
      '৳' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    const items = r.lines.map((l, i) =>
      `<div class="it"><div class="nm">${i + 1}. ${esc(l.name)}${l.unit === 'box' ? ` (box of ${l.ppb})` : ''}</div>` +
      `<div class="rw"><span>${l.qty} ${l.unit === 'box' ? 'box' : 'pcs'} x ${T(unitPrice(l))}</span><span>${T(unitPrice(l) * l.qty)}</span></div></div>`
    ).join('')
    const cust = r.customer.name || r.customer.phone
      ? `<div>Customer: ${esc(r.customer.name || '-')}${r.customer.phone ? ' | ' + esc(r.customer.phone) : ''}</div>` : ''
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Receipt ${esc(r.invoice)}</title><style>
@page{size:${paper}mm auto;margin:0}
*{box-sizing:border-box}
html,body{margin:0;padding:0;background:#fff}
body{width:${paper === '80' ? 76 : 52}mm;padding:3mm;font-family:'Nirmala UI','Hind Siliguri','Noto Sans Bengali',Arial,sans-serif;font-size:${paper === '80' ? 12 : 11}px;line-height:1.35;color:#000}
.hd{text-align:center;margin-bottom:4px}.hd b{display:block;font-size:${paper === '80' ? 15 : 13}px}.hd span{display:block}
.ln{border-top:1px dashed #000;margin:6px 0}
.rw{display:flex;justify-content:space-between;gap:8px}
.nm{font-weight:600}.it{margin-bottom:4px}
.tot{font-weight:700;font-size:${paper === '80' ? 15 : 13}px;margin-top:4px}
.ft{text-align:center;margin-top:6px}
</style></head><body>
<div class="hd"><b>${esc(shop.shop_name)}</b>${shop.address ? `<span>${esc(shop.address)}</span>` : ''}${shop.phone ? `<span>Tel: ${esc(shop.phone)}</span>` : ''}<span>Sales Receipt</span></div>
<div>Invoice: <b>#${esc(r.invoice)}</b></div>${r.draft ? '<div>(Draft, not saved)</div>' : ''}
<div>${esc(r.date)}</div><div>Salesman: ${esc(r.salesman)}</div>${cust}
<div class="ln"></div>${items}<div class="ln"></div>
<div class="rw"><span>Subtotal</span><span>${T(r.subtotal)}</span></div>
${r.disc > 0 ? `<div class="rw"><span>Discount${r.mode === 'pct' ? ` (${Number(r.pct.toFixed(2))}%)` : ''}</span><span>-${T(r.disc)}</span></div>` : ''}
<div class="rw tot"><span>TOTAL</span><span>${T(r.total)}</span></div>
<div class="ln"></div><div class="ft">Thank you. Get well soon.</div>
</body></html>`
    const f = document.createElement('iframe')
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
    document.body.appendChild(f)
    const d = f.contentDocument
    if (!d) return say('Could not open print view')
    d.open()
    d.write(html)
    d.close()
    setTimeout(() => {
      f.contentWindow?.focus()
      f.contentWindow?.print()
      setTimeout(() => f.remove(), 5000)
    }, 300)
  }
  function printBill() {
    if (cart.length === 0) return say('Add medicines first')
    if (cart.some((l) => l.qty < 1)) return say('Enter the quantity for every medicine')
    printReceipt(draft())
  }

  async function cleanData() {
    setBusy(true)
    const { error } = await createClient().rpc('clear_sales_data')
    if (error) say(error.message || 'Something went wrong')
    else { say('All sales data cleared'); setModal(null); setSure(''); await load() }
    setBusy(false)
  }

  function custCheck() {
    if (!cust.name.trim()) return 'Customer name is required.'
    if (cust.phone.replace(/\D/g, '').length < 10) return 'Enter a valid phone number (at least 10 digits).'
    return ''
  }

  async function complete() {
    if (cart.length === 0) return setErr('Add at least one medicine to the bill.')
    if (cart.some((l) => l.qty < 1)) return setErr('Enter the quantity for every medicine (0 is not allowed).')
    const ce = custCheck()
    if (ce) { setCustErr(ce); setModal('cust'); return }
    setBusy(true)
    setErr('')
    const snap = draft()
    const { data, error } = await createClient().rpc('complete_sale', {
      p_customer_name: cust.name,
      p_customer_phone: cust.phone,
      p_discount_percent: pct,
      p_salesman_name: salesman,
      p_items: Object.values(
        cart.reduce((o, l) => {
          o[l.id] = { medicine_id: l.id, qty: (o[l.id]?.qty || 0) + l.qty * per(l) }
          return o
        }, {} as Record<string, { medicine_id: string; qty: number }>)
      ),
    })
    if (error) {
      setErr(error.message || 'Something went wrong')
      await load()
    } else {
      const r = data as { invoice_no: string; subtotal: number; discount_amount: number; total: number; created_at: string }
      setReceipt({ ...snap, invoice: r.invoice_no, date: stamp(new Date(r.created_at)), subtotal: Number(r.subtotal), disc: Number(r.discount_amount), total: Number(r.total), draft: false })
      setModal('done')
      clearBill()
      await load()
    }
    setBusy(false)
  }

  if (!user) return null

  return (
    <div className={tkFont.variable} style={{ display: 'contents' }}>
      <div className="hd">
        <div className="sm-title">
          <span className="sm-badge"><Icon d={CART} /></span>
          <div>
            <h1>Sales &amp; Billing</h1>
            <p>Create new bill and manage sales transactions.</p>
          </div>
        </div>
        <div className="sm-crumb">
          <Ic n="home" /><Link href="/dashboard">Dashboard</Link><span>&rsaquo;</span><b>Sales &amp; Billing</b>
        </div>
      </div>

      <div className="cards">
        <div className="cd b"><span className="cd-ic"><Icon d={CART} /></span><div><h4>Today&apos;s Sales</h4><strong>{taka(todaySales)}</strong><small>{isAdmin ? 'All salesmen' : 'Your sales'}</small></div></div>
        <div className="cd g"><span className="cd-ic"><Icon d={BILLS} /></span><div><h4>Total Bills</h4><strong>{todays.length}</strong><small>Today</small></div></div>
        <div className="cd am"><span className="cd-ic"><Icon d={USERS} /></span><div><h4>Customers</h4><strong>{customers}</strong><small>Today</small></div></div>
        {isAdmin && (
          <div className="cd rd"><span className="cd-ic"><Icon d={MONEY} /></span><div><h4>Total Profit</h4><strong>{taka(todayProfit)}</strong><small>Today. Admin only</small></div></div>
        )}
      </div>

      <div className="sb-grid">
        {/* Left: medicine search + list */}
        <section className="pn sb-card">
          <div className="sb-head"><h3>Search Medicine</h3></div>
          <div className="sm-search sb-search">
            <Ic n="search" />
            <input placeholder="Type medicine name or batch no, press Enter to add..." value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onSearchKey} aria-label="Search medicine" />
          </div>
          <div className="mc-tabs">
            {CATS.map(([v, l, d]) => (
              <button key={v} className={`t-${v}${cat === v ? ' on' : ''}`} onClick={() => setCat(v)}><Icon d={d} />{l}</button>
            ))}
          </div>
          <div className="sb-list">
            <table className="sm-table">
              <thead><tr><th>#</th><th>Medicine Name</th><th>Company</th><th>Stock</th><th>Unit Price</th><th>Action</th></tr></thead>
              <tbody>
                {list.length === 0 && <tr><td colSpan={6} className="sm-empty">{loading ? 'Loading...' : 'No medicines found.'}</td></tr>}
                {list.map((m, i) => {
                  const dead = m.stock_qty <= 0 || isExpired(m)
                  return (
                    <tr key={m.id}>
                      <td>{i + 1}</td>
                      <td><b>{m.name}</b></td>
                      <td>{m.company_id ? cname[m.company_id] || '-' : '-'}</td>
                      <td><span className={`sb-stk${m.stock_qty <= 0 || isExpired(m) ? ' out' : m.stock_qty <= m.min_stock ? ' low' : ''}`}>{isExpired(m) ? 'Expired' : m.stock_qty}</span>{m.pieces_per_box > 1 && !isExpired(m) && <small className="sm-time">{Math.floor(m.stock_qty / m.pieces_per_box)} box + {m.stock_qty % m.pieces_per_box} pcs</small>}</td>
                      <td>{taka(m.selling_price)}{m.pieces_per_box > 1 && <small className="sm-time">Box: {taka(m.selling_price * m.pieces_per_box)}</small>}</td>
                      <td>
                        <div className="sb-adds">
                          <button className="sb-add" disabled={dead} onClick={() => add(m, 'pcs')}><Ic n="plus" />{m.pieces_per_box > 1 ? 'Pcs' : 'Add'}</button>
                          {m.pieces_per_box > 1 && <button className="sb-add" disabled={dead} onClick={() => add(m, 'box')}><Icon d={BOXD} />Box</button>}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right: current bill */}
        <section className="pn sb-card sb-bill">
          <div className="sb-bill-hd">
            <span>Current Bill</span>
            <small><Icon d={CLOCK} /> {stamp(new Date())}</small>
          </div>
          {cust.name.trim() && cust.phone.trim()
            ? <div className="sb-cust">Customer: <b>{cust.name}</b> | {cust.phone}</div>
            : <div className="sb-cust warn">Customer name and phone are required for every bill. Click Customer Details.</div>}
          <div className="sb-bill-body">
            <table className="sm-table">
              <thead><tr><th>#</th><th>Medicine Name</th><th>Qty</th><th>Unit Price</th><th>Total</th><th>Action</th></tr></thead>
              <tbody>
                {cart.length === 0 && <tr><td colSpan={6} className="sm-empty">No medicine added yet. Click Add on a medicine.</td></tr>}
                {cart.map((l, i) => (
                  <tr key={lk(l)}>
                    <td>{i + 1}</td>
                    <td><b>{l.name}</b><span className="sb-unit">{l.unit === 'box' ? `Box (${l.ppb} pcs)` : 'Pcs'}</span></td>
                    <td><input className="sb-qty" type="number" inputMode="numeric" min={0} max={maxQty(l)} placeholder="0" value={qtyEdit[lk(l)] ?? l.qty} onFocus={(e) => e.target.select()} onChange={(e) => typeQty(l, e.target.value)} onBlur={() => doneQty(l)} aria-label={`Quantity for ${l.name}`} /></td>
                    <td>{taka(unitPrice(l))}</td>
                    <td>{taka(unitPrice(l) * l.qty)}</td>
                    <td><button className="sm-ib del" aria-label="Remove" onClick={() => setCart((c) => c.filter((x) => lk(x) !== lk(l)))}><Ic n="trash" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="sb-sum">
            <div><span>Subtotal</span><b>{taka(subtotal)}</b></div>
            <div>
              <span>Discount</span>
              <span className="sb-dwrap">
                <input id="sb-disc" className="sb-dinp" type="number" min={0} max={dmode === 'pct' ? 100 : undefined} step="any" inputMode="decimal" placeholder="0" value={dval} onChange={(e) => setDval(e.target.value)} aria-label="Discount" />
                <span className="sb-seg">
                  <button type="button" className={dmode === 'amt' ? 'on' : ''} onClick={() => setDmode('amt')} aria-label="Discount in taka"><span className="tk"><i>৳</i></span></button>
                  <button type="button" className={dmode === 'pct' ? 'on' : ''} onClick={() => setDmode('pct')} aria-label="Discount in percent">%</button>
                </span>
              </span>
              <b>{taka(disc)}</b>
            </div>
          </div>
          <div className="sb-total"><span>Total Amount</span><span>{taka(total)}</span></div>
          {err && <p className="sb-err" role="alert">{err}</p>}
        </section>
      </div>

      <div className="sb-actions">
        <button className="sb-btn" onClick={() => { setCustErr(''); setModal('cust') }}><Icon d={USERADD} />Customer Details</button>
        <button className="sb-btn" onClick={() => document.getElementById('sb-disc')?.focus()}><Icon d={TAG} />Apply Discount</button>
        <button className="sb-btn" onClick={printBill}><Icon d={PRINT} />Print Bill</button>
        <select className="sb-paper" value={paper} onChange={(e) => pickPaper(e.target.value as '80' | '58')} aria-label="Receipt paper width">
          <option value="80">80mm paper</option>
          <option value="58">58mm paper</option>
        </select>
        <button className="sb-btn" onClick={hold}><Icon d={HOLD} />Hold Bill</button>
        {held.length > 0 && <button className="sb-btn" onClick={resume}>Resume Held ({held.length})</button>}
        <span className="sb-spacer" />
        <button className="sb-btn red" onClick={clearBill}><Icon d={REFRESH} />Clear</button>
        <button className="sb-btn green" onClick={complete} disabled={busy}><Icon d={OKAY} />{busy ? 'Please wait...' : 'Complete Sale'}</button>
      </div>

      {/* Admin only: who sold how much */}
      {isAdmin && (
        <section className="pn sb-card sb-gap">
          <div className="sb-head">
            <h3>Sales by Salesman</h3>
            <select className="sb-qty" style={{ width: 'auto' }} value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Period">
              <option value="today">Today</option>
              <option value="week">Last 7 days</option>
              <option value="month">This month</option>
              <option value="all">All time</option>
            </select>
          </div>
          <div className="sm-scroll">
            <table className="sm-table">
              <thead><tr><th>#</th><th>Salesman</th><th>Bills</th><th>Total Sales</th><th>Profit</th></tr></thead>
              <tbody>
                {perSalesman.length === 0 && <tr><td colSpan={5} className="sm-empty">{loading ? 'Loading...' : 'No sales in this period.'}</td></tr>}
                {perSalesman.map((s, i) => (
                  <tr key={s.name + i}><td>{i + 1}</td><td><b>{s.name}</b></td><td>{s.bills}</td><td>{taka(s.total)}</td><td>{taka(s.profit)}</td></tr>
                ))}
                {perSalesman.length > 0 && (
                  <tr className="sb-total-row">
                    <td></td><td>Total</td>
                    <td>{perSalesman.reduce((a, s) => a + s.bills, 0)}</td>
                    <td>{taka(perSalesman.reduce((a, s) => a + s.total, 0))}</td>
                    <td>{taka(perSalesman.reduce((a, s) => a + s.profit, 0))}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {isAdmin && (
        <section className="pn sb-card sb-gap">
          <div className="sb-head"><h3>Admin Tools</h3></div>
          <h4 className="sb-sub">Shop details (printed on every receipt)</h4>
          <div className="sb-shop">
            <label>Shop name
              <input value={shopForm.shop_name} onChange={(e) => setShopForm({ ...shopForm, shop_name: e.target.value })} placeholder="e.g. Rahman Pharmacy" />
            </label>
            <label>Address
              <input value={shopForm.address} onChange={(e) => setShopForm({ ...shopForm, address: e.target.value })} placeholder="Shop address" />
            </label>
            <label>Phone
              <input value={shopForm.phone} onChange={(e) => setShopForm({ ...shopForm, phone: e.target.value })} placeholder="01XXXXXXXXX" />
            </label>
            <button className="sb-btn" onClick={saveShop} disabled={busy}>Save</button>
          </div>
          <h4 className="sb-sub">Clean demo data</h4>
          <p className="sb-note">Demo cleanup: removes every bill and sale record. Medicine stock is not changed.</p>
          <div style={{ marginTop: 12 }}>
            <button className="sb-btn red" onClick={() => { setSure(''); setModal('clean') }}><Ic n="trash" />Clear All Sales Data</button>
          </div>
        </section>
      )}

      <div className="ft">
        <span>&copy; 2026 Pharmacy Management Software | University Project</span>
        <span>Healthier Community &bull; Brighter Tomorrow</span>
      </div>

      {modal === 'cust' && (
        <div className="sm-ov" onClick={() => setModal(null)}>
          <form className="sm-modal mc-modal" onClick={(e) => e.stopPropagation()} onSubmit={(e) => {
            e.preventDefault()
            const ce = custCheck()
            if (ce) setCustErr(ce)
            else { setCustErr(''); setModal(null) }
          }}>
            <button type="button" className="sm-x" aria-label="Close" onClick={() => setModal(null)}><Ic n="x" /></button>
            <h2>Customer Details</h2>
            <p className="sm-note">Name and phone number are required for every bill.</p>
            <div className="mc-grid">
              <label>Customer name
                <input autoFocus required value={cust.name} onChange={(e) => setCust({ ...cust, name: e.target.value })} placeholder="e.g. Rahim Uddin" />
              </label>
              <label>Phone
                <input required type="tel" inputMode="tel" value={cust.phone} onChange={(e) => setCust({ ...cust, phone: e.target.value })} placeholder="01XXXXXXXXX" />
              </label>
            </div>
            {custErr && <p className="sm-err" role="alert">{custErr}</p>}
            <div className="sm-btns">
              <button type="button" className="sm-cancel" onClick={() => { setCust(EMPTY_CUST); setCustErr(''); setModal(null) }}>Clear</button>
              <button type="submit" className="sm-save">Save</button>
            </div>
          </form>
        </div>
      )}

      {modal === 'clean' && (
        <div className="sm-ov" onClick={() => setModal(null)}>
          <div className="sm-modal" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="sm-x" aria-label="Close" onClick={() => setModal(null)}><Ic n="x" /></button>
            <h2>Clear all sales data</h2>
            <p className="sm-note">This permanently deletes all bills, sales history and profit records. It cannot be undone. Type <b>DELETE</b> to confirm.</p>
            <label>Confirm
              <input autoFocus value={sure} onChange={(e) => setSure(e.target.value)} placeholder="DELETE" />
            </label>
            <div className="sm-btns">
              <button type="button" className="sm-cancel" onClick={() => setModal(null)}>Cancel</button>
              <button type="button" className="sm-save danger" disabled={sure !== 'DELETE' || busy} onClick={cleanData}>{busy ? 'Please wait...' : 'Delete everything'}</button>
            </div>
          </div>
        </div>
      )}

      {modal === 'done' && receipt && (
        <div className="sm-ov" onClick={() => setModal(null)}>
          <div className="sm-modal mc-modal" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="sm-x" aria-label="Close" onClick={() => setModal(null)}><Ic n="x" /></button>
            <h2>Sale completed</h2>
            <p className="sm-note">Invoice <b>#{receipt.invoice}</b> saved. Total <b>{taka(receipt.total)}</b>.</p>
            <div className="sm-btns">
              <button type="button" className="sm-cancel" onClick={() => setModal(null)}>Close</button>
              <button type="button" className="sm-save" onClick={() => receipt && printReceipt(receipt)}>Print Receipt</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="sm-toast" role="status">{toast}</div>}
    </div>
  )
}
