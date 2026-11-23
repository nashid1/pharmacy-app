'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '../../utils/supabase/client'
import './dashboard.css'

const ICONS: Record<string, string> = {
  dash: 'M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  building: 'M4 21V4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v17M15 9h4a1 1 0 0 1 1 1v11M3 21h18M8 7h3M8 11h3M8 15h3',
  pill: 'M10.5 20.5a5 5 0 0 1-7-7l10-10a5 5 0 0 1 7 7zM8.5 8.5l7 7',
  box: 'M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8',
  cart: 'M3 3h2l2.4 12.4a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.8L20 7H6M9 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM18 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
  history: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2',
  chart: 'M5 20V11M12 20V4M19 20v-7',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  bell: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  gear: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
  file: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h6',
  plus: 'M12 5v14M5 12h14',
  alert: 'M12 3l10 18H2zM12 10v5M12 18h.01',
  cal: 'M5 5h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM4 10h16M8 3v4M16 3v4',
  dollar: 'M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
}

function Ic({ n }: { n: string }) {
  return <svg viewBox="0 0 24 24" className="ic" aria-hidden="true"><path d={ICONS[n]} /></svg>
}

type Role = 'admin' | 'salesman'
const BOTH: Role[] = ['admin', 'salesman']
const NAV: { k: string; i: string; roles: Role[] }[] = [
  { k: 'Dashboard', i: 'dash', roles: BOTH },
  { k: 'Salesman Management', i: 'users', roles: ['admin'] },
  { k: 'Medicine Companies', i: 'building', roles: ['admin'] },
  { k: 'Medicine Management', i: 'pill', roles: ['admin'] },
  { k: 'Stock Management', i: 'box', roles: ['admin'] },
  { k: 'Sales & Billing', i: 'cart', roles: BOTH },
  { k: 'Sales History', i: 'history', roles: BOTH },
  { k: 'Reports & Analytics', i: 'chart', roles: ['admin'] },
  { k: 'Customer Management', i: 'user', roles: BOTH },
  { k: 'Alerts & Notifications', i: 'bell', roles: BOTH },
  { k: 'Profile & Security', i: 'shield', roles: BOTH },
  { k: 'Settings', i: 'gear', roles: ['admin'] },
]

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
  const router = useRouter()
  const [role, setRole] = useState<Role | null>(null)
  const [name, setName] = useState('')
  const [now, setNow] = useState<Date | null>(null)
  const [active, setActive] = useState('Dashboard')

  useEffect(() => {
    setNow(new Date())
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) { router.replace('/'); return }
      const { data: p } = await supabase
        .from('profiles').select('role, full_name').eq('id', data.user.id).single()
      if (!p) { await supabase.auth.signOut(); router.replace('/'); return }
      setRole(p.role as Role)
      setName(p.full_name || (p.role === 'admin' ? 'Admin' : 'Salesman'))
    })
  }, [router])

  async function logout() {
    await createClient().auth.signOut()
    router.replace('/')
  }

  if (!role) return <div className="dh" style={{ padding: 40 }}>Loading...</div>

  const title = role === 'admin' ? 'Admin Dashboard' : 'Salesman Dashboard'
  const dateText = now ? now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : ''
  const timeText = now ? now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : ''

  return (
    <div className="dh">
      <header className="tb">
        <div className="tb-logo">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <path d="M32 8h36a8 8 0 0 1 8 8v16h16a8 8 0 0 1 8 8v28a8 8 0 0 1-8 8H76v8a8 8 0 0 1-8 8H32a8 8 0 0 1-8-8v-8H8a8 8 0 0 1-8-8V40a8 8 0 0 1 8-8h16V16a8 8 0 0 1 8-8z" fill="#1363d6" />
            <rect x="30" y="38" width="40" height="38" rx="6" fill="#fff" />
            <path d="M47 50h6v8h8v6h-8v8h-6v-8h-8v-6h8z" fill="#18a96b" />
          </svg>
          <div><b>Pharmacy</b><span>Management Software</span></div>
        </div>
        <div className="tb-search">
          <Ic n="search" />
          <input placeholder="Search medicine, company, batch, etc..." aria-label="Search" />
        </div>
        <div className="tb-right">
          <span className="bell"><Ic n="bell" /><i>3</i></span>
          <div className="me">
            <span className="me-av"><Ic n="user" /></span>
            <div><b>{name}</b><small>{role === 'admin' ? 'Administrator' : 'Salesman'}</small></div>
          </div>
          <button className="out" onClick={logout}><Ic n="logout" />Logout</button>
        </div>
      </header>

      <div className="bd">
        <aside className="sb">
          {NAV.filter((n) => n.roles.includes(role)).map((n) => (
            <button key={n.k} className={active === n.k ? 'nv on' : 'nv'} onClick={() => setActive(n.k)}>
              <Ic n={n.i} />{n.k}
            </button>
          ))}
          <div className="sb-quote">Better Health<br />Our Priority</div>
        </aside>

        <main className="mn">
          <div className="hd">
            <div>
              <h1>{title}</h1>
              <p>Welcome back, {name}! Here&rsquo;s what&rsquo;s happening with your pharmacy today.</p>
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
        </main>
      </div>
    </div>
  )
}