'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Poppins } from 'next/font/google'
import { createClient } from '../../utils/supabase/client'
import { Ic } from './icons'
import { UserContext, type Role, type UserInfo } from './user-context'
import './dashboard.css'
import IdleLogout from './idle-logout'
const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--dh-font',
})

const BOTH: Role[] = ['admin', 'salesman']
const NAV: { k: string; i: string; roles: Role[]; href?: string }[] = [
  { k: 'Dashboard', i: 'dash', roles: BOTH, href: '/dashboard' },
  { k: 'Salesman Management', i: 'users', roles: ['admin'], href: '/dashboard/salesmen' },
{ k: 'Medicine Companies', i: 'building', roles: ['admin'], href: '/dashboard/companies' },
{ k: 'Medicine Management', i: 'pill', roles: ['admin'], href: '/dashboard/medicines' },
  { k: 'Stock Management', i: 'box', roles: ['admin'], href: '/dashboard/stock' },
  { k: 'Sales & Billing', i: 'cart', roles: BOTH, href: '/dashboard/sales' },
{ k: 'Sales History', i: 'history', roles: BOTH, href: '/dashboard/history' },
{ k: 'Reports & Analytics', i: 'chart', roles: ['admin'], href: '/dashboard/reports' },
{ k: 'Customer Management', i: 'user', roles: BOTH, href: '/dashboard/customers' },
  { k: 'Alerts & Notifications', i: 'bell', roles: BOTH, href: '/dashboard/alerts' },
  { k: 'Profile & Security', i: 'shield', roles: BOTH, href: '/dashboard/profile' },
  { k: 'Settings', i: 'gear', roles: ['admin'], href: '/dashboard/settings' },
]

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [user, setUser] = useState<UserInfo | null>(null)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) { router.replace('/'); return }
      const { data: p } = await supabase
        .from('profiles')
        .select('role, full_name, status')
        .eq('id', data.user.id)
        .single()
      if (!p || p.status === 'inactive') {
        await supabase.auth.signOut()
        router.replace('/')
        return
      }
      setUser({
        role: p.role as Role,
        name: p.full_name || (p.role === 'admin' ? 'Admin' : 'Salesman'),
      })
    })
  }, [router])

  async function logout() {
    await createClient().auth.signOut()
    router.replace('/')
  }

  if (!user) {
    return <div className={`dh ${poppins.variable}`} style={{ padding: 40 }}>Loading...</div>
  }

  return (
    <UserContext.Provider value={user}>
          <IdleLogout />
      <div className={`dh ${poppins.variable}`}>
        <header className="tb">
          <div className="tb-logo">
            <img src="/logo-wide.png" alt="Pharmacy Management Software" />
          </div>
          <div className="tb-search">
            <Ic n="search" />
            <input placeholder="Search medicine, company, batch, etc..." aria-label="Search" />
          </div>
          <div className="tb-right">
            <span className="bell"><Ic n="bell" /><i>3</i></span>
            <div className="me">
              <span className="me-av"><Ic n="user" /></span>
              <div>
                <b>{user.name}</b>
                <small>{user.role === 'admin' ? 'Administrator' : 'Salesman'}</small>
              </div>
            </div>
            <button className="out" onClick={logout}><Ic n="logout" />Logout</button>
          </div>
        </header>

        <div className="bd">
          <aside className="sb">
            {NAV.filter((n) => n.roles.includes(user.role)).map((n) =>
              n.href ? (
                <Link
                  key={n.k}
                  href={n.href}
                  className={pathname === n.href ? 'nv on' : 'nv'}
                  style={{ textDecoration: 'none' }}
                >
                  <Ic n={n.i} />{n.k}
                </Link>
              ) : (
                <button key={n.k} className="nv" type="button">
                  <Ic n={n.i} />{n.k}
                </button>
              )
            )}
            <div className="sb-quote">Better Health<br />Our Priority</div>
          </aside>

          <main className="mn">{children}</main>
        </div>
      </div>
    </UserContext.Provider>
  )
}
