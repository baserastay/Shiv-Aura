import mongoose from 'mongoose'

export const ROLES = ['user', 'admin']
export const STATUSES = ['active', 'blocked']

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    username: { type: String, unique: true, sparse: true, lowercase: true, trim: true, maxlength: 40 }, // optional, admins can log in with it
    phone: { type: String, trim: true, maxlength: 20 },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: 'user', index: true },
    status: { type: String, enum: STATUSES, default: 'active', index: true },
    blockedReason: { type: String, maxlength: 300 },
    blockedAt: Date,
    // bumped on logout / password change / block → all old tokens stop working
    tokenVersion: { type: Number, default: 0 },
    lastLoginAt: Date,
    // wrong-password counter: protects the account even when the attacker changes IP address
    failedLogins: { type: Number, default: 0 },
    lockUntil: Date,
  },
  { timestamps: true },
)

// Never send secrets to the client
userSchema.set('toJSON', {
  versionKey: false,
  transform: (_doc, ret) => { ret.id = String(ret._id); delete ret._id; delete ret.password; delete ret.tokenVersion; delete ret.failedLogins; delete ret.lockUntil; return ret },
})

export const User = mongoose.models.User || mongoose.model('User', userSchema)
