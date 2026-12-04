// @ts-nocheck
import { Alert } from '@/components/atoms/alert'
import { Button } from '@/components/atoms/button'
import { Card } from '@/components/atoms/card'
import {
  useCreateSupplier,
  useDeleteSupplier,
  useUpdateSupplier,
  useGetSupplierPages
} from '@/features/suppliers.features'
import { useCatalogEditor } from '@/hooks/useCatalogEditor'
import ModalSuppliers from './ModalSuppliers'
import ListSkeleton from '@/components/molecules/ListSkeleton'
import TableSuppliers from './TableSuppliers'
import useFilterQuery from '@/hooks/useFilterQuery'
import FormFilter from '@/components/molecules/FormFilter'
import { hasFullAccess } from '@/auth/access'
import { useIsAdmin } from '@/features/users.features'

const SectionSuppliers = () => {
  const [dataFilter, setDataFilter] = useFilterQuery()
  const {
    data: supplierPages,
    isLoading,
    isError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useGetSupplierPages(dataFilter)
  const suppliers = supplierPages?.pages.flatMap((page) => page.data) || []
  const totalSuppliers = supplierPages?.pages[0]?.total || 0

  const fullAccess = hasFullAccess(useIsAdmin())
  const createSupplier = useCreateSupplier()
  const updateSupplier = useUpdateSupplier()
  const deleteSupplier = useDeleteSupplier()
  const {
    modalShow,
    item: supplier,
    editing: update,
    setEditing: setUpdate,
    openCreate: handleShow,
    openEdit: handleUpdate,
    close: handleClose,
    remove
  } = useCatalogEditor()

  const handleDelete = (id) => remove(deleteSupplier.mutate, id)

  return (
    <>
      <Card
        as="section"
        aria-labelledby="suppliers-title"
        className="gap-4 p-4 sm:p-6"
      >
        <header className="page-section-header">
          <h1 id="suppliers-title" className="page-section-title">
            Proveedores
          </h1>
          {fullAccess && (
            <Button size="sm" onClick={handleShow}>+ Crear Proveedor</Button>
          )}
        </header>
        <FormFilter
          id="supplier-filter"
          label="Buscar proveedor"
          placeholder="Nombre, contacto o teléfono..."
          value={dataFilter}
          onChange={setDataFilter}
        />
        {!update ? (
          <ModalSuppliers
            modalShow={modalShow}
            handleClose={handleClose}
            action={createSupplier}
            type="Crear"
            setUpdate={setUpdate}
          />
        ) : (
          <ModalSuppliers
            supplier={supplier}
            modalShow={modalShow}
            handleClose={handleClose}
            action={updateSupplier}
            type="Editar"
            setUpdate={setUpdate}
          />
        )}

        {isLoading ? (
          <ListSkeleton />
        ) : isError ? (
          <Alert variant="destructive">Error al cargar los proveedores</Alert>
        ) : suppliers?.length > 0 ? (
          <TableSuppliers
            suppliers={suppliers}
            total={totalSuppliers}
            hasNextPage={hasNextPage}
            fetchNextPage={fetchNextPage}
            isFetchingNextPage={isFetchingNextPage}
            handleUpdate={handleUpdate}
            handleDelete={handleDelete}
            canManage
            canDelete={fullAccess}
          />
        ) : (
          <Alert>No hay proveedores para mostrar</Alert>
        )}
      </Card>
    </>
  )
}

export default SectionSuppliers
// @ts-nocheck
