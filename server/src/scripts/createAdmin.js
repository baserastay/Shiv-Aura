// npm run create-admin  → creates/updates the admin from .env
import { env } from '../config/env.js'
import { connectDB, disconnectDB } from '../config/db.js'
import { ensureAdmin } from './ensureAdmin.js'

await connectDB(env.MONGODB_URI)
try { await ensureAdmin({ email: env.ADMIN_EMAIL, username: env.ADMIN_USERNAME, password: env.ADMIN_PASSWORD, name: env.ADMIN_NAME }) }
catch (e) { console.error('❌', e.message); process.exitCode = 1 }
finally { await disconnectDB() }
