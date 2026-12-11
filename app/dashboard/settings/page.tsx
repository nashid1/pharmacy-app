'use client'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '../../../utils/supabase/client'
import { useUser } from '../user-context'
import { Ic } from '../icons'
import '../salesmen/salesmen.css'
import '../medicines/medicines.css'
import '../profile/profile.css'
import './settings.css'

type Tab = 'general' | 'notify' | 'security' | 'backup' | 'system'
type NSet = { stock: boolean; expiry: boolean; sales: boolean; system: boolean }

const NDEF: NSet = { stock: true, expiry: true, sales: true, system: true }
const TZ = 'Asia/Dhaka'
const nice = (s: string) =>
  `${new Date(s).toLocaleDateString('en-US', { timeZone: TZ, month: 'short', day: 'numeric', year: 'numeric' })}, ${new Date(s).toLocaleTimeString('en-US', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: true })}`
const size = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ic" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}
const GEAR = 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z'
const BELL = 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0'
const SHIELD = 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10ZM9 12l2 2 4-4'
const DB = 'M12 8c4.4 0 8-1.3 8-3s-3.6-3-8-3-8 1.3-8 3 3.6 3 8 3ZM4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3'
const INFO = 'M12 16v-4M12 8h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z'
const SAVE = 'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2ZM17 21v-8H7v8M7 3v5h8'
const CLOUD = 'M12 13v8M8 17l4 4 4-4M20 17.6A5 5 0 0 0 18 8h-1.3A8 8 0 1 0 4 16.3'
const CAL = 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z'

const TABS: [Tab, string, string][] = [
  ['general', 'General Settings', GEAR],
  ['notify', 'Notification Settings', BELL],
  ['security', 'Security Settings', SHIELD],
  ['backup', 'Backup & Restore', DB],
  ['system', 'System Information', INFO],
]
const BACKUP_TABLES = ['companies', 'medicines', 'customers', 'sales', 'sale_items', 'sale_costs', 'stock_movements', 'shop_settings']

async function fetchAll(table: string, cols = '*'): Promise<unknown[] | null> {
  const db = createClient()
  const out: unknown[] = []
  for (let i = 0; i < 60; i++) {
    const r = await db.from(table).select(cols).range(i * 1000, i * 1000 + 999)
    if (r.error) return null
    const d = (r.data || []) as unknown[]
    out.push(...d)
    if (d.length < 1000) break
  }
  return out
}

