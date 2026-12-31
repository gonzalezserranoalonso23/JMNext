import { useMemo, useState } from 'react'
import {
  useGetProductPages,
  useDeleteProduct,
  useCreateProduct,
  useUpdateProduct
} from '@/features/products.features'
import { getAllProducts } from '@/services/products.services'
import { notifyError } from '@/libs/handleErrors'
import { todayLocal } from '@/utils/dateDisplay'
import ModalProducts from './ModalProducts'
import useFilterQuery from '@/hooks/useFilterQuery'
import FormFilter from '@/components/molecules/FormFilter'
import { Card } from '@/components/atoms/card'
import { Button } from '@/components/atoms/button'
import TableProducts from './TableProducts'
import { hasFullAccess } from '@/auth/access'
import { useIsAdmin } from '@/features/users.features'
import type { ProductRecord } from '@/services/products.services'

const SectionProducts = () => {
  const [dataFilter, setDataFilter] = useFilterQuery()
  const search = dataFilter.trim()
  const {
    data: productPages,
    isLoading,
    isError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useGetProductPages(search)
  const products = useMemo(
    () => productPages?.pages.flatMap((page) => page.data) || [],
    [productPages]
  )
  const totalProducts = productPages?.pages[0]?.total || 0

  const fullAccess = hasFullAccess(useIsAdmin())
  const createProduct = useCreateProduct()
  const updateProduct = useUpdateProduct()
  const deleteProduct = useDeleteProduct()

  const [modalShow, setModalShow] = useState(false)
  const [product, setProduct] = useState<ProductRecord | null>(null)
  const [update, setUpdate] = useState(false)
  const [isExporting, setIsExporting] = useState(false)

  const handleExport = async () => {
    setIsExporting(true)
    try {
      const { exportProductsToExcel } = await import('@/utils/exportExcel')
      const rows = await getAllProducts(dataFilter)
      await exportProductsToExcel(rows as unknown as Record<string, unknown>[], `productos_${todayLocal()}.xlsx`)
    } catch (error) {
      notifyError(error, 'No se pudieron exportar los productos a Excel')
    } finally {
      setIsExporting(false)
    }
  }

  const handleClose = () => setModalShow(false)
  const handleShow = () => setModalShow(true)

  const handleDelete = (id: string) => {
    const sure = window.confirm('Esta seguro que desea borrar?')
    if (sure) return deleteProduct.mutate(id)
  }

  const handleUpdate = (data: ProductRecord) => {
    handleShow()
    setProduct(data)
    setUpdate(true)
  }

  const handleToggleActive = (product: ProductRecord) =>
    updateProduct.mutate({
      id: product?._id,
      body: { isActive: !(product?.isActive ?? true) }
    })

  return (
    <Card
      as="section"
      className="gap-4 p-4 sm:p-6"
      aria-labelledby="products-title"
    >
      <header className="page-section-header">
        <h1 id="products-title" className="page-section-title">
          Productos
        </h1>
        <div className="page-section-actions">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExport}
            disabled={
              isLoading || isError || isExporting || totalProducts === 0
            }
          >
            {isExporting ? 'Exportando...' : 'Exportar a Excel'}
          </Button>
          {fullAccess && (
            <Button size="sm" className="h-11" onClick={handleShow}>
              + Crear Producto
            </Button>
          )}
        </div>
      </header>
        <FormFilter
        id="product-filter"
        label="Buscar producto"
        placeholder="Nombre, marca o presentación..."
        value={dataFilter}
        onChange={setDataFilter}
      />
      {!update ? (
        <ModalProducts
          modalShow={modalShow}
          handleClose={handleClose}
            action={{ mutate: (value, options) => createProduct.mutate(value as Record<string, unknown>, { onSuccess: options?.onSuccess }) }}
          type="Crear"
          setUpdate={setUpdate}
        />
      ) : (
        <ModalProducts
          product={product}
          modalShow={modalShow}
          handleClose={handleClose}
            action={{ mutate: (value, options) => {
              if (typeof value === 'object' && value && 'id' in value && 'body' in value) {
                updateProduct.mutate({ id: String(value.id), body: value.body as Record<string, unknown> }, { onSuccess: options?.onSuccess })
              }
            } }}
          type="Editar"
          setUpdate={setUpdate}
        />
      )}

      <TableProducts
        products={products}
        total={totalProducts}
        hasNextPage={hasNextPage}
        fetchNextPage={fetchNextPage}
        isFetchingNextPage={isFetchingNextPage}
        isLoading={isLoading}
        isError={isError}
        handleUpdate={handleUpdate}
        handleDelete={handleDelete}
        handleToggleActive={handleToggleActive}
        canManage
        canDelete={fullAccess}
      />
    </Card>
  )
}

export default SectionProducts
