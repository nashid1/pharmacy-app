'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '../utils/supabase/client'
import './login.css'

function Logo() {
  return (
    <div className="lp-logo">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <path d="M32 8h36a8 8 0 0 1 8 8v16h16a8 8 0 0 1 8 8v28a8 8 0 0 1-8 8H76v8a8 8 0 0 1-8 8H32a8 8 0 0 1-8-8v-8H8a8 8 0 0 1-8-8V40a8 8 0 0 1 8-8h16V16a8 8 0 0 1 8-8z" fill="#1363d6" />
        <rect x="30" y="38" width="40" height="38" rx="6" fill="#fff" />
        <path d="M28 38l4-12h36l4 12z" fill="#fff" />
        <path d="M36 26l-4 12M50 26v12M64 26l4 12" stroke="#1363d6" strokeWidth="5" />
        <path d="M47 50h6v8h8v6h-8v8h-6v-8h-8v-6h8z" fill="#18a96b" />
        <rect x="58" y="62" width="34" height="14" rx="7" transform="rotate(-35 75 69)" fill="#1363d6" />
        <path d="M10 82c18 14 52 12 78-14" stroke="#18a96b" strokeWidth="4" fill="none" strokeLinecap="round" />
      </svg>
      <div>
        <b>Pharmacy</b>
        <span>Management Software</span>
      </div>
    </div>
  )
}

function Art() {
  return (
    <svg className="lp-art" viewBox="0 0 260 230" aria-hidden="true">
      <ellipse cx="140" cy="212" rx="120" ry="12" fill="#0b3d91" opacity=".12" />
      <rect x="62" y="40" width="96" height="30" rx="6" fill="#1363d6" />
      <rect x="52" y="64" width="116" height="140" rx="16" fill="#fff" stroke="#d5e2f5" strokeWidth="2" />
      <rect x="92" y="108" width="36" height="12" rx="3" fill="#1363d6" />
      <rect x="104" y="96" width="12" height="36" rx="3" fill="#1363d6" />
      <rect x="150" y="150" width="90" height="56" rx="10" fill="#e8eef7" stroke="#cfd9e8" />
      <circle cx="172" cy="170" r="10" fill="#fff" stroke="#cfd9e8" />
      <circle cx="198" cy="170" r="10" fill="#fff" stroke="#cfd9e8" />
      <circle cx="224" cy="170" r="10" fill="#fff" stroke="#cfd9e8" />
      <circle cx="172" cy="192" r="10" fill="#fff" stroke="#cfd9e8" />
      <circle cx="198" cy="192" r="10" fill="#fff" stroke="#cfd9e8" />
      <rect x="6" y="176" width="64" height="26" rx="13" fill="#1363d6" transform="rotate(-12 38 189)" />
      <rect x="6" y="176" width="32" height="26" rx="13" fill="#fff" transform="rotate(-12 38 189)" />
      <rect x="116" y="198" width="60" height="22" rx="11" fill="#1363d6" transform="rotate(8 146 209)" />
      <rect x="116" y="198" width="30" height="22" rx="11" fill="#fff" transform="rotate(8 146 209)" />
    </svg>
  )
}

export default function LoginPage() {
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [show, setShow] = useState(false)
  const [msg, setMsg] = useState('')
  const [ok, setOk] = useState(false)
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setOk(false)
    setMsg('')
    if (!username.trim() || !password) {
      setMsg('Enter your username and password.')
      return
    }
    setLoading(true)
    const supabase = createClient()
    const name = username.trim().toLowerCase()
    const email = name.includes('@') ? name : `${name}@pharmacy.com`

    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error || !data.user) {
      setLoading(false)
      setMsg('Wrong username or password.')
      return
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .single()

    if (!profile) {
      await supabase.auth.signOut()
      setLoading(false)
      setMsg('This account has no role yet. Contact the admin.')
      return
    }
    router.push('/dashboard')
  }

  return (
    <main className="lp">
      <div className="lp-card">
        <section className="lp-left">
          <Logo />
          <p className="lp-tag">SMART · STOCK · STRONGER</p>
          <h2 className="lp-title">
            Manage Your Pharmacy
            <em>Smarter, Faster, Easier</em>
          </h2>
          <ul className="lp-feats">
            <li>
              <span className="lp-ic"><svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></svg></span>
              <div><strong>Secure Login</strong><small>Admin &amp; Salesman Access</small></div>
            </li>
            <li>
              <span className="lp-ic"><svg viewBox="0 0 24 24"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" /><path d="M4 7.5l8 4.5 8-4.5M12 12v9" /></svg></span>
              <div><strong>Stock Management</strong><small>Real-time inventory tracking</small></div>
            </li>
            <li>
              <span className="lp-ic"><svg viewBox="0 0 24 24"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M9 8h6M9 12h6" /></svg></span>
              <div><strong>Billing &amp; Reports</strong><small>Fast, accurate, reliable</small></div>
            </li>
          </ul>
          <Art />
          <p className="lp-quote">Better Pharmacy<br />for a Healthier Tomorrow</p>
        </section>

        <section className="lp-right">
          <h1>Welcome Back</h1>
          <p className="lp-sub">Sign in to your account to continue</p>
          <div className="lp-bar" />

          <form onSubmit={onSubmit} noValidate>
            <div className="lp-field">
              <svg className="ic" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.5-6 8-6s8 2 8 6" /></svg>
              <input
                type="text"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                aria-label="Username"
              />
            </div>

            <div className="lp-field">
              <svg className="ic" viewBox="0 0 24 24"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
              <input
                type={show ? 'text' : 'password'}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                aria-label="Password"
              />
              <button
                type="button"
                className="lp-eye"
                onClick={() => setShow(!show)}
                aria-label={show ? 'Hide password' : 'Show password'}
              >
                <svg viewBox="0 0 24 24">
                  <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
                  <circle cx="12" cy="12" r="3" />
                  {!show && <path d="M4 4l16 16" />}
                </svg>
              </button>
            </div>

            <div className="lp-row">
              <label>
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                Remember me
              </label>
              <button
                type="button"
                onClick={() => {
                  setOk(true)
                  setMsg('Please ask the admin to reset your password.')
                }}
              >
                Forgot password?
              </button>
            </div>

            <p className={ok ? 'lp-msg ok' : 'lp-msg'} role="status" aria-live="polite">{msg}</p>

            <button className="lp-go" type="submit" disabled={loading}>
              <svg viewBox="0 0 24 24"><path d="M4 12h15M13 6l6 6-6 6" /></svg>
              {loading ? 'Signing in...' : 'Login'}
            </button>
          </form>

          <div className="lp-or">OR</div>
          <div className="lp-safe">
            <svg viewBox="0 0 24 24"><path d="M12 2l9 3v7c0 5-3.8 8.5-9 10-5.2-1.5-9-5-9-10V5z" /><rect x="9" y="10.5" width="6" height="5" rx="1" fill="#fff" /></svg>
            <div><b>Secure &amp; Reliable</b><small>Your data is always protected</small></div>
          </div>
        </section>
      </div>
    </main>
  )
}