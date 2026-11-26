import mongoose from 'mongoose'
import { createSchema } from '../config/createSchema'

const CategorySchema = createSchema({
  categories: {
    type: String,
    unique: true,
    required: [true, 'Proporcionar una categoría es obligatorio']
  }
})

export default (mongoose.models.Category || mongoose.model('Category', CategorySchema)) as mongoose.Model<any>
