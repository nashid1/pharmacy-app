import { NextResponse } from 'next/server'
import { createAdminClient } from '../../../utils/supabase/admin'

const bad = (message: string, status = 400) =>
  NextResponse.json({ error: message }, { status })

// Only a logged-in admin can use these actions
async function requireAdmin(req: Request) {
  const token = (req.headers.get('authorization') || '').replace('Bearer ', '')
  if (!token) return null
  const admin = createAdminClient()
  const { data } = await admin.auth.getUser(token)
  if (!data.user) return null
  const { data: p } = await admin
    .from('profiles').select('role').eq('id', data.user.id).single()
  if (!p || p.role !== 'admin') return null
  return admin
}

// Create a salesman
export async function POST(req: Request) {
  const admin = await requireAdmin(req)
  if (!admin) return bad('Not allowed', 403)

  const b = await req.json()
  const name = String(b.name || '').trim()
  const email = String(b.email || '').trim().toLowerCase()
  const phone = String(b.phone || '').trim()
  const password = String(b.password || '')
  if (!name || !email || password.length < 6) {
    return bad('Name, email and a password of at least 6 characters are required')
  }

  const { data: rows } = await admin
    .from('profiles').select('salesman_code').not('salesman_code', 'is', null)
  const max = (rows || []).reduce(
    (m, r) => Math.max(m, parseInt(String(r.salesman_code).replace('SM', ''), 10) || 0), 0)
  const code = 'SM' + String(max + 1).padStart(3, '0')

  const { data: created, error } = await admin.auth.admin.createUser({
    email, password, email_confirm: true,
  })
  if (error || !created.user) return bad(error?.message || 'Could not create user')

  const { error: pErr } = await admin.from('profiles').insert({
    id: created.user.id, full_name: name, role: 'salesman',
    email, phone, status: 'active', salesman_code: code,
  })
  if (pErr) {
    await admin.auth.admin.deleteUser(created.user.id)
    return bad(pErr.message)
  }
  return NextResponse.json({ ok: true, code })
}

// Edit, activate/deactivate, reset password
export async function PATCH(req: Request) {
  const admin = await requireAdmin(req)
  if (!admin) return bad('Not allowed', 403)

  const b = await req.json()
  const id = String(b.id || '')
  const { data: target } = await admin
    .from('profiles').select('role').eq('id', id).single()
  if (!target || target.role !== 'salesman') return bad('Salesman not found', 404)

  const upd: Record<string, string> = {}
  if (typeof b.name === 'string' && b.name.trim()) upd.full_name = b.name.trim()
  if (typeof b.phone === 'string') upd.phone = b.phone.trim()
  if (b.status === 'active' || b.status === 'inactive') upd.status = b.status

  const authUpd: {
    email?: string; password?: string; ban_duration?: string; email_confirm?: boolean
  } = {}
  if (typeof b.email === 'string' && b.email.trim()) {
    authUpd.email = b.email.trim().toLowerCase()
    authUpd.email_confirm = true
    upd.email = authUpd.email as string
  }
  if (typeof b.password === 'string' && b.password) {
    if (b.password.length < 6) return bad('Password must be at least 6 characters')
    authUpd.password = b.password
  }
  if (upd.status) authUpd.ban_duration = upd.status === 'inactive' ? '876000h' : 'none'

  if (Object.keys(authUpd).length) {
    const { error } = await admin.auth.admin.updateUserById(id, authUpd)
    if (error) return bad(error.message)
  }
  if (Object.keys(upd).length) {
    const { error } = await admin.from('profiles').update(upd).eq('id', id)
    if (error) return bad(error.message)
  }
  return NextResponse.json({ ok: true })
}

// Delete a salesman
export async function DELETE(req: Request) {
  const admin = await requireAdmin(req)
  if (!admin) return bad('Not allowed', 403)

  const b = await req.json()
  const id = String(b.id || '')
  const { data: target } = await admin
    .from('profiles').select('role').eq('id', id).single()
  if (!target || target.role !== 'salesman') return bad('Salesman not found', 404)

  const { error } = await admin.auth.admin.deleteUser(id)
  if (error) return bad(error.message)
  return NextResponse.json({ ok: true })
}