import ActionIconButton from '@/components/molecules/ActionIconButton'
import DataList, { Column } from '@/components/organisms/DataList'
import { formatCurrency } from '@/utils/commonFunctions'

interface DailyRecord {
  _id: string
  date: string
  cashSales?: number
  cardSales?: number
  totalSales?: number
  totalTransactions?: number
}

const TableDailyInformation = ({
  records,
  total = records.length,
  hasNextPage,
  fetchNextPage,
  isFetchingNextPage,
  handleUpdate = (_record: DailyRecord) => undefined,
  handleDelete = (_id: string) => undefined,
  canManage = false
}: { records: DailyRecord[]; total?: number; hasNextPage?: boolean; fetchNextPage: () => void; isFetchingNextPage: boolean; handleUpdate?: (record: DailyRecord) => void; handleDelete?: (id: string) => void; canManage?: boolean }) => (
  <DataList<DailyRecord>
    rows={records}
    rowKey={(record) => record._id}
    total={total}
    hasNextPage={hasNextPage}
    fetchNextPage={fetchNextPage}
    isFetchingNextPage={isFetchingNextPage}
    totalLabel={`Total: ${total} registros`}
  >
    <Column<DailyRecord> header="Fecha" primary>
      {(record) => record.date}
    </Column>
    <Column<DailyRecord> header="Efectivo" align="right">
      {(record) => formatCurrency(record.cashSales)}
    </Column>
    <Column<DailyRecord> header="Tarjeta" align="right">
      {(record) => formatCurrency(record.cardSales)}
    </Column>
    <Column<DailyRecord> header="Ventas totales" align="right">
      {(record) => formatCurrency(record.totalSales)}
    </Column>
    <Column<DailyRecord> header="Transacciones" align="center">
      {(record) => record.totalTransactions}
    </Column>
    {canManage && (
      <Column<DailyRecord> header="Acciones" align="center" actions>
        {(record) => (
          <>
            <ActionIconButton
              action="edit"
              label="Editar"
              onClick={() => handleUpdate(record)}
            />
            <ActionIconButton
              action="delete"
              label="Eliminar"
              onClick={() => handleDelete(record._id)}
            />
          </>
        )}
      </Column>
    )}
  </DataList>
)

export default TableDailyInformation
