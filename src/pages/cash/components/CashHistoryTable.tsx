import { Trash2 } from 'lucide-react'
import { Button } from '@/components/atoms/button'
import { formatAmount } from '@/utils/cash'
import { formatDateTime } from '@/utils/dateDisplay'
import { displayDenominations } from '../cashHistory.utils'

const CashHistoryTable = ({ history, total, onDelete, isDeleting }) => (
  <div className="overflow-x-auto rounded-md border">
    <table className="w-full text-sm">
      <caption className="mt-2 pb-2 text-sm text-muted-foreground">
        Mostrando {history.length} de {total} cierres
      </caption>
      <thead>
        <tr className="border-b text-left">
          <th className="p-2">Abierta</th>
          <th className="p-2">Usuario apertura</th>
          <th className="p-2">Denominaciones apertura</th>
          <th className="p-2">Total contado (apertura)</th>
          <th className="p-2">Registro Yomp (apertura)</th>
          <th className="p-2">Cerrada</th>
          <th className="p-2">Usuario cierre</th>
          <th className="p-2">Denominaciones cierre</th>
          <th className="p-2">Total contado (cierre)</th>
          <th className="p-2">Registro Yomp (cierre)</th>
          <th className="p-2">Acciones</th>
        </tr>
      </thead>
      <tbody>
        {history.map((item) => {
          const deleteLabel = `Eliminar registro del ${formatDateTime(item.closeAt)}`
          return (
            <tr key={item._id} className="border-b last:border-0">
              <td className="p-2">{formatDateTime(item.openAt)}</td>
              <td className="p-2">
                {item.openedBy?.fullName || item.openedBy?.username || '—'}
              </td>
              <td className="p-2">
                {displayDenominations(item.openingDenominations)}
              </td>
              <td className="p-2">{formatAmount(item.OpenAmount)}</td>
              <td className="p-2">{formatAmount(item.YompRegisterOpened)}</td>
              <td className="p-2">{formatDateTime(item.closeAt)}</td>
              <td className="p-2">
                {item.closedBy?.fullName || item.closedBy?.username || '—'}
              </td>
              <td className="p-2">
                {displayDenominations(item.closingDenominations)}
              </td>
              <td className="p-2">{formatAmount(item.ClosedAmount)}</td>
              <td className="p-2">{formatAmount(item.YompRegisterClosed)}</td>
              <td className="p-2">
                <Button
                  type="button"
                  size="icon"
                  variant="destructive"
                  aria-label={deleteLabel}
                  title="Eliminar registro"
                  disabled={isDeleting}
                  onClick={() => onDelete(item._id)}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  </div>
)

export default CashHistoryTable
