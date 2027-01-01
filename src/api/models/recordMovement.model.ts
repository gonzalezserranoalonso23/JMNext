import mongoose from 'mongoose'
import { createSchema } from '../config/createSchema'

export type RecordMovementType = typeof RECORD_MOVEMENT_TYPES[keyof typeof RECORD_MOVEMENT_TYPES]

export interface RecordMovementDocument {
  date: string
  type: RecordMovementType
  amount: number
  description: string
  denominations?: Record<string, number> | null
  createdBy: mongoose.Types.ObjectId
  createdAt?: Date
}

export const RECORD_MOVEMENT_TYPES = {
  entry: 'entrada',
  exit: 'salida'
} as const

const recordMovementSchema = createSchema(
  {
    date: {
      type: String,
      required: [true, 'La fecha es requerida'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener formato YYYY-MM-DD']
    },
    type: {
      type: String,
      enum: Object.values(RECORD_MOVEMENT_TYPES),
      required: [true, 'El tipo de movimiento es requerido']
    },
    amount: {
      type: Number,
      required: [true, 'El importe es requerido'],
      min: [0.01, 'El importe debe ser mayor que cero']
    },
    description: {
      type: String,
      trim: true,
      required: [true, 'El concepto es requerido'],
      maxlength: [160, 'El concepto no puede exceder 160 caracteres']
    },
    denominations: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: 'recordmovements' }
)

recordMovementSchema.index({ createdAt: -1, _id: -1 })
recordMovementSchema.index({ date: -1, createdAt: -1 })
recordMovementSchema.index({ type: 1, createdAt: -1 })
recordMovementSchema.index({ createdBy: 1, createdAt: -1 })

export default (mongoose.models.RecordMovement ||
  mongoose.model<RecordMovementDocument>('RecordMovement', recordMovementSchema)) as mongoose.Model<RecordMovementDocument>
