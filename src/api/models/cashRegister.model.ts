import mongoose from 'mongoose'
import { createSchema } from '../config/createSchema'

const denominationSchema = new mongoose.Schema(
  {
    denomination: { type: Number, required: true, min: 0.01 },
    quantity: { type: Number, required: true, min: 0 }
  },
  { _id: false }
)

const movementSchema = new mongoose.Schema({
  type: { type: String, enum: ['in', 'out'], required: true },
  concept: { type: String, required: true, trim: true, maxlength: 160 },
  amount: { type: Number, required: true, min: 0.01 },
  notes: { type: String, trim: true, maxlength: 300, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now }
})

const cashRegisterSchema = createSchema(
  {
    date: { type: String, required: true },
    openedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    openedAt: { type: Date, required: true },
    openingDenominations: { type: [denominationSchema], required: true },
    openingTotal: { type: Number, required: true, min: 0 },
    movements: { type: [movementSchema], default: [] },
    cashSales: { type: Number, default: 0, min: 0 },
    cashIn: { type: Number, default: 0, min: 0 },
    cashOut: { type: Number, default: 0, min: 0 },
    closingDenominations: { type: [denominationSchema], default: null },
    closingTotal: { type: Number, default: null, min: 0 },
    expectedTotal: { type: Number, default: null, min: 0 },
    difference: { type: Number, default: null },
    closedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    closedAt: { type: Date, default: null },
    status: { type: String, enum: ['open', 'closed'], default: 'open' }
  },
  { timestamps: true }
)

cashRegisterSchema.index(
  { status: 1 },
  { unique: true, name: 'one_open_cash_register', partialFilterExpression: { status: 'open' } }
)
cashRegisterSchema.index({ date: -1, openedAt: -1 })

export default (mongoose.models.CashRegister ||
  mongoose.model('CashRegister', cashRegisterSchema)) as mongoose.Model<any>
