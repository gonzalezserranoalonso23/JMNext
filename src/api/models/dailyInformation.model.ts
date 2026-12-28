import mongoose from 'mongoose'
import { createSchema } from '../config/createSchema'

export interface DailyInformationDocument {
  date: string
  cashSales: number
  cardSales: number
  totalSales: number
  totalTransactions: number
}

const DailyInformationSchema = createSchema({
  date: {
    type: String,
    required: [true, 'Proporcionar un fecha']
  },
  cashSales: {
    type: Number,
    required: [true, 'Proporcionar un total de ventas en efectivo']
  },
  cardSales: {
    type: Number,
    required: [true, 'Proporcionar un total de ventas con tarjeta']
  },
  totalSales: {
    type: Number,
    required: [true, 'Proporcionar un total de ventas']
  },

  totalTransactions: {
    type: Number,
    required: [true, 'Proporcionar un total de transacciones']
  }
})

DailyInformationSchema.index({ date: -1 })
DailyInformationSchema.index({ date: 1, _id: 1 })

export default (mongoose.models.DailyInformation ||
  mongoose.model<DailyInformationDocument>('DailyInformation', DailyInformationSchema)) as mongoose.Model<DailyInformationDocument>
