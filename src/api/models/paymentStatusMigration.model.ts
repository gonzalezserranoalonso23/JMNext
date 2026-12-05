import mongoose from 'mongoose'
import { createSchema } from '../config/createSchema'

const paymentStatusMigrationSchema = createSchema({
  key: { type: String, unique: true, required: true },
  completedAt: { type: Date, default: Date.now }
})

export default (mongoose.models.PaymentStatusMigration ||
  mongoose.model('PaymentStatusMigration', paymentStatusMigrationSchema)) as mongoose.Model<any>
