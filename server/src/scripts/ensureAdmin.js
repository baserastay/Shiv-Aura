import bcrypt from 'bcryptjs'
import { User } from '../modules/users/user.model.js'

// Creates the admin from ADMIN_EMAIL / ADMIN_PASSWORD, or updates its password if it already exists.
export async function ensureAdmin({ email, username, password, name }) {
  if (!email || !password) { console.log('ℹ️  ADMIN_EMAIL / ADMIN_PASSWORD not set — skipping admin account'); return null }
  if (password.length < 8) throw new Error('ADMIN_PASSWORD must be at least 8 characters')
  const hash = await bcrypt.hash(password, 12)
  const existing = await User.findOne({ email: email.toLowerCase() })
  if (existing) {
    existing.set({ role: 'admin', status: 'active', password: hash, username: username?.toLowerCase() || existing.username, tokenVersion: existing.tokenVersion + 1 })
    await existing.save()
    console.log(`✅ Admin updated: ${email}`)
    return existing
  }
  const u = await User.create({ name, email, username: username?.toLowerCase(), password: hash, role: 'admin' })
  console.log(`✅ Admin created: ${email}${username ? ` (login ID: ${username})` : ''}`)
  return u
}
