import { Trash2 } from 'lucide-react'
import { Button } from '@/components/atoms/button'
import { Card } from '@/components/atoms/card'
import { formatAmount, formatDenomination } from '@/utils/cash'
import { formatDateTime } from '@/utils/dateDisplay'
import { denominationEntries } from '../cashHistory.utils'

const DenominationList = ({ denominations, label }) => {
  const entries = denominationEntries(denominations)
  if (!entries.length) return '—'
  return (
    <ul aria-label={label} className="flex flex-wrap gap-2">
      {entries.map(({ denomination, quantity }) => (
        <li
          key={denomination}
          className="rounded-md border bg-muted/40 px-2 py-1 text-xs font-medium"
        >
          {formatDenomination(denomination)} × {quantity}
        </li>
      ))}
    </ul>
  )
}

const HistoryField = ({ label, children, wide = false }) => (
  <div className={wide ? 'col-span-2' : undefined}>
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="break-words">{children}</dd>
  </div>
)

const CashHistoryCard = ({ item, onDelete, isDeleting }) => {
  const deleteLabel = `Eliminar registro del ${formatDateTime(item.closeAt)}`

  return (
    <Card as="article" className="gap-3 p-4">
      <header className="flex items-start justify-between gap-3">
        <h2 className="text-base font-semibold">Caja cerrada</h2>
        <Button
          type="button"
          size="sm"
          variant="destructive"
          aria-label={deleteLabel}
          disabled={isDeleting}
          onClick={() => onDelete(item._id)}
        >
          <Trash2 aria-hidden="true" />
          Eliminar
        </Button>
      </header>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-3 text-sm">
        <HistoryField label="Abierta">{formatDateTime(item.openAt)}</HistoryField>
        <HistoryField label="Cerrada">{formatDateTime(item.closeAt)}</HistoryField>
        <HistoryField label="Usuario apertura">
          {item.openedBy?.fullName || item.openedBy?.username || '—'}
        </HistoryField>
        <HistoryField label="Usuario cierre">
          {item.closedBy?.fullName || item.closedBy?.username || '—'}
        </HistoryField>
        <HistoryField label="Denominaciones apertura" wide>
          <DenominationList
            denominations={item.openingDenominations}
            label="Denominaciones apertura"
          />
        </HistoryField>
        <HistoryField label="Total contado (apertura)">
          {formatAmount(item.OpenAmount)}
        </HistoryField>
        <HistoryField label="Registro Yomp (apertura)">
          {formatAmount(item.YompRegisterOpened)}
        </HistoryField>
        <HistoryField label="Denominaciones cierre" wide>
          <DenominationList
            denominations={item.closingDenominations}
            label="Denominaciones cierre"
          />
        </HistoryField>
        <HistoryField label="Total contado (cierre)">
          {formatAmount(item.ClosedAmount)}
        </HistoryField>
        <HistoryField label="Registro Yomp (cierre)">
          {formatAmount(item.YompRegisterClosed)}
        </HistoryField>
      </dl>
    </Card>
  )
}

export default CashHistoryCard
