import { roundTo, yieldToMain } from '@/utils/commonFunctions'
import { isoDay } from '@/utils/dateDisplay'

const HEADER_STYLE = { fontWeight: 'bold', backgroundColor: '#fbbf24' }
const EXPORT_CHUNK_SIZE = 250

interface ExportRecord {
  date?: unknown
  cashSales?: unknown
  cardSales?: unknown
  totalSales?: unknown
  totalTransactions?: unknown
  productName?: unknown
  productDescription?: unknown
  purchasePrice?: unknown
  productPrice?: unknown
  productStock?: unknown
  minimumProductStock?: unknown
  supplier?: unknown
  category?: unknown
  isActive?: unknown
}
type ExportCell = { value: string | number; type: typeof String | typeof Number; format?: string }
const headerCell = (value: string): ExportCell => ({ value, ...HEADER_STYLE, type: String })

const moneyCell = (value: unknown): ExportCell =>
  value == null
    ? { value: '', type: String }
    : { value: roundTo(value, 2), type: Number, format: '#,##0.00' }

const mapInChunks = async (records: ExportRecord[], toRow: (record: ExportRecord) => ExportCell[]) => {
  const rows = []
  for (let index = 0; index < records.length; index += EXPORT_CHUNK_SIZE) {
    const chunk = records.slice(index, index + EXPORT_CHUNK_SIZE)
    for (const record of chunk) rows.push(toRow(record))
    if (index + EXPORT_CHUNK_SIZE < records.length) await yieldToMain()
  }
  return rows
}

const textCell = (value: unknown): ExportCell => ({
  value: value ? String(value) : '',
  type: String
})

const qtyCell = (value: unknown): ExportCell => ({
  value: roundTo(value, 3),
  type: Number,
  format: '#,##0.000'
})

const supplierName = (product: ExportRecord) => {
  const supplier = product.supplier
  if (!supplier || typeof supplier !== 'object') return ''
  const value = supplier as Record<string, unknown>
  return String(value.suppliersName || value.name || '')
}

const categoryName = (product: ExportRecord) => product?.category && typeof product.category === 'object' && product.category !== null && 'categories' in product.category ? String(product.category.categories || '') : ''

const toProductRow = (product: ExportRecord): ExportCell[] => [
  textCell(product?.productName),
  textCell(product?.productDescription),
  moneyCell(product?.purchasePrice),
  moneyCell(product?.productPrice),
  qtyCell(product?.productStock),
  qtyCell(product?.minimumProductStock),
  textCell(supplierName(product)),
  textCell(categoryName(product)),
  textCell(product?.isActive === false ? 'Desactivado' : 'Activado')
]

const writeSheet = async (titles: string[], rows: ExportCell[][], columns: Array<{ width: number }>, fileName: string) => {
  const { default: writeExcelFile } = await import('write-excel-file/browser')
  await writeExcelFile([titles.map(headerCell), ...rows], { columns }).toFile(
    fileName
  )
}

export const exportProductsToExcel = async (products: ExportRecord[], fileName: string) => {
  const rows = await mapInChunks(products, toProductRow)
  await writeSheet(
    [
      'Producto',
      'Descripción',
      'Compra',
      'Venta',
      'Stock',
      'Stock mín.',
      'Proveedor',
      'Categoría',
      'Estado'
    ],
    rows,
    [
      { width: 30 },
      { width: 36 },
      { width: 12 },
      { width: 12 },
      { width: 12 },
      { width: 12 },
      { width: 24 },
      { width: 20 },
      { width: 14 }
    ],
    fileName
  )
}

const toDailyInformationRow = (record: ExportRecord): ExportCell[] => [
  textCell(isoDay(record?.date)),
  moneyCell(record?.cashSales),
  moneyCell(record?.cardSales),
  moneyCell(record?.totalSales),
  qtyCell(record?.totalTransactions)
]

export const exportDailyInformationToExcel = async (
  records: ExportRecord[],
  fileName: string
) => {
  const rows = await mapInChunks(records, toDailyInformationRow)
  await writeSheet(
    ['Fecha', 'Efectivo', 'Tarjeta', 'Ventas totales', 'Transacciones'],
    rows,
    [{ width: 12 }, { width: 14 }, { width: 14 }, { width: 16 }, { width: 16 }],
    fileName
  )
}

