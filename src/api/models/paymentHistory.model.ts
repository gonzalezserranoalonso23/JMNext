import mongoose from 'mongoose'
import { createSchema } from '../config/createSchema'
import './users.model'
import './typeSalaryHour.model'

type PaymentStatus = 'pendiente' | 'pagado'

interface PaymentHistoryItem {
  type_salary_hour: mongoose.Types.ObjectId
  hours: number
  amount: number
}

interface PaymentHistoryDocument extends mongoose.Document {
  user: mongoose.Types.ObjectId
  periodStart: string
  periodEnd: string
  items: PaymentHistoryItem[]
  type_salary_hour?: mongoose.Types.ObjectId
  hours?: number
  amount: number
  status: PaymentStatus
  registeredAt: Date
  paidAt?: Date
}

interface CachedSchemaPath {
  defaultValue?: unknown
  enumValues?: unknown[]
  isRequired?: boolean
}

const paymentHistorySchema = createSchema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'El usuario es requerido']
  },
  periodStart: { type: String, required: true },
  periodEnd: { type: String, required: true },
  items: {
    type: [new mongoose.Schema({
      type_salary_hour: { type: mongoose.Schema.Types.ObjectId, ref: 'TypeSalaryHour', required: true },
      hours: { type: Number, required: true, min: 0.01 },
      amount: { type: Number, required: true, min: 0 }
    }, { _id: false })],
    validate: [(items: unknown[]) => items.length > 0, 'Agrega al menos un concepto de horas']
  },
  // Legacy fields remain readable until the payment is edited.
  type_salary_hour: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'TypeSalaryHour',
  },
  hours: {
    type: Number,
    min: [0, 'Las horas pagadas no pueden ser negativas']
  },
  // Preserve the paid amount even if the hourly rate changes later.
  amount: {
    type: Number,
    required: [true, 'El monto pagado es requerido'],
    min: [0, 'El monto pagado no puede ser negativo']
  },
  status: {
    type: String,
    enum: ['pendiente', 'pagado'],
    default: 'pendiente',
    required: true
  },
  registeredAt: { type: Date, default: Date.now, immutable: true },
  paidAt: Date
})

paymentHistorySchema.index({ user: 1, _id: -1 })
paymentHistorySchema.index({ user: 1, status: 1, paidAt: -1 })

// Next.js can reload this module without clearing Mongoose's model registry.
// Replace only the obsolete single-hour schema, not the collection or its data.
const cachedModel = mongoose.models.PaymentHistory
const cachedStatusPath = cachedModel?.schema.path('status') as
  | CachedSchemaPath
  | undefined
const cachedLegacyTypePath = cachedModel?.schema.path('type_salary_hour') as
  | CachedSchemaPath
  | undefined

if (cachedModel && (
  !cachedModel.schema.path('registeredAt') ||
  !cachedModel.schema.path('items') ||
  !cachedModel.schema.path('periodStart') ||
  !cachedModel.schema.path('periodEnd') ||
  !cachedStatusPath ||
  cachedStatusPath.defaultValue !== 'pendiente' ||
  !cachedStatusPath.enumValues?.includes('pendiente') ||
  cachedLegacyTypePath?.isRequired
)) {
  mongoose.deleteModel('PaymentHistory')
}

export default (mongoose.models.PaymentHistory ||
  mongoose.model<PaymentHistoryDocument>('PaymentHistory', paymentHistorySchema)) as mongoose.Model<PaymentHistoryDocument>
