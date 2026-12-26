import mongoose from 'mongoose'
import { createSchema } from '../config/createSchema'

export interface CashVaultDocument {
  date: string
  denominations: Record<string, number>
  total: number
  updatedBy: mongoose.Types.ObjectId
  createdAt?: Date
  updatedAt?: Date
}

const cashVaultSchema = createSchema(
  {
    date: {
      type: String,
      required: [true, 'La fecha es requerida'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener formato YYYY-MM-DD']
    },
    denominations: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
      default: {}
    },
    total: {
      type: Number,
      required: true,
      min: [0, 'El total no puede ser negativo']
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  { timestamps: true, collection: 'cashvaults' }
)

cashVaultSchema.index({ date: 1 }, { unique: true })

export default (mongoose.models.CashVault ||
  mongoose.model<CashVaultDocument>('CashVault', cashVaultSchema)) as mongoose.Model<CashVaultDocument>
