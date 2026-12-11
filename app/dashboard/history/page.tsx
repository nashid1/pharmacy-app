'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Hind_Siliguri } from 'next/font/google'
import { createClient } from '../../../utils/supabase/client'
import { useUser } from '../user-context'
import { Ic } from '../icons'
import '../salesmen/salesmen.css'
import '../medicines/medicines.css'
import './history.css'

type Sale = {
  id: string
  invoice_no: string
  salesman_id: string | null
  salesman_name: string | null
  customer_name: string | null
  customer_phone?: string | null
  total: number
  created_at: string
}
type Item = { name: string; qty: number; price: number; total: number }
type View = { s: Sale; items: Item[] | null }
type Shop = { shop_name: string; address: string; phone: string }

const PER = 8
const tkFont = Hind_Siliguri({ subsets: ['bengali', 'latin'], weight: ['500', '600', '700'], variable: '--tk-font' })

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ic" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}
const HIST = 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2'
const CART = 'M6 6h15l-1.5 9h-12ZM6 6 5 3H2M9 20h.01M18 20h.01'
const MONEY = 'M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6'
const CAL = 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z'
const USERS = 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8'
const CHECK = 'M22 11.1V12a10 10 0 1 1-5.9-9.1M22 4 12 14l-3-3'
const EYE = 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z'
const DL = 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3'
const PRINT = 'M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z'

const TZ = 'Asia/Dhaka'
const ymd = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: TZ })
const when = (s: string) => {
  const d = new Date(s)
  const date = d.toLocaleDateString('en-GB', { timeZone: TZ, day: '2-digit', month: 'short', year: 'numeric' })
  const time = d.toLocaleTimeString('en-US', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: true })
  return `${date}, ${time}`
}
const money = (n: number) => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const taka = (n: number) => <span className="tk"><i>৳</i>{money(n)}</span>

