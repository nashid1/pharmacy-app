'use client'
import { useEffect, useState } from 'react'
import { useUser } from './user-context'
import { Ic } from './icons'

// Sample data (real data from the database will replace this later)
const RECENT = [
  ['INV-00125', '18 Oct, 10:32 AM', '1,250'],
  ['INV-00124', '18 Oct, 09:15 AM', '980'],
  ['INV-00123', '18 Oct, 08:47 AM', '2,350'],
  ['INV-00122', '17 Oct, 06:20 PM', '760'],
  ['INV-00121', '17 Oct, 04:12 PM', '1,480'],
]
const STOCK = [
  ['Paracetamol 500mg', 'Square', 'SQ-2025-01', '12', '12-2026', 'low', 'Low Stock'],
  ['Amoxicillin 500mg', 'Renata', 'RN-2025-06', '45', '06-2027', 'normal', 'Normal'],
  ['Metformin 850mg', 'ACI', 'ACI-2024-12', '8', '11-2026', 'low', 'Low Stock'],
  ['Omeprazole 20mg', 'Incepta', 'INC-2025-03', '60', '03-2027', 'normal', 'Normal'],
  ['Vitamin B Complex', 'Renata', 'RN-2024-09', '3', '09-2026', 'near', 'Near Expiry'],
]
const DAYS = ['12 Oct', '13 Oct', '14 Oct', '15 Oct', '16 Oct', '17 Oct', '18 Oct']
const SALES = [7.5, 10.5, 9, 11.5, 14, 11.5, 15]
const PROFIT = [5, 6.8, 5, 6.5, 9.5, 6.8, 8.3]

function SalesChart() {
  const x = (i: number) => 56 + i * 88
  const y = (v: number) => 200 - v * 9
  const pts = (a: number[]) => a.map((v, i) => `${x(i)},${y(v)}`).join(' ')
  return (
    <svg viewBox="0 0 620 240" width="100%" role="img" aria-label="Sales and profit for the last 7 days">
      {[0, 5, 10, 15, 20].map((v) => (
        <g key={v}>
          <line x1="48" x2="600" y1={y(v)} y2={y(v)} stroke="#e3ebf7" />
          <text x="40" y={y(v) + 4} fontSize="12" fill="#5b6f93" textAnchor="end">{v === 0 ? '0' : `${v}K`}</text>
        </g>
      ))}
      <polygon points={`${x(0)},200 ${pts(SALES)} ${x(6)},200`} fill="#1363d6" opacity=".08" />
      <polyline points={pts(SALES)} fill="none" stroke="#1363d6" strokeWidth="2.5" />
      <polyline points={pts(PROFIT)} fill="none" stroke="#18a96b" strokeWidth="2.5" />
      {SALES.map((v, i) => <circle key={`s${i}`} cx={x(i)} cy={y(v)} r="4" fill="#1363d6" />)}
      {PROFIT.map((v, i) => <circle key={`p${i}`} cx={x(i)} cy={y(v)} r="4" fill="#18a96b" />)}
      {DAYS.map((d, i) => <text key={d} x={x(i)} y="224" fontSize="12" fill="#5b6f93" textAnchor="middle">{d}</text>)}
    </svg>
  )
}

