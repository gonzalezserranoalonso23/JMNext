import mongoose from 'mongoose'
import { createSchema } from '../config/createSchema'

const cashRegisterSchema = createSchema(
  {
    openAt: { type: Date, required: true, default: Date.now },
    closeAt: { type: Date, default: null },
    openingDenominations: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    },
    closingDenominations: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    OpenAmount: { type: Number, required: true, min: 0 },
    ClosedAmount: { type: Number, default: null, min: 0 },
    YompRegisterOpened: { type: Number, required: true, min: 0 },
    YompRegisterClosed: { type: Number, default: null, min: 0 },
    isOpen: { type: Boolean, required: true, default: true },
    openedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    closedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, collection: 'cashregisters' }
)

cashRegisterSchema.index(
  { isOpen: 1 },
  {
    unique: true,
    name: 'one_open_cash_register_v2',
    partialFilterExpression: { isOpen: true }
  }
)
cashRegisterSchema.index({ openAt: -1, closeAt: -1 })

export default (mongoose.models.CashRegister ||
  mongoose.model('CashRegister', cashRegisterSchema)) as mongoose.Model<any>
