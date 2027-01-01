/**
 * Product categories. Base: /api/categories (token)
 *
 * GET    /      query { page, limit, search }. Unpaginated calls are capped.
 * GET    /:id   params { id }
 * POST   /      { categories }
 * PUT    /:id   params { id }, { categories }
 * DELETE /:id   params { id }. Full access.
 */
import CategoriesModel from '../models/categories.model'
import { isValidObjectId } from 'mongoose'
import { logError } from '../utils/logError'
import { httpError, type ApiResponse, type NativeRequest } from '../types'
import {
  accentInsensitiveRegex,
  assertUnpaginatedResultLimit,
  createPaginatedResponse,
  getPagination,
  MAX_UNPAGINATED_RESULTS
} from '../utils/pagination'

const getCategories = async (req: NativeRequest, res: ApiResponse) => {
  const pagination = getPagination(req.query)
  if (pagination.error) {
    return res.status(400).json({ message: pagination.error })
  }

  try {
    const search = String(req.query?.search ?? '').trim()
    const filter = search
      ? { categories: { $regex: accentInsensitiveRegex(search), $options: 'i' } }
      : {}
    const query = CategoriesModel.find(filter).lean()
    if (!pagination.requested) {
      const data = await query
        .sort({ categories: 1 })
        .limit(MAX_UNPAGINATED_RESULTS + 1)
      assertUnpaginatedResultLimit(data)
      return res.status(200).json(data)
    }

    const [data, total] = await Promise.all([
      query
        .sort({ categories: 1 })
        .skip(pagination.skip)
        .limit(pagination.limit),
      CategoriesModel.countDocuments(filter)
    ])

    return res
      .status(200)
      .json(createPaginatedResponse(data, total, pagination))
  } catch (error) {
    const normalized = httpError(error)
    if (normalized.status) {
      return res.status(normalized.status).json({ message: normalized.message })
    }
    logError('categories.list', error)
    res.status(500).json({ message: 'Error al cargar las categorías' })
  }
}

const getCategory = async (req: NativeRequest, res: ApiResponse) => {
  const { id } = req.params
  if (!isValidObjectId(id))
    return res.status(400).json({ message: 'ID inválido' })
  try {
    const data = await CategoriesModel.findById(id).lean()
    if (!data)
      return res.status(404).json({ message: 'Categoría no encontrada' })
    res.status(200).json(data)
  } catch (error) {
    logError('categories.get', httpError(error))
    res.status(500).json({ message: 'Error al cargar la categoría' })
  }
}

const createCategory = async (req: NativeRequest, res: ApiResponse) => {
  const { categories } = req.body
  if (!categories)
    return res
      .status(400)
      .json({ message: 'El nombre de la categoría es requerido' })
  try {
    const newCategory = new CategoriesModel({ categories })
    const data = await newCategory.save()
    res.status(201).json(data)
  } catch (error) {
    logError('categories.create', httpError(error))
    res.status(500).json({ message: 'Error al crear la categoría' })
  }
}

const updateCategory = async (req: NativeRequest, res: ApiResponse) => {
  const { id } = req.params
  const { categories } = req.body
  if (!isValidObjectId(id))
    return res.status(400).json({ message: 'ID inválido' })
  try {
    const data = await CategoriesModel.findOneAndUpdate(
      { _id: id },
      { categories },
      { returnDocument: 'after', runValidators: true }
    ).lean()
    if (!data)
      return res.status(404).json({ message: 'Categoría no encontrada' })
    res.status(200).json(data)
  } catch (error) {
    logError('categories.update', httpError(error))
    res.status(500).json({
      message: 'Error al actualizar la categoría'
    })
  }
}

const deleteCategory = async (req: NativeRequest, res: ApiResponse) => {
  const { id } = req.params
  if (!isValidObjectId(id))
    return res.status(400).json({ message: 'ID inválido' })
  try {
    const data = await CategoriesModel.deleteOne({ _id: id })
    if (data.deletedCount === 0)
      return res.status(404).json({ message: 'Categoría no encontrada' })
    res.status(200).json({ message: 'Categoría eliminada exitosamente' })
  } catch (error) {
    logError('categories.delete', httpError(error))
    res.status(500).json({ message: 'Error al eliminar la categoría' })
  }
}

export {
  getCategory,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory
}
