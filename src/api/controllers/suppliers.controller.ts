/**
 * Suppliers. Base: /api/suppliers (token)
 *
 * GET    /     query { page, limit, search }
 * GET    /:id  params { id }
 * POST   /     { suppliersName, supplierPhone, suppliersContact, raiseOrder, deliverOrder, isActive }
 * PUT    /:id  params { id }, same body as POST
 * DELETE /:id  params { id }. Full access.
 */
import SuppliersModel from '../models/suppliers.model'
import { isValidObjectId } from 'mongoose'
import { logError } from '../utils/logError'
import {
  assertUnpaginatedResultLimit,
  createPaginatedResponse,
  escapeRegex,
  getPagination,
  MAX_UNPAGINATED_RESULTS
} from '../utils/pagination'
import { httpError, queryValue, type ApiResponse, type NativeRequest, type RequestBody } from '../types'

const getSuppliers = async (req: NativeRequest, res: ApiResponse) => {
  const pagination = getPagination(req.query)
  if (pagination.error) {
    return res.status(400).json({ message: pagination.error })
  }

  try {
    const search = queryValue(req.query?.search).trim()
    const filter: RequestBody = {}
    if (search) {
      const regex = { $regex: escapeRegex(search), $options: 'i' }
      filter.$or = [
        { suppliersName: regex },
        { suppliersContact: regex },
        { supplierPhone: regex }
      ]
    }
    const base = () => SuppliersModel.find(filter)
    if (!pagination.requested) {
      const data = await base()
        .sort({ suppliersName: 1 })
        .limit(MAX_UNPAGINATED_RESULTS + 1)
        .lean()
      assertUnpaginatedResultLimit(data)
      return res.status(200).json(data)
    }

    const [data, total] = await Promise.all([
      base()
        .sort({ suppliersName: 1 })
        .skip(pagination.skip)
        .limit(pagination.limit)
        .lean(),
      SuppliersModel.countDocuments(filter)
    ])

    return res
      .status(200)
      .json(createPaginatedResponse(data, total, pagination))
  } catch (error) {
    const normalized = httpError(error)
    if (normalized.status) {
      return res.status(normalized.status).json({ message: normalized.message })
    }
    logError('suppliers.list', error)
    res.status(500).json({
      message: 'Error al cargar los proveedores'
    })
  }
}

const getSupplier = async (req: NativeRequest, res: ApiResponse) => {
  const { id } = req.params
  if (!isValidObjectId(id))
    return res.status(400).json({ message: 'ID inválido' })
  try {
    const data = await SuppliersModel.findById(id).lean()
    if (!data)
      return res.status(404).json({ message: 'Proveedor no encontrado' })
    res.status(200).json(data)
  } catch (error) {
    logError('suppliers.get', httpError(error))
    res.status(500).json({ message: 'Error al cargar el proveedor' })
  }
}

const createSupplier = async (req: NativeRequest, res: ApiResponse) => {
  const {
    suppliersName,
    supplierPhone,
    suppliersContact,
    raiseOrder,
    deliverOrder,
    isActive
  } = req.body
  if (!suppliersName)
    return res
      .status(400)
      .json({ message: 'El nombre del proveedor es requerido' })
  try {
    const newSupplier = new SuppliersModel({
      suppliersName,
      supplierPhone,
      suppliersContact,
      raiseOrder,
      deliverOrder,
      isActive
    })
    const data = await newSupplier.save()
    res.status(201).json(data)
  } catch (error) {
    logError('suppliers.create', httpError(error))
    res.status(500).json({ message: 'Error al crear el proveedor' })
  }
}

const updateSupplier = async (req: NativeRequest, res: ApiResponse) => {
  const { id } = req.params
  const {
    suppliersName,
    supplierPhone,
    suppliersContact,
    raiseOrder,
    deliverOrder,
    isActive
  } = req.body
  if (!isValidObjectId(id))
    return res.status(400).json({ message: 'ID inválido' })
  try {
    const data = await SuppliersModel.findOneAndUpdate(
      { _id: id },
      {
        suppliersName,
        supplierPhone,
        suppliersContact,
        raiseOrder,
        deliverOrder,
        isActive
      },
      { returnDocument: 'after', runValidators: true }
    ).lean()
    if (!data)
      return res.status(404).json({ message: 'Proveedor no encontrado' })
    res.status(200).json(data)
  } catch (error) {
    logError('suppliers.update', httpError(error))
    res.status(500).json({
      message: 'Error al actualizar el proveedor'
    })
  }
}

const deleteSupplier = async (req: NativeRequest, res: ApiResponse) => {
  const { id } = req.params
  if (!isValidObjectId(id))
    return res.status(400).json({ message: 'ID inválido' })
  try {
    const data = await SuppliersModel.deleteOne({ _id: id })
    if (data.deletedCount === 0)
      return res.status(404).json({ message: 'Proveedor no encontrado' })
    res.status(200).json({ message: 'Proveedor eliminado exitosamente' })
  } catch (error) {
    logError('suppliers.delete', httpError(error))
    res.status(500).json({ message: 'Error al eliminar el proveedor' })
  }
}

export {
  getSupplier,
  getSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier
}
