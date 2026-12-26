import mongoose from 'mongoose'
import { createSchema } from '../config/createSchema'

export interface CategoryDocument {
  categories: string
}

const CategorySchema = createSchema({
  categories: {
    type: String,
    unique: true,
    required: [true, 'Proporcionar una categoría es obligatorio']
  }
})

export default (mongoose.models.Category || mongoose.model<CategoryDocument>('Category', CategorySchema)) as mongoose.Model<CategoryDocument>
