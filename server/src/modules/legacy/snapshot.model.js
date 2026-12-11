// Backup of the whole site content, taken automatically before every full save (newest 20 are kept).
import mongoose from 'mongoose'

const snapshotSchema = new mongoose.Schema(
  {
    version: String, // content version this backup holds
    properties: Number, // counts, so the list doesn't have to load the content
    trash: Number,
    content: { type: mongoose.Schema.Types.Mixed, required: true }, // exactly what GET /api/content gave the admin
  },
  { timestamps: { createdAt: true, updatedAt: false }, minimize: false },
)
snapshotSchema.index({ createdAt: -1 })

export const ContentSnapshot = mongoose.models.ContentSnapshot || mongoose.model('ContentSnapshot', snapshotSchema)