export default function Dashboard() {
  const user = useUser()
  const [now, setNow] = useState<Date | null>(null)

  useEffect(() => { setNow(new Date()) }, [])

  if (!user) return null

  const title = user.role === 'admin' ? 'Admin Dashboard' : 'Salesman Dashboard'
  const dateText = now ? now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : ''
  const timeText = now ? now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : ''

  return (
    <>
      <div className="hd">
        <div>
          <h1>{title}</h1>
          <p>Welcome back, {user.name}! Here&rsquo;s what&rsquo;s happening with your pharmacy today.</p>
        </div>
        <div className="dt">
          <b><Ic n="cal" />{dateText}</b>
          <small>{timeText}</small>
        </div>
      </div>

      <div className="cards">
        <div className="cd b"><span className="cd-ic"><Ic n="pill" /></span><div><h4>Total Medicines</h4><strong>120</strong><small>+5 this week</small></div></div>
        <div className="cd g"><span className="cd-ic"><Ic n="dollar" /></span><div><h4>Today&rsquo;s Sales</h4><strong>৳ 8,500</strong><small>+12% from yesterday</small></div></div>
        <div className="cd o"><span className="cd-ic"><Ic n="box" /></span><div><h4>Low Stock</h4><strong>08</strong><small>Needs attention</small></div></div>
        <div className="cd r"><span className="cd-ic"><Ic n="cal" /></span><div><h4>Expiry Alerts</h4><strong>05</strong><small>Within 30 days</small></div></div>
      </div>

      <div className="grid">
        <section className="pn a-sales">
          <h3><span><Ic n="chart" />Sales Overview</span></h3>
          <div className="legend"><span><i style={{ background: '#1363d6' }} />Sales Amount</span><span><i style={{ background: '#18a96b' }} />Profit</span></div>
          <SalesChart />
        </section>

        <section className="pn a-recent">
          <h3><span><Ic n="cart" />Recent Sales</span><a href="#">View All</a></h3>
          <table>
            <thead><tr><th>Invoice No.</th><th>Date &amp; Time</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>
              {RECENT.map((r) => (
                <tr key={r[0]}><td>{r[0]}</td><td>{r[1]}</td><td>৳ {r[2]}</td><td><span className="chip paid">Paid</span></td></tr>
              ))}
            </tbody>
          </table>
        </section>

        <div className="a-side">
          <section className="pn">
            <h3><span>Quick Actions</span></h3>
            <div className="qa">
              <button><Ic n="pill" />Add Medicine</button>
              <button><Ic n="building" />Add Company</button>
              <button><Ic n="box" />Add Stock</button>
              <button><Ic n="cart" />Create Sale</button>
              <button><Ic n="chart" />View Reports</button>
              <button><Ic n="file" />Generate Invoice</button>
            </div>
          </section>
          <section className="pn">
            <h3><span><Ic n="bell" />Alerts</span><a href="#">View All</a></h3>
            <div className="al"><span className="dot" style={{ background: '#fff0d6', color: '#b45309' }}><Ic n="alert" /></span><div>5 medicines are near expiry<small>(within 30 days)</small></div></div>
            <div className="al"><span className="dot" style={{ background: '#fff0d6', color: '#b45309' }}><Ic n="box" /></span><div>8 items are low in stock<small>(below minimum level)</small></div></div>
            <div className="al"><span className="dot" style={{ background: '#fde0e3', color: '#b4232a' }}><Ic n="alert" /></span><div>1 medicine is already expired<small>(immediate attention)</small></div></div>
          </section>
        </div>

        <section className="pn a-stock">
          <h3><span><Ic n="box" />Stock Status</span><a href="#">View All</a></h3>
          <table>
            <thead><tr><th>Medicine Name</th><th>Company</th><th>Batch No.</th><th>Qty</th><th>Expiry</th><th>Status</th></tr></thead>
            <tbody>
              {STOCK.map((s) => (
                <tr key={s[2]}><td>{s[0]}</td><td>{s[1]}</td><td>{s[2]}</td><td>{s[3]}</td><td>{s[4]}</td><td><span className={`chip ${s[5]}`}>{s[6]}</span></td></tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="pn a-sum">
          <h3><span><Ic n="chart" />Daily Summary</span></h3>
          <div className="sum">
            <div><small>Total Sales</small><strong>৳ 8,500</strong></div>
            <div><small>Total Profit</small><strong>৳ 2,300</strong></div>
            <div><small>Total Items Sold</small><strong>48</strong></div>
          </div>
        </section>
      </div>

      <div className="ft">
        <span>&copy; 2026 Pharmacy Management Software | University Project</span>
        <span>Secure | Fast | Reliable</span>
      </div>
    </>
  )
}
