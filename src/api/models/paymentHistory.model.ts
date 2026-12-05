import mongoose from 'mongoose'
import { createSchema } from '../config/createSchema'
import './users.model'
import './typeSalaryHour.model'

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
    validate: [(items) => items.length > 0, 'Agrega al menos un concepto de horas']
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
  paidAt: {
    type: Date,
    default: Date.now,
    required: [true, 'La fecha de pago es requerida']
  }
})

paymentHistorySchema.index({ user: 1, paidAt: -1 })

// Next.js can reload this module without clearing Mongoose's model registry.
// Replace only the obsolete single-hour schema, not the collection or its data.
const cachedModel = mongoose.models.PaymentHistory
if (cachedModel && (
  !cachedModel.schema.path('items') ||
  !cachedModel.schema.path('periodStart') ||
  !cachedModel.schema.path('periodEnd') ||
  !cachedModel.schema.path('status') ||
  cachedModel.schema.path('status')?.defaultValue !== 'pendiente' ||
  !cachedModel.schema.path('status')?.enumValues?.includes('pendiente') ||
  cachedModel.schema.path('type_salary_hour')?.isRequired
)) {
  mongoose.deleteModel('PaymentHistory')
}

export default (mongoose.models.PaymentHistory ||
  mongoose.model('PaymentHistory', paymentHistorySchema)) as mongoose.Model<any>