export default function SalesHistory() {
  const user = useUser()
  const isAdmin = user?.role === 'admin'
  const [rows, setRows] = useState<Sale[]>([])
  const [profits, setProfits] = useState<Record<string, number>>({})
  const [mname, setMname] = useState<Record<string, string>>({})
  const [shop, setShop] = useState<Shop>({ shop_name: 'My Pharmacy', address: '', phone: '' })
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [man, setMan] = useState('all')
  const [page, setPage] = useState(1)
  const [view, setView] = useState<View | null>(null)
  const [del, setDel] = useState<Sale | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [toast, setToast] = useState('')

  const load = useCallback(async () => {
    const db = createClient()
    const cols = isAdmin
      ? 'id, invoice_no, salesman_id, salesman_name, customer_name, customer_phone, total, created_at'
      : 'id, invoice_no, salesman_id, salesman_name, customer_name, total, created_at'
    const [s, m, sh] = await Promise.all([
      db.from('sales').select(cols).order('created_at', { ascending: false }).limit(5000),
      db.from('medicines').select('id, name'),
      db.from('shop_settings').select('shop_name, address, phone').eq('id', 1).maybeSingle(),
    ])
    if (!s.error) setRows(((s.data || []) as unknown as Sale[]).map((x) => ({ ...x, total: Number(x.total) })))
    if (!m.error) {
      const o: Record<string, string> = {}
      ;(m.data || []).forEach((x: { id: string; name: string }) => { o[x.id] = x.name })
      setMname(o)
    }
    if (sh.data) setShop({ shop_name: sh.data.shop_name || 'My Pharmacy', address: sh.data.address || '', phone: sh.data.phone || '' })
    if (isAdmin) {
      const p = await db.from('sale_costs').select('sale_id, profit').limit(5000)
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

  const salesmen = useMemo(
    () => Array.from(new Set(rows.map((r) => r.salesman_name || 'Unknown'))).sort(),
    [rows]
  )

  // date + salesman filter (used for the cards and the summary)
  const base = useMemo(
    () =>
      rows.filter((r) => {
        const d = ymd(new Date(r.created_at))
        if (from && d < from) return false
        if (to && d > to) return false
        if (man !== 'all' && (r.salesman_name || 'Unknown') !== man) return false
        return true
      }),
    [rows, from, to, man]
  )

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return base
    return base.filter((r) =>
      [r.invoice_no, r.customer_name, isAdmin ? r.customer_phone : '', r.salesman_name].some((v) => (v || '').toLowerCase().includes(s))
    )
  }, [base, q, isAdmin])

  const revenue = base.reduce((a, r) => a + r.total, 0)
  const customers = new Set(base.map((r) => ((isAdmin && r.customer_phone) || r.customer_name || '').trim().toLowerCase()).filter(Boolean)).size
  const profit = base.reduce((a, r) => a + (profits[r.id] || 0), 0)

  const summary = useMemo(() => {
    const o: Record<string, { bills: number; total: number; profit: number }> = {}
    base.forEach((r) => {
      const k = r.salesman_name || 'Unknown'
      o[k] = o[k] || { bills: 0, total: 0, profit: 0 }
      o[k].bills += 1
      o[k].total += r.total
      o[k].profit += profits[r.id] || 0
    })
    return Object.entries(o).sort((a, b) => b[1].total - a[1].total)
  }, [base, profits])

  const pages = Math.max(1, Math.ceil(filtered.length / PER))
  const cur = Math.min(page, pages)
  const shown = filtered.slice((cur - 1) * PER, cur * PER)
  const cols = isAdmin ? 9 : 7

  function say(m: string) {
    setToast(m)
    setTimeout(() => setToast(''), 3000)
  }

  async function getItems(s: Sale): Promise<Item[] | null> {
    const r = await createClient().from('sale_items').select('*').eq('sale_id', s.id)
    if (r.error) return null
    const g = (o: Record<string, unknown>, ...k: string[]) => {
      for (const x of k) if (o[x] !== undefined && o[x] !== null) return o[x]
      return undefined
    }
    return ((r.data || []) as Record<string, unknown>[]).map((o) => {
      const qty = Number(g(o, 'qty', 'quantity') ?? 0)
      const price = Number(g(o, 'unit_price', 'price', 'selling_price') ?? 0)
      return {
        name: String(g(o, 'medicine_name', 'name', 'item_name') ?? mname[String(g(o, 'medicine_id'))] ?? 'Medicine'),
        qty,
        price,
        total: Number(g(o, 'line_total', 'total', 'amount') ?? qty * price),
      }
    })
  }

  async function openView(s: Sale) {
    setErr('')
    setView({ s, items: null })
    const items = await getItems(s)
    setView({ s, items: items || [] })
  }

  function printSale(s: Sale, items: Item[]) {
    let paper = '80'
    try { if (localStorage.getItem('paper') === '58') paper = '58' } catch {}
    const esc = (v: string) =>
      v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))
    const T = (n: number) => '৳' + money(n)
    const sub = items.reduce((a, i) => a + i.total, 0)
    const disc = sub > s.total ? sub - s.total : 0
    const lines = items.map((l, i) =>
      `<div class="it"><div class="nm">${i + 1}. ${esc(l.name)}</div><div class="rw"><span>${l.qty} pcs x ${T(l.price)}</span><span>${T(l.total)}</span></div></div>`
    ).join('')
    const cust = s.customer_name
      ? `<div>Customer: ${esc(s.customer_name)}${isAdmin && s.customer_phone ? ' | ' + esc(s.customer_phone) : ''}</div>` : ''
    const big = paper === '80'
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Receipt ${esc(s.invoice_no)}</title><style>
@page{size:${paper}mm auto;margin:0}
*{box-sizing:border-box}
html,body{margin:0;padding:0;background:#fff}
body{padding:3mm;font-family:'Nirmala UI','Hind Siliguri','Noto Sans Bengali',Arial,sans-serif;font-size:${big ? 12 : 11}px;line-height:1.35;color:#000}
.hd{text-align:center;margin-bottom:4px}.hd b{display:block;font-size:${big ? 15 : 13}px}.hd span{display:block}
.ln{border-top:1px dashed #000;margin:6px 0}
.rw{display:flex;justify-content:space-between;gap:8px}
.nm{font-weight:600}.it{margin-bottom:4px}
.tot{font-weight:700;font-size:${big ? 15 : 13}px;margin-top:4px}
.ft{text-align:center;margin-top:6px}
</style></head><body>
<div class="hd"><b>${esc(shop.shop_name)}</b>${shop.address ? `<span>${esc(shop.address)}</span>` : ''}${shop.phone ? `<span>Tel: ${esc(shop.phone)}</span>` : ''}<span>Sales Receipt</span></div>
<div>Invoice: <b>#${esc(s.invoice_no)}</b></div>
<div>${esc(when(s.created_at))}</div><div>Salesman: ${esc(s.salesman_name || '-')}</div>${cust}
<div class="ln"></div>${lines || '<div>Item details not available</div>'}<div class="ln"></div>
${items.length ? `<div class="rw"><span>Subtotal</span><span>${T(sub)}</span></div>` : ''}
${disc > 0 ? `<div class="rw"><span>Discount</span><span>-${T(disc)}</span></div>` : ''}
<div class="rw tot"><span>TOTAL</span><span>${T(s.total)}</span></div>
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

  function exportCsv() {
    const head = isAdmin
      ? ['Invoice', 'Customer', 'Phone', 'Salesman', 'Total', 'Profit', 'Date']
      : ['Invoice', 'Customer', 'Salesman', 'Total', 'Date']
    const lines = filtered.map((r) =>
      isAdmin
        ? [r.invoice_no, r.customer_name || '', r.customer_phone || '', r.salesman_name || '', r.total, profits[r.id] || 0, when(r.created_at)]
        : [r.invoice_no, r.customer_name || '', r.salesman_name || '', r.total, when(r.created_at)]
    )
    const csv = [head, ...lines].map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `sales-${ymd(new Date())}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function quickPrint(s: Sale) {
    const items = (await getItems(s)) || []
    printSale(s, items)
  }

  async function remove(e: React.FormEvent) {
    e.preventDefault()
    if (!del) return
    setBusy(true)
    setErr('')
    const { error } = await createClient().rpc('delete_sale', { p_sale_id: del.id })
    if (error) setErr(error.message || 'Something went wrong')
    else {
      say('Bill deleted')
      setDel(null)
      await load()
    }
    setBusy(false)
  }

  if (!user) return null

  const filterOn = from || to || man !== 'all' || q

  return (
    <div className={`hs-page ${tkFont.variable}`} style={{ display: 'contents' }}>
      <div className="hd">
        <div className="sm-title">
          <span className="sm-badge"><Icon d={HIST} /></span>
          <div>
            <h1>Sales History</h1>
            <p>View and manage all sales transactions.</p>
          </div>
        </div>
        <div className="sm-crumb">
          <Ic n="home" /><Link href="/dashboard">Dashboard</Link><span>&rsaquo;</span><b>Sales History</b>
        </div>
      </div>

      <div className="cards">
        {isAdmin && (
          <>
            <div className="cd b"><span className="cd-ic"><Icon d={CART} /></span><div><h4>Total Sales</h4><strong>{base.length}</strong><small>Bills</small></div></div>
            <div className="cd g"><span className="cd-ic"><Icon d={MONEY} /></span><div><h4>Total Revenue</h4><strong>{taka(profit)}</strong><small>Profit earned</small></div></div>
          </>
        )}
        <div className="cd am"><span className="cd-ic"><Icon d={USERS} /></span><div><h4>Total Customers</h4><strong>{customers}</strong><small>Unique customers</small></div></div>
        <div className="cd v"><span className="cd-ic"><Icon d={CHECK} /></span><div><h4>Paid Amount</h4><strong>{taka(revenue)}</strong><small>{isAdmin ? 'Total sell amount' : 'Your sales'}</small></div></div>
      </div>

      <section className="pn sm-panel hs-gap">
        <div className="hs-bar">
          <label className="hs-fb"><Icon d={CAL} /><span>From</span>
            <input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1) }} />
          </label>
          <label className="hs-fb"><Icon d={CAL} /><span>To</span>
            <input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1) }} />
          </label>
          {isAdmin && (
            <label className="hs-fb"><Icon d={USERS} /><span>Salesman</span>
              <select value={man} onChange={(e) => { setMan(e.target.value); setPage(1) }}>
                <option value="all">All Salesmen</option>
                {salesmen.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
          )}
          <div className="hs-fb hs-fs">
            <Ic n="search" />
            <input
              placeholder={isAdmin ? 'Search by invoice no, customer name or phone...' : 'Search by invoice no or customer name...'}
              value={q}
              onChange={(e) => { setQ(e.target.value); setPage(1) }}
              aria-label="Search sales"
            />
          </div>
          {filterOn && <button className="hs-btn ghost" onClick={() => { setQ(''); setFrom(''); setTo(''); setMan('all'); setPage(1) }}>Clear</button>}
          <button className="hs-btn" onClick={exportCsv} disabled={filtered.length === 0}><Icon d={DL} />Export</button>
        </div>

        <div className="sm-scroll">
          <table className="sm-table hs-table">
            <thead>
              <tr>
                <th>#</th><th>Invoice No</th><th>Customer Name</th>
                {isAdmin && <th>Phone</th>}
                <th>Salesman</th><th>Total Amount</th>
                {isAdmin && <th>Profit</th>}
                <th>Date &amp; Time</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 && (
                <tr><td colSpan={cols} className="sm-empty">{loading ? 'Loading...' : rows.length === 0 ? 'No sales yet.' : 'No sales match your filters.'}</td></tr>
              )}
              {shown.map((r, i) => (
                <tr key={r.id}>
                  <td>{(cur - 1) * PER + i + 1}</td>
                  <td><b className="hs-inv">{r.invoice_no}</b></td>
                  <td><span className="hs-av">{(r.customer_name || '?').trim().charAt(0)}</span>{r.customer_name || '-'}</td>
                  {isAdmin && <td>{r.customer_phone || '-'}</td>}
                  <td><span className="hs-chip">{r.salesman_name || '-'}</span></td>
                  <td><b>{taka(r.total)}</b></td>
                  {isAdmin && <td><span className="hs-pf-pill">{taka(profits[r.id] || 0)}</span></td>}
                  <td>{when(r.created_at)}</td>
                  <td>
                    <div className="sm-acts">
                      <button className="sm-ib" title="View" aria-label="View" onClick={() => openView(r)}><Icon d={EYE} /></button>
                      <button className="sm-ib" title="Print" aria-label="Print" onClick={() => quickPrint(r)}><Icon d={PRINT} /></button>
                      {isAdmin && (
                        <button className="sm-ib del" title="Delete" aria-label="Delete" onClick={() => { setErr(''); setDel(r) }}><Ic n="trash" /></button>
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
              ? 'Showing 0 entries'
              : `Showing ${(cur - 1) * PER + 1} to ${(cur - 1) * PER + shown.length} of ${filtered.length} entries`}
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

      {isAdmin && (
        <section className="pn sm-panel hs-gap">
          <div className="hs-head">
            <h3>Salesman Summary</h3>
            <span className="hs-note">Who sold how much, and the profit made. Click a salesman to see their bills.</span>
          </div>
          <div className="sm-scroll">
            <table className="sm-table">
              <thead><tr><th>#</th><th>Salesman</th><th>Bills</th><th>Total Sell</th><th>Share</th><th>Profit</th></tr></thead>
              <tbody>
                {summary.length === 0 && <tr><td colSpan={6} className="sm-empty">{loading ? 'Loading...' : 'No sales in this range.'}</td></tr>}
                {summary.map(([name, v], i) => (
                  <tr key={name} className="hs-click" onClick={() => { setMan(name); setPage(1) }}>
                    <td><span className={`hs-rank r${Math.min(i + 1, 4)}`}>{i + 1}</span></td>
                    <td><b>{name}</b></td>
                    <td>{v.bills}</td>
                    <td><b>{taka(v.total)}</b></td>
                    <td>
                      <div className="hs-share"><i style={{ width: `${revenue > 0 ? Math.round((v.total / revenue) * 100) : 0}%` }} /></div>
                      <small className="hs-pct">{revenue > 0 ? Math.round((v.total / revenue) * 100) : 0}%</small>
                    </td>
                    <td><span className="hs-pf-pill">{taka(v.profit)}</span></td>
                  </tr>
                ))}
                {summary.length > 0 && (
                  <tr className="hs-sum">
                    <td></td><td>Total</td><td>{base.length}</td><td>{taka(revenue)}</td><td></td><td className="hs-profit">{taka(profit)}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <div className="ft">
        <span>&copy; 2026 Pharmacy Management Software | University Project</span>
        <span>Healthier Community &bull; Brighter Tomorrow</span>
      </div>

      {view && (
        <div className="sm-ov" onClick={() => setView(null)}>
          <div className="sm-modal mc-modal" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="sm-x" aria-label="Close" onClick={() => setView(null)}><Ic n="x" /></button>
            <h2>Bill #{view.s.invoice_no}</h2>
            <div className="hs-dl">
              <div><span>Date</span><b>{when(view.s.created_at)}</b></div>
              <div><span>Salesman</span><b>{view.s.salesman_name || '-'}</b></div>
              <div><span>Customer</span><b>{view.s.customer_name || '-'}</b></div>
              {isAdmin && <div><span>Phone</span><b>{view.s.customer_phone || '-'}</b></div>}
            </div>
            <div className="sm-scroll">
              <table className="sm-table hs-items">
                <thead><tr><th>Medicine</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead>
                <tbody>
                  {view.items === null && <tr><td colSpan={4} className="sm-empty">Loading...</td></tr>}
                  {view.items && view.items.length === 0 && <tr><td colSpan={4} className="sm-empty">Item details are not available for this bill.</td></tr>}
                  {view.items && view.items.map((l, i) => (
                    <tr key={i}><td><b>{l.name}</b></td><td>{l.qty}</td><td>{taka(l.price)}</td><td>{taka(l.total)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="hs-total"><span>Total</span><b>{taka(view.s.total)}</b></div>
            {isAdmin && <div className="hs-total hs-pf"><span>Profit</span><b>{taka(profits[view.s.id] || 0)}</b></div>}
            <div className="sm-btns">
              <button type="button" className="sm-cancel" onClick={() => setView(null)}>Close</button>
              <button type="button" className="sm-save" disabled={view.items === null} onClick={() => view.items && printSale(view.s, view.items)}>Print</button>
            </div>
          </div>
        </div>
      )}

      {del && (
        <div className="sm-ov" onClick={() => setDel(null)}>
          <form className="sm-modal" onClick={(e) => e.stopPropagation()} onSubmit={remove}>
            <button type="button" className="sm-x" aria-label="Close" onClick={() => setDel(null)}><Ic n="x" /></button>
            <h2>Delete bill</h2>
            <p className="sm-note">Delete bill <b>#{del.invoice_no}</b> ({del.customer_name || 'no customer'})? This removes it from sales history and cannot be undone. Medicine stock is not changed.</p>
            {err && <p className="sm-err" role="alert">{err}</p>}
            <div className="sm-btns">
              <button type="button" className="sm-cancel" onClick={() => setDel(null)}>Cancel</button>
              <button type="submit" className="sm-save danger" disabled={busy}>{busy ? 'Please wait...' : 'Delete'}</button>
            </div>
          </form>
        </div>
      )}

      {toast && <div className="sm-toast" role="status">{toast}</div>}
    </div>
  )
}
