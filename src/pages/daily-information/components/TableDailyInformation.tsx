import ActionIconButton from '@/components/molecules/ActionIconButton'
import DataList, { Column } from '@/components/organisms/DataList'
import { formatCurrency } from '@/utils/commonFunctions'
import type { DailyInformationRecord } from '@/types/dailyInformation'

const TableDailyInformation = ({
  records,
  total = records.length,
  hasNextPage,
  fetchNextPage,
  isFetchingNextPage,
  handleUpdate = (_record: DailyInformationRecord) => undefined,
  handleDelete = (_id: string) => undefined,
  canManage = false
}: { records: DailyInformationRecord[]; total?: number; hasNextPage?: boolean; fetchNextPage: () => void; isFetchingNextPage: boolean; handleUpdate?: (record: DailyInformationRecord) => void; handleDelete?: (id: string) => void; canManage?: boolean }) => (
  <DataList<DailyInformationRecord>
    rows={records}
    rowKey={(record) => record._id}
    total={total}
    hasNextPage={hasNextPage}
    fetchNextPage={fetchNextPage}
    isFetchingNextPage={isFetchingNextPage}
    totalLabel={`Total: ${total} registros`}
  >
    <Column<DailyInformationRecord> header="Fecha" primary>
      {(record) => record.date}
    </Column>
    <Column<DailyInformationRecord> header="Efectivo" align="right">
      {(record) => formatCurrency(record.cashSales)}
    </Column>
    <Column<DailyInformationRecord> header="Tarjeta" align="right">
      {(record) => formatCurrency(record.cardSales)}
    </Column>
    <Column<DailyInformationRecord> header="Ventas totales" align="right">
      {(record) => formatCurrency(record.totalSales)}
    </Column>
    <Column<DailyInformationRecord> header="Transacciones" align="center">
      {(record) => record.totalTransactions}
    </Column>
    {canManage && (
      <Column<DailyInformationRecord> header="Acciones" align="center" actions>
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
