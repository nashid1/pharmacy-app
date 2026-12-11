'use client'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '../../../utils/supabase/client'
import { useUser } from '../user-context'
import { Ic } from '../icons'
import '../salesmen/salesmen.css'
import '../medicines/medicines.css'
import './profile.css'

type Prof = { full_name: string | null; email: string | null; phone: string | null; role: string; created_at: string; salesman_code: string | null; avatar_url: string | null }
type Man = { id: string; full_name: string | null; salesman_code: string | null; avatar_url: string | null }
type Act = { t: string; text: string }

const TZ = 'Asia/Dhaka'
const nice = (s: string) =>
  `${new Date(s).toLocaleDateString('en-US', { timeZone: TZ, month: 'short', day: 'numeric', year: 'numeric' })}, ${new Date(s).toLocaleTimeString('en-US', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: true })}`
const day = (s: string) => new Date(s).toLocaleDateString('en-US', { timeZone: TZ, month: 'short', day: 'numeric', year: 'numeric' })

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ic" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}
const LOCK = 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4'
const USER = 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z'
const MAIL = 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM22 6l-10 7L2 6'
const PHONE = 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z'
const CAL = 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z'
const CLOCK = 'M12 6v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z'
const SHIELD = 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10ZM9 12l2 2 4-4'
const EDIT = 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z'
const EYE = 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z'
const EYEOFF = 'M17.9 17.9A10.1 10.1 0 0 1 12 19c-6.4 0-10-7-10-7a18 18 0 0 1 5.1-5.9M9.9 5.2A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a18 18 0 0 1-2.2 3.2M1 1l22 22M14.1 14.1a3 3 0 1 1-4.2-4.2'
const HIST = 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2'
const MONITOR = 'M2 4h20v12H2zM8 20h8M12 16v4'
const CAM = 'M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2ZM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z'
const REFRESH = 'M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5'

