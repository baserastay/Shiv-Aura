// Data access only: no business rules here.
import { User } from './user.model.js'

const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export const userRepository = {
  findById: id => User.findById(id),
  findByIdWithPassword: id => User.findById(id).select('+password'),
  findByLogin: login => {
    const v = login.trim().toLowerCase()
    return User.findOne(v.includes('@') ? { email: v } : { username: v }).select('+password')
  },
  existsByEmail: email => User.exists({ email: email.toLowerCase() }),
  create: data => User.create(data),
  updateById: (id, data) => User.findByIdAndUpdate(id, data, { new: true, runValidators: true }),
  deleteById: id => User.findByIdAndDelete(id),
  countActiveAdmins: () => User.countDocuments({ role: 'admin', status: 'active' }),
  firstActiveAdmin: () => User.findOne({ role: 'admin', status: 'active' }).select('+password').sort({ createdAt: 1 }),
  count: (filter = {}) => User.countDocuments(filter),

  async list({ search, role, status, page, limit, sort }) {
    const filter = {}
    if (role) filter.role = role
    if (status) filter.status = status
    if (search) {
      const rx = new RegExp(escape(search), 'i')
      filter.$or = [{ name: rx }, { email: rx }, { phone: rx }, { username: rx }]
    }
    const [items, total] = await Promise.all([
      User.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
      User.countDocuments(filter),
    ])
    return { items, total }
  },
}