export default function Settings() {
  const user = useUser()
  const isAdmin = user?.role === 'admin'
  const [tab, setTab] = useState<Tab>('general')
  const [uid, setUid] = useState('')
  const [shop, setShop] = useState({ shop_name: '', address: '', phone: '' })
  const [idle, setIdle] = useState('0')
  const [idleOk, setIdleOk] = useState(true)
  const [ns, setNs] = useState<NSet>(NDEF)
  const [busy, setBusy] = useState('')
  const [toast, setToast] = useState('')
  const [last, setLast] = useState<{ t: string; size: string } | null>(null)
  const [counts, setCounts] = useState<Record<string, number | null>>({})

  const load = useCallback(async () => {
    const db = createClient()
    const { data } = await db.auth.getUser()
    const id = data.user?.id || 'me'
    setUid(id)
    try {
      const s = localStorage.getItem(`alerts-set:${id}`)
      if (s) setNs({ ...NDEF, ...(JSON.parse(s) as Partial<NSet>) })
      const b = localStorage.getItem('last-backup')
      if (b) setLast(JSON.parse(b))
    } catch {}
    let r = await db.from('shop_settings').select('shop_name, address, phone, idle_minutes').eq('id', 1).maybeSingle()
    if (r.error) {
      setIdleOk(false)
      r = (await db.from('shop_settings').select('shop_name, address, phone').eq('id', 1).maybeSingle()) as typeof r
    }
    const d = r.data as { shop_name?: string; address?: string; phone?: string; idle_minutes?: number } | null
    if (d) {
      setShop({ shop_name: d.shop_name || '', address: d.address || '', phone: d.phone || '' })
      setIdle(String(d.idle_minutes || 0))
    }
  }, [])

  useEffect(() => {
    if (user && isAdmin) load()
  }, [user, isAdmin, load])

  useEffect(() => {
    if (tab !== 'system' || !isAdmin) return
    const db = createClient()
    const run = async () => {
      const o: Record<string, number | null> = {}
      const t = async (k: string, q: PromiseLike<{ count: number | null; error: unknown }>) => {
        const r = await q
        o[k] = r.error ? null : r.count ?? 0
      }
      await Promise.all([
        t('Medicines', db.from('medicines').select('*', { count: 'exact', head: true })),
        t('Medicine companies', db.from('companies').select('*', { count: 'exact', head: true })),
        t('Customers', db.from('customers').select('*', { count: 'exact', head: true })),
        t('Bills (sales)', db.from('sales').select('*', { count: 'exact', head: true })),
        t('Salesmen', db.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'salesman')),
      ])
      setCounts(o)
    }
    run()
  }, [tab, isAdmin])

  function say(m: string) {
    setToast(m)
    setTimeout(() => setToast(''), 3500)
  }

  async function saveGeneral(e: React.FormEvent) {
    e.preventDefault()
    setBusy('general')
    const { error } = await createClient().from('shop_settings').upsert({
      id: 1, shop_name: shop.shop_name.trim() || 'My Pharmacy', address: shop.address.trim(), phone: shop.phone.trim(),
    })
    say(error ? error.message || 'Something went wrong' : 'Settings saved')
    setBusy('')
  }

  async function saveSecurity(e: React.FormEvent) {
    e.preventDefault()
    setBusy('security')
    const { error } = await createClient().from('shop_settings').upsert({ id: 1, idle_minutes: Number(idle) || 0 })
    say(error ? error.message || 'Something went wrong' : 'Security settings saved')
    setBusy('')
  }

  function toggle(k: keyof NSet) {
    const next = { ...ns, [k]: !ns[k] }
    setNs(next)
    try { localStorage.setItem(`alerts-set:${uid}`, JSON.stringify(next)) } catch {}
  }

  async function backupNow() {
    setBusy('backup')
    try {
      const out: Record<string, unknown[]> = {}
      const failed: string[] = []
      for (const t of BACKUP_TABLES) {
        const rows = await fetchAll(t)
        if (rows === null) failed.push(t)
        else out[t] = rows
      }
      const people = await fetchAll('profiles', 'id, full_name, email, phone, role, status, salesman_code, created_at')
      if (people === null) failed.push('profiles')
      else out.profiles = people
      const now = new Date().toISOString()
      const blob = new Blob([JSON.stringify({ app: 'Pharmacy Management Software', created_at: now, skipped: failed, tables: out }, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `pharmacy-backup-${new Date().toLocaleDateString('en-CA', { timeZone: TZ })}.json`
      a.click()
      URL.revokeObjectURL(url)
      const info = { t: now, size: size(blob.size) }
      setLast(info)
      try { localStorage.setItem('last-backup', JSON.stringify(info)) } catch {}
      say(failed.length ? `Backup saved. Skipped: ${failed.join(', ')}` : 'Backup saved to your Downloads folder')
    } catch {
      say('Backup failed. Please try again.')
    }
    setBusy('')
  }

  if (!user) return null

  const header = (
    <div className="hd">
      <div className="sm-title">
        <span className="sm-badge"><Icon d={GEAR} /></span>
        <div>
          <h1>Settings</h1>
          <p>Customize your application settings.</p>
        </div>
      </div>
      <div className="sm-crumb">
        <Ic n="home" /><Link href="/dashboard">Dashboard</Link><span>&rsaquo;</span><b>Settings</b>
      </div>
    </div>
  )

  if (!isAdmin) {
    return (
      <>
        {header}
        <section className="pn sm-panel"><p className="sm-empty">Only admins can open Settings.</p></section>
      </>
    )
  }

  const NOTIFY: [keyof NSet, string][] = [
    ['stock', 'Low Stock Alerts'], ['expiry', 'Expiry Reminder'], ['sales', 'Sales Notifications'], ['system', 'System Notifications'],
  ]

  return (
    <>
      {header}

      <div className="se-grid">
        <nav className="pn se-nav" aria-label="Settings sections">
          {TABS.map(([v, l, d]) => (
            <button key={v} className={tab === v ? 'on' : ''} onClick={() => setTab(v)}><Icon d={d} />{l}</button>
          ))}
        </nav>

        <div className="se-main">
          {tab === 'general' && (
            <form className="pn pf-card" onSubmit={saveGeneral}>
              <div className="pf-h"><span><Icon d={GEAR} />General Settings</span></div>
              <div className="pf-body">
                <label className="se-row">Business Name
                  <input value={shop.shop_name} onChange={(e) => setShop({ ...shop, shop_name: e.target.value })} placeholder="e.g. Healthy Life Pharmacy" />
                </label>
                <label className="se-row">Address
                  <input value={shop.address} onChange={(e) => setShop({ ...shop, address: e.target.value })} placeholder="Shop address" />
                </label>
                <label className="se-row">Phone
                  <input value={shop.phone} onChange={(e) => setShop({ ...shop, phone: e.target.value })} placeholder="01XXXXXXXXX" />
                </label>
                <p className="se-note">These details are printed at the top of every receipt.</p>
                <div className="se-actions">
                  <button type="submit" className="pf-main se-btn" disabled={busy === 'general'}><Icon d={SAVE} />{busy === 'general' ? 'Please wait...' : 'Save Changes'}</button>
                </div>
              </div>
            </form>
          )}

          {tab === 'notify' && (
            <section className="pn pf-card">
              <div className="pf-h"><span><Icon d={BELL} />Notification Settings</span></div>
              <div className="pf-body">
                <div className="se-tg">
                  {NOTIFY.map(([k, l]) => (
                    <div key={k}>
                      <span>{l}</span>
                      <button className={`sm-sw${ns[k] ? ' on' : ''}`} role="switch" aria-checked={ns[k]} aria-label={l} onClick={() => toggle(k)}><i /></button>
                    </div>
                  ))}
                </div>
                <p className="se-note">These are the same switches as on the Alerts page and are saved on this device.</p>
              </div>
            </section>
          )}

          {tab === 'security' && (
            <form className="pn pf-card" onSubmit={saveSecurity}>
              <div className="pf-h"><span><Icon d={SHIELD} />Security Settings</span></div>
              <div className="pf-body">
                <label className="se-row">Auto Logout (inactivity)
                  <select value={idle} onChange={(e) => setIdle(e.target.value)}>
                    <option value="0">Off</option>
                    <option value="5">5 Minutes</option>
                    <option value="10">10 Minutes</option>
                    <option value="15">15 Minutes</option>
                    <option value="30">30 Minutes</option>
                    <option value="60">60 Minutes</option>
                  </select>
                </label>
                {!idleOk && <p className="sm-err">Auto logout needs the setup SQL to be run first (see the instructions).</p>}
                <p className="se-note">Everyone (admin and salesmen) is logged out after this long without clicking or typing. It starts working on the next page load. Password change and sign out from other devices are in Profile &amp; Security.</p>
                <div className="se-actions">
                  <button type="submit" className="pf-main se-btn" disabled={busy === 'security' || !idleOk}><Icon d={SHIELD} />{busy === 'security' ? 'Please wait...' : 'Update Security'}</button>
                </div>
              </div>
            </form>
          )}

          {tab === 'backup' && (
            <section className="pn pf-card">
              <div className="pf-h"><span><Icon d={DB} />Backup &amp; Restore</span></div>
              <div className="pf-body">
                <div className="se-info">
                  <div><Icon d={CAL} /><span>Last Backup</span><b>{last ? nice(last.t) : 'Never'}</b></div>
                  <div><Icon d={DB} /><span>Backup Size</span><b>{last ? last.size : '-'}</b></div>
                </div>
                <button className="se-green" onClick={backupNow} disabled={busy === 'backup'}><Icon d={CLOUD} />{busy === 'backup' ? 'Preparing backup...' : 'Backup Now'}</button>
                <p className="se-note">Downloads one file with all medicines, companies, customers, bills, stock history and settings. Keep it somewhere safe, for example on a pen drive. Backup is on this computer only, nothing is uploaded anywhere.</p>
                <p className="se-note"><b>Restore</b> is not in the app yet, because restoring over live data can damage it. To go back to an old copy, use <b>Database &gt; Backups</b> in your Supabase dashboard.</p>
              </div>
            </section>
          )}

          {tab === 'system' && (
            <section className="pn pf-card">
              <div className="pf-h"><span><Icon d={INFO} />System Information</span></div>
              <div className="pf-body">
                <div className="se-rows">
                  {[
                    ['Application', 'Pharmacy Management Software'],
                    ['Built with', 'Next.js and Supabase'],
                    ['Currency', 'Bangladeshi Taka (৳)'],
                    ['Timezone', 'Asia/Dhaka (GMT+6)'],
                    ['Logged in as', `${user.name} (Administrator)`],
                    ...Object.entries(counts).map(([k, v]) => [k, v === null ? 'Not available' : String(v)]),
                  ].map(([k, v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}
                </div>
              </div>
            </section>
          )}
        </div>
      </div>

      <div className="ft">
        <span>&copy; 2026 Pharmacy Management Software | University Project</span>
        <span>Healthier Community &bull; Brighter Tomorrow</span>
      </div>

      {toast && <div className="sm-toast" role="status">{toast}</div>}
    </>
  )
}
