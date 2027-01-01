import { CATEGORY_FIELDS, SUPPLIER_FIELDS } from '../utils/projections'
import ProductsModel from '../models/products.model'
import SuppliersModel from '../models/suppliers.model'
import CategoriesModel from '../models/categories.model'
import {
  accentInsensitiveRegex,
  assertUnpaginatedResultLimit,
  createPaginatedResponse,
  MAX_UNPAGINATED_RESULTS,
  type Pagination,
  type PaginationQuery
} from '../utils/pagination'
import {
  productTokenMatch,
  searchTokens
} from '../utils/productSearch'

const project = (fields: string): Record<string, 1> =>
  Object.fromEntries(fields.split(' ').map((field) => [field, 1]))

const lookupStages = () => [
  {
    $lookup: {
      from: CategoriesModel.collection.name,
      localField: 'category',
      foreignField: '_id',
      pipeline: [{ $project: project(CATEGORY_FIELDS) }],
      as: 'category'
    }
  },
  {
    $lookup: {
      from: SuppliersModel.collection.name,
      localField: 'supplier',
      foreignField: '_id',
      pipeline: [{ $project: project(SUPPLIER_FIELDS) }],
      as: 'supplier'
    }
  },
  {
    $set: {
      category: { $ifNull: [{ $arrayElemAt: ['$category', 0] }, null] },
      supplier: { $ifNull: [{ $arrayElemAt: ['$supplier', 0] }, null] }
    }
  }
]

export const listProducts = async (queryParams: PaginationQuery = {}, pagination: Pagination) => {
  const search = typeof queryParams.search === 'string' ? queryParams.search.trim() : ''
  if (!search) {
    const query = ProductsModel.find()
      .populate('category', CATEGORY_FIELDS)
      .populate('supplier', SUPPLIER_FIELDS)
      .lean()

    if (!pagination.requested) {
      const data = await query
        .sort({ productName: 1, _id: 1 })
        .limit(MAX_UNPAGINATED_RESULTS + 1)
      assertUnpaginatedResultLimit(data)
      return data
    }

    const [data, total] = await Promise.all([
      query
        .sort({ productName: 1, _id: 1 })
        .skip(pagination.skip)
        .limit(pagination.limit),
      ProductsModel.countDocuments({})
    ])
    return createPaginatedResponse(data, total, pagination)
  }

  const tokens = searchTokens(search)
  if (!tokens.length) {
    return pagination.requested ? createPaginatedResponse([], 0, pagination) : []
  }

  const suppliers = await SuppliersModel.find(
    productTokenMatch(tokens, ['suppliersName']),
    { _id: 1 }
  ).lean()
  const supplierIds = suppliers.map((item) => item._id)
  const textMatch = productTokenMatch(tokens)
  const nameHit = {
    $and: tokens.map((token) => ({
      $regexMatch: {
        input: '$productName',
        regex: accentInsensitiveRegex(token),
        options: 'i'
      }
    }))
  }
  const match = supplierIds.length
    ? { $or: [textMatch, { supplier: { $in: supplierIds } }] }
    : textMatch

  const pageStages = pagination.requested
    ? [{ $skip: pagination.skip }, { $limit: pagination.limit }]
    : [{ $limit: MAX_UNPAGINATED_RESULTS + 1 }]
  const [result] = await ProductsModel.aggregate([
    { $match: match },
    { $addFields: { textHit: nameHit } },
    { $sort: { textHit: -1, productName: 1, _id: 1 } },
    {
      $facet: {
        meta: [{ $count: 'total' }],
        data: [...pageStages, ...lookupStages(), { $unset: 'textHit' }]
      }
    }
  ])
  const data = result?.data ?? []
  if (!pagination.requested) assertUnpaginatedResultLimit(data)
  const total = result?.meta?.[0]?.total ?? 0
  return pagination.requested
    ? createPaginatedResponse(data, total, pagination)
    : data
}

