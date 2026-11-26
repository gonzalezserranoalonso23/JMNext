import mongoose from 'mongoose'
import { createSchema } from '../config/createSchema'

const supplierSchema = createSchema({
  suppliersName: {
    type: String,
    required: [true, 'Proporcionar un nombre de proveedor'],
    unique: [true, 'El nombre de proveedor ya existe']
  },
  suppliersContact: {
    type: String,
    required: [true, 'Proporcionar un contacto de proveedor']
  },
  supplierPhone: {
    type: String,
    required: [true, 'Proporcionar un número de teléfono']
  },

  raiseOrder: {
    type: String
  },
  deliverOrder: {
    type: String
  },
  isActive: {
    type: Boolean
  }
})

export default (mongoose.models.Supplier || mongoose.model('Supplier', supplierSchema)) as mongoose.Model<any>
