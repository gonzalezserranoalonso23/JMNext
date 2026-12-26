import mongoose from 'mongoose'
import { createSchema } from '../config/createSchema'

export interface TypeSalaryHourDocument {
  type: string
  amout: number
}

const typeSalaryHourSchema = createSchema({
  type: {
    type: String,
    required: [true, 'Proporcionar un tipo es obligatorio']
  },
  amout: {
    type: Number,
    required: [true, 'Proporcionar un monto es obligatorio']
  }
})

export default (mongoose.models.TypeSalaryHour ||
  mongoose.model<TypeSalaryHourDocument>('TypeSalaryHour', typeSalaryHourSchema, 'type_salary_hour')) as mongoose.Model<TypeSalaryHourDocument>
