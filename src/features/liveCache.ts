interface CatalogItem {
  _id?: unknown
  categories?: unknown
  suppliersName?: unknown
  productName?: unknown
  productDescription?: unknown
  purchasePrice?: unknown
  productPrice?: unknown
  productStock?: unknown
  minimumProductStock?: unknown
  isActive?: unknown
  supplier?: unknown
  category?: unknown
}

interface Catalogs {
  suppliers?: CatalogItem[]
  categories?: CatalogItem[]
}

interface CacheRow {
  _id?: unknown
  supplier?: unknown
  category?: unknown
  [key: string]: unknown
}

interface CachePage {
  data?: CacheRow[]
  total?: number
  [key: string]: unknown
}

interface CachePages {
  pages: CachePage[]
  [key: string]: unknown
}

interface CacheData {
  data: CacheRow[]
  [key: string]: unknown
}

const hasPages = (value: unknown): value is CachePages =>
  typeof value === 'object' && value !== null && Array.isArray((value as { pages?: unknown }).pages)

const hasData = (value: unknown): value is CacheData =>
  typeof value === 'object' && value !== null && Array.isArray((value as { data?: unknown }).data)

export const idOf = (value: unknown): string => {
  if (!value) return ''
  if (typeof value === 'object' && value !== null) {
    return String((value as { _id?: unknown })._id || '')
  }
  return String(value)
}

const relation = (
  nextValue: unknown,
  currentValue: unknown,
  catalog: CatalogItem[] | undefined,
  labelKey: string
) => {
  if (nextValue && typeof nextValue === 'object' && (nextValue as Record<string, unknown>)[labelKey]) {
    return nextValue
  }
  const nextId = idOf(nextValue)
  if (!nextId) return currentValue
  if (
    nextId === idOf(currentValue) &&
    currentValue &&
    typeof currentValue === 'object'
  ) {
    return currentValue
  }
  return (
    (catalog || []).find((item) => String(item._id) === nextId) || currentValue
  )
}

const mapRows = (current: unknown, mapRow: (row: CacheRow) => CacheRow): unknown => {
  if (!current) return current
  if (Array.isArray(current)) return current.map((row) => mapRow(row as CacheRow))
  if (hasPages(current)) {
    return {
      ...current,
      pages: current.pages.map((page) =>
        Array.isArray(page?.data)
          ? { ...page, data: page.data.map(mapRow) }
          : page
      )
    }
  }
  if (hasData(current)) {
    return { ...current, data: current.data.map(mapRow) }
  }
  return current
}

// Paint the change on pages already loaded before the list responds.
export const applyProductUpdate = (current: unknown, updated: CatalogItem, catalogs: Catalogs = {}) => {
  if (!current || !updated?._id) return current
  return mapRows(current, (row) => {
    if (idOf(row) !== idOf(updated)) return row
    return {
      ...row,
      ...updated,
      supplier: relation(
        updated.supplier,
        row.supplier,
        catalogs.suppliers,
        'suppliersName'
      ),
      category: relation(
        updated.category,
        row.category,
        catalogs.categories,
        'categories'
      )
    }
  })
}

export const withRelations = (product: CatalogItem | null | undefined, catalogs: Catalogs = {}) => {
  if (!product) return product
  return {
    ...product,
    supplier: relation(
      product.supplier,
      null,
      catalogs.suppliers,
      'suppliersName'
    ),
    category: relation(
      product.category,
      null,
      catalogs.categories,
      'categories'
    )
  }
}

export const prependProduct = (current: unknown, product: CatalogItem) => {
  if (!product?._id) return current
  if (Array.isArray(current)) {
    if (current.some((row) => idOf(row) === idOf(product))) return current
    return [product, ...current]
  }
  if (!hasPages(current) || !current.pages.length) return current
  if (
    current.pages.some((page) =>
      (page.data || []).some((row) => idOf(row) === idOf(product))
    )
  ) {
    return current
  }
  return {
    ...current,
    pages: current.pages.map((page, index) => ({
      ...page,
      total: (page.total ?? 0) + 1,
      data: index === 0 ? [product, ...(page.data || [])] : page.data
    }))
  }
}

export const removeProduct = (current: unknown, id: unknown) => {
  const target = idOf(id)
  if (!target || !current) return current
  if (Array.isArray(current)) {
    return current.filter((row) => idOf(row) !== target)
  }
  if (hasPages(current)) {
    let removed = 0
    const pages = current.pages.map((page) => ({
      ...page,
      data: (page.data || []).filter((row) => {
        const drop = idOf(row) === target
        if (drop) removed += 1
        return !drop
      })
    }))
    if (!removed) return current
    return {
      ...current,
      pages: pages.map((page) => ({
        ...page,
        total: Math.max(0, (page.total ?? 0) - removed)
      }))
    }
  }
  if (hasData(current)) {
    return {
      ...current,
      data: current.data.filter((row) => idOf(row) !== target)
    }
  }
  return current
}