export default function Profile() {
  const user = useUser()
  const router = useRouter()
  const [uid, setUid] = useState('')
  const [email, setEmail] = useState('')
  const [lastLogin, setLastLogin] = useState('')
  const [p, setP] = useState<Prof | null>(null)
  const [acts, setActs] = useState<Act[]>([])
  const [editing, setEditing] = useState(false)
  const [ef, setEf] = useState({ name: '', phone: '' })
  const [eErr, setEErr] = useState('')
  const [pw, setPw] = useState({ cur: '', next: '', again: '' })
  const [show, setShow] = useState({ cur: false, next: false, again: false })
  const [pErr, setPErr] = useState('')
  const [busy, setBusy] = useState('')
  const [toast, setToast] = useState('')
  const [men, setMen] = useState<Man[]>([])

  const load = useCallback(async () => {
    const db = createClient()
    const { data } = await db.auth.getUser()
    const u = data.user
    if (!u) return
    setUid(u.id)
    setEmail(u.email || '')
    setLastLogin(u.last_sign_in_at || '')
    const pr = await db.from('profiles').select('full_name, email, phone, role, created_at, salesman_code, avatar_url').eq('id', u.id).maybeSingle()
    if (pr.data) setP(pr.data as Prof)
    if (pr.data && (pr.data as Prof).role === 'admin') {
      const m = await db.from('profiles').select('id, full_name, salesman_code, avatar_url').eq('role', 'salesman').order('created_at', { ascending: true })
      if (!m.error) setMen((m.data || []) as Man[])
    }
    const [lg, sl] = await Promise.all([
      db.from('activity_log').select('action, created_at').eq('user_id', u.id).order('created_at', { ascending: false }).limit(8),
      db.from('sales').select('invoice_no, created_at').eq('salesman_id', u.id).order('created_at', { ascending: false }).limit(8),
    ])
    const a: Act[] = []
    ;(lg.error ? [] : lg.data || []).forEach((x: { action: string; created_at: string }) => a.push({ t: x.created_at, text: x.action }))
    ;(sl.error ? [] : sl.data || []).forEach((x: { invoice_no: string; created_at: string }) => a.push({ t: x.created_at, text: `Created bill #${x.invoice_no}` }))
    setActs(a.sort((m, n) => (m.t < n.t ? 1 : -1)).slice(0, 6))
  }, [])

  useEffect(() => {
    if (user) load()
  }, [user, load])

  function say(m: string) {
    setToast(m)
    setTimeout(() => setToast(''), 3500)
  }
  const log = (action: string) => createClient().from('activity_log').insert({ action })

  // shrink the picture to a 320x320 square before uploading
  async function square(file: File): Promise<Blob> {
    const bmp = await createImageBitmap(file)
    const size = Math.min(bmp.width, bmp.height)
    const c = document.createElement('canvas')
    c.width = 320
    c.height = 320
    const ctx = c.getContext('2d')
    if (!ctx) throw new Error('Could not read the picture.')
    ctx.drawImage(bmp, (bmp.width - size) / 2, (bmp.height - size) / 2, size, size, 0, 0, 320, 320)
    return await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('Could not read the picture.'))), 'image/jpeg', 0.85))
  }

  async function setPhoto(userId: string, file: File | null, own: boolean) {
    setBusy('photo:' + userId)
    try {
      const db = createClient()
      let url: string | null = null
      if (file) {
        if (!file.type.startsWith('image/')) throw new Error('Please choose an image file.')
        if (file.size > 8 * 1024 * 1024) throw new Error('Picture is too big (max 8 MB).')
        const blob = await square(file)
        const path = `${userId}/avatar.jpg`
        const up = await db.storage.from('avatars').upload(path, blob, { upsert: true, contentType: 'image/jpeg' })
        if (up.error) throw new Error(up.error.message)
        url = `${db.storage.from('avatars').getPublicUrl(path).data.publicUrl}?v=${Date.now()}`
      }
      const r = await db.rpc('set_avatar', { p_user: userId, p_url: url })
      if (r.error) throw new Error(r.error.message)
      await db.from('activity_log').insert({ action: file ? (own ? 'Changed profile picture' : 'Changed a salesman picture') : (own ? 'Removed profile picture' : 'Removed a salesman picture') })
      say(file ? 'Picture saved' : 'Picture removed')
      await load()
      if (own) setTimeout(() => window.location.reload(), 700)
    } catch (x) {
      say(x instanceof Error ? x.message : 'Something went wrong')
    }
    setBusy('')
  }
  function pick(userId: string, own: boolean) {
    return (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0]
      e.target.value = ''
      if (f) setPhoto(userId, f, own)
    }
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault()
    if (!ef.name.trim()) return setEErr('Name is required.')
    setBusy('profile')
    setEErr('')
    const { error } = await createClient().rpc('update_my_profile', { p_name: ef.name.trim(), p_phone: ef.phone.trim() })
    if (error) setEErr(error.message || 'Something went wrong')
    else {
      await log('Updated Profile')
      say('Profile updated')
      setEditing(false)
      await load()
    }
    setBusy('')
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault()
    if (!pw.cur) return setPErr('Enter your current password.')
    if (pw.next.length < 6) return setPErr('New password must be at least 6 characters.')
    if (pw.next !== pw.again) return setPErr('New password and confirm password do not match.')
    if (pw.next === pw.cur) return setPErr('New password must be different from the current one.')
    setBusy('pw')
    setPErr('')
    const db = createClient()
    const chk = await db.auth.signInWithPassword({ email, password: pw.cur })
    if (chk.error) {
      setPErr('Current password is wrong.')
      setBusy('')
      return
    }
    const up = await db.auth.updateUser({ password: pw.next })
    if (up.error) setPErr(up.error.message || 'Could not update password.')
    else {
      await log('Changed Password')
      say('Password updated')
      setPw({ cur: '', next: '', again: '' })
      await load()
    }
    setBusy('')
  }

  async function signOutOthers() {
    setBusy('others')
    const { error } = await createClient().auth.signOut({ scope: 'others' })
    if (error) say(error.message || 'Something went wrong')
    else {
      await log('Signed out from other devices')
      say('Signed out from all other devices')
      await load()
    }
    setBusy('')
  }

  async function signOutAll() {
    setBusy('all')
    await createClient().auth.signOut({ scope: 'global' })
    router.replace('/')
  }

  if (!user) return null

  const name = p?.full_name || user.name
  const isAdmin = (p?.role || user.role) === 'admin'
  const rows: [string, string, string][] = [
    [USER, 'Full Name', name],
    [MAIL, 'Email Address', email || p?.email || '-'],
    [PHONE, 'Phone Number', p?.phone || '-'],
    ...(p?.salesman_code ? ([[USER, 'Salesman ID', p.salesman_code]] as [string, string, string][]) : []),
    [CAL, 'Join Date', p ? day(p.created_at) : '-'],
    [CLOCK, 'Last Login', lastLogin ? nice(lastLogin) : '-'],
  ]
  const field = (k: 'cur' | 'next' | 'again', label: string) => (
    <div className="pf-pw">
      <Icon d={LOCK} />
      <input
        type={show[k] ? 'text' : 'password'}
        placeholder={label}
        value={pw[k]}
        onChange={(e) => setPw({ ...pw, [k]: e.target.value })}
        autoComplete={k === 'cur' ? 'current-password' : 'new-password'}
        aria-label={label}
      />
      <button type="button" onClick={() => setShow({ ...show, [k]: !show[k] })} aria-label={show[k] ? 'Hide password' : 'Show password'}><Icon d={show[k] ? EYE : EYEOFF} /></button>
    </div>
  )

  return (
    <>
      <div className="hd">
        <div className="sm-title">
          <span className="sm-badge"><Icon d={LOCK} /></span>
          <div>
            <h1>Profile &amp; Security</h1>
            <p>Manage your profile and keep your account secure.</p>
          </div>
        </div>
        <div className="sm-crumb">
          <Ic n="home" /><Link href="/dashboard">Dashboard</Link><span>&rsaquo;</span><b>Profile &amp; Security</b>
        </div>
      </div>

      <div className="pf-grid">
        <div className="pf-col">
          <section className="pn pf-card">
            <div className="pf-h">
              <span><Icon d={USER} />Profile Information</span>
              <button className="pf-edit" onClick={() => { setEf({ name, phone: p?.phone || '' }); setEErr(''); setEditing(true) }}><Icon d={EDIT} />Edit Profile</button>
            </div>
            <div className="pf-body pf-info">
              <div className="pf-av">
                <span className="pf-circle-wrap">
                  <span className="pf-circle">
                    {p?.avatar_url ? <img src={p.avatar_url} alt={name} /> : name.trim().charAt(0).toUpperCase()}
                  </span>
                  <label className="pf-cam" title="Change picture" aria-label="Change picture">
                    <input type="file" accept="image/*" onChange={pick(uid, true)} disabled={busy === 'photo:' + uid} />
                    <Icon d={CAM} />
                  </label>
                </span>
                <b>{name}</b>
                <span className="pf-role">{isAdmin ? 'Administrator' : 'Salesman'}</span>
                {busy === 'photo:' + uid && <small className="pf-wait">Uploading...</small>}
                {p?.avatar_url && busy !== 'photo:' + uid && <button type="button" className="pf-rm" onClick={() => setPhoto(uid, null, true)}>Remove photo</button>}
              </div>
              <div className="pf-rows">
                {rows.map(([d, k, v]) => (
                  <div key={k}><Icon d={d} /><span>{k}</span><i>:</i><b>{v}</b></div>
                ))}
              </div>
            </div>
          </section>

          {isAdmin && (
            <section className="pn pf-card">
              <div className="pf-h"><span><Icon d={CAM} />Salesman Photos</span></div>
              <div className="pf-men">
                {men.length === 0 && <p className="sm-empty">No salesmen yet.</p>}
                {men.map((m) => (
                  <div key={m.id}>
                    <span className="pf-mini">{m.avatar_url ? <img src={m.avatar_url} alt="" /> : (m.full_name || '?').trim().charAt(0).toUpperCase()}</span>
                    <span className="pf-mn"><b>{m.full_name || '-'}</b><small>{m.salesman_code || ''}</small></span>
                    <label className="pf-soft">
                      <input type="file" accept="image/*" onChange={pick(m.id, false)} disabled={busy === 'photo:' + m.id} />
                      {busy === 'photo:' + m.id ? 'Uploading...' : m.avatar_url ? 'Change photo' : 'Add photo'}
                    </label>
                    {m.avatar_url && busy !== 'photo:' + m.id && <button type="button" className="pf-soft red" onClick={() => setPhoto(m.id, null, false)}>Remove</button>}
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="pn pf-card">
            <div className="pf-h"><span><Icon d={SHIELD} />Security Settings</span></div>
            <div className="pf-body pf-sec">
              <div>
                <Icon d={HIST} />
                <span><b>Last Login</b><small>{lastLogin ? nice(lastLogin) : 'No record'}</small></span>
              </div>
              <div>
                <Icon d={MONITOR} />
                <span><b>Session Management</b><small>Sign out from every other device where you are logged in.</small></span>
                <button className="pf-soft" onClick={signOutOthers} disabled={busy === 'others'}>{busy === 'others' ? 'Please wait...' : 'Sign out others'}</button>
              </div>
              <div>
                <Icon d={REFRESH} />
                <span><b>Sign out everywhere</b><small>Logs you out on this and all other devices.</small></span>
                <button className="pf-soft red" onClick={signOutAll} disabled={busy === 'all'}>{busy === 'all' ? 'Please wait...' : 'Sign out all'}</button>
              </div>
            </div>
          </section>
        </div>

        <div className="pf-col">
          <form className="pn pf-card" onSubmit={changePassword}>
            <div className="pf-h"><span><Icon d={LOCK} />Change Password</span></div>
            <div className="pf-body">
              {field('cur', 'Current Password')}
              {field('next', 'New Password')}
              {field('again', 'Confirm New Password')}
              {pErr && <p className="sm-err" role="alert">{pErr}</p>}
              <button type="submit" className="pf-main" disabled={busy === 'pw'}><Icon d={REFRESH} />{busy === 'pw' ? 'Please wait...' : 'Update Password'}</button>
            </div>
          </form>

          <section className="pn pf-card">
            <div className="pf-h"><span><Icon d={HIST} />Recent Activity</span></div>
            <div className="sm-scroll">
              <table className="sm-table pf-table">
                <thead><tr><th>#</th><th>Activity</th><th>Date &amp; Time</th></tr></thead>
                <tbody>
                  {acts.length === 0 && <tr><td colSpan={3} className="sm-empty">No activity yet.</td></tr>}
                  {acts.map((a, i) => (
                    <tr key={i}><td>{i + 1}</td><td><b>{a.text}</b></td><td>{nice(a.t)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>

      <div className="ft">
        <span>&copy; 2026 Pharmacy Management Software | University Project</span>
        <span>Healthier Community &bull; Brighter Tomorrow</span>
      </div>

      {editing && (
        <div className="sm-ov" onClick={() => setEditing(false)}>
          <form className="sm-modal" onClick={(e) => e.stopPropagation()} onSubmit={saveProfile}>
            <button type="button" className="sm-x" aria-label="Close" onClick={() => setEditing(false)}><Ic n="x" /></button>
            <h2>Edit Profile</h2>
            <label>Full name
              <input required value={ef.name} onChange={(e) => setEf({ ...ef, name: e.target.value })} />
            </label>
            <label>Phone number
              <input type="tel" value={ef.phone} onChange={(e) => setEf({ ...ef, phone: e.target.value })} placeholder="01XXXXXXXXX" />
            </label>
            <p className="sm-note">Email: <b>{email}</b>{isAdmin ? '' : ' (ask the admin to change your email)'}</p>
            {eErr && <p className="sm-err" role="alert">{eErr}</p>}
            <div className="sm-btns">
              <button type="button" className="sm-cancel" onClick={() => setEditing(false)}>Cancel</button>
              <button type="submit" className="sm-save" disabled={busy === 'profile'}>{busy === 'profile' ? 'Please wait...' : 'Save'}</button>
            </div>
          </form>
        </div>
      )}

      {toast && <div className="sm-toast" role="status">{toast}</div>}
    </>
  )
}
