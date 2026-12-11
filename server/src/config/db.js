import mongoose from 'mongoose'

mongoose.set('strictQuery', true)

export async function connectDB(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000, autoIndex: true })
  console.log(`✅ MongoDB connected (${mongoose.connection.name})`)
  mongoose.connection.on('error', err => console.error('MongoDB error:', err.message))
  mongoose.connection.on('disconnected', () => console.warn('⚠️  MongoDB disconnected'))
}

export const disconnectDB = () => mongoose.disconnect()
