import mongoose from 'mongoose'
import { createSchema } from '../config/createSchema'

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
  mongoose.model('TypeSalaryHour', typeSalaryHourSchema, 'type_salary_hour')) as mongoose.Model<any>
