import ActionIconButton from '@/components/molecules/ActionIconButton'
import DataList, { Column } from '@/components/organisms/DataList'
import SupplierActive from './SupplierActive'
import SupplierPhone from './SupplierPhone'

interface SupplierRow {
  _id: string
  suppliersName?: string
  suppliersContact?: string
  supplierPhone?: string
  raiseOrder?: string
  deliverOrder?: string
  isActive?: boolean
}

const dash = (value) => value || '-'

const TableSuppliers = ({
  suppliers,
  total,
  hasNextPage,
  fetchNextPage,
  isFetchingNextPage,
  handleUpdate,
  handleDelete,
  canManage = true,
  canDelete = true
}) => (
  <DataList<SupplierRow>
    rows={suppliers}
    rowKey={(supplier) => supplier?._id}
    total={total}
    hasNextPage={hasNextPage}
    fetchNextPage={fetchNextPage}
    isFetchingNextPage={isFetchingNextPage}
  >
    <Column<SupplierRow> header="Proveedor" primary>
      {(supplier) => supplier?.suppliersName}
    </Column>
    <Column<SupplierRow> header="Contacto">
      {(supplier) => dash(supplier?.suppliersContact)}
    </Column>
    <Column<SupplierRow> header="Teléfono">
      {(supplier) => <SupplierPhone phone={supplier?.supplierPhone} />}
    </Column>
    <Column<SupplierRow> header="Pedido">{(supplier) => dash(supplier?.raiseOrder)}</Column>
    <Column<SupplierRow> header="Entrega">
      {(supplier) => dash(supplier?.deliverOrder)}
    </Column>
    <Column<SupplierRow> header="Activo" aside>
      {(supplier) => <SupplierActive active={supplier?.isActive} />}
    </Column>
    {canManage && (
      <Column<SupplierRow> header="Opciones" align="center" actions>
        {(supplier) => (
          <>
            <ActionIconButton
              action="edit"
              label="Editar"
              onClick={() => handleUpdate(supplier)}
            />
            {canDelete && <ActionIconButton
              action="delete"
              label="Eliminar"
              onClick={() => handleDelete(supplier?._id)}
            />}
          </>
        )}
      </Column>
    )}
  </DataList>
)

export default TableSuppliers
