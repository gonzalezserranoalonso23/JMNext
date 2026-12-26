import mongoose from 'mongoose'
import { createSchema } from '../config/createSchema'

export interface PaymentStatusMigrationDocument {
  key: string
  completedAt?: Date
}

const paymentStatusMigrationSchema = createSchema({
  key: { type: String, unique: true, required: true },
  completedAt: { type: Date, default: Date.now }
})

export default (mongoose.models.PaymentStatusMigration ||
  mongoose.model<PaymentStatusMigrationDocument>('PaymentStatusMigration', paymentStatusMigrationSchema)) as mongoose.Model<PaymentStatusMigrationDocument>
