import mongoose from 'mongoose'
import { createSchema } from '../config/createSchema'

export interface SupplierDocument {
  suppliersName: string
  suppliersContact: string
  supplierPhone: string
  raiseOrder?: string
  deliverOrder?: string
  isActive?: boolean
}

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

export default (mongoose.models.Supplier || mongoose.model<SupplierDocument>('Supplier', supplierSchema)) as mongoose.Model<SupplierDocument>
