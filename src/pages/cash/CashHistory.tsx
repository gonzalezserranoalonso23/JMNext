import { useState } from 'react'
import { Download, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/atoms/button'
import { Card } from '@/components/atoms/card'
import { Input } from '@/components/atoms/input'
import { Label } from '@/components/atoms/label'
import { Alert } from '@/components/atoms/alert'
import InfiniteScrollFooter from '@/components/molecules/InfiniteScrollFooter'
import PageShell from '@/components/templates/PageShell'
import {
  useCashHistory,
  useDeleteCashHistoryRecord
} from '@/features/cash.features'
import { getAllCashHistory } from '@/services/cash.services'
import { formatAmount, formatDenomination } from '@/utils/cash'
import { formatDateTime, todayLocal } from '@/utils/dateDisplay'

const denominationEntries = (denominations = {}) =>
  Object.entries(denominations)
    .filter(([, quantity]) => Number(quantity) > 0)
    .map(([denomination, quantity]) => [Number(denomination), Number(quantity)])

const displayDenominations = (denominations = {}) =>
  denominationEntries(denominations)
    .map(
      ([denomination, quantity]) =>
        `${formatDenomination(denomination)} × ${quantity}`
    )
    .join(', ') || '—'

const DenominationList = ({ denominations }) => {
  const entries = denominationEntries(denominations)
  if (entries.length === 0) return '—'
  return (
    <ul className="flex flex-wrap gap-2">
      {entries.map(([denomination, quantity]) => (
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

const CashHistory = () => {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const invalidRange = Boolean(from && to && from > to)
  const {
    data: historyPages,
    isLoading,
    isError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useCashHistory({
    from: invalidRange ? '' : from,
    to: invalidRange ? '' : to
  })
  const deleteRegister = useDeleteCashHistoryRecord()
  const history = historyPages?.pages.flatMap((page) => page.data) || []
  const totalHistory = historyPages?.pages[0]?.total || 0

  const handleDelete = (id) => {
    if (
      window.confirm(
        '¿Eliminar este registro de caja? Esta acción no se puede deshacer.'
      )
    ) {
      deleteRegister.mutate(id)
    }
  }

  const exportHistory = async () => {
    try {
      const { exportCashRegistersToExcel } = await import('@/utils/exportExcel')
      const allHistory = await getAllCashHistory({
        from: invalidRange ? '' : from,
        to: invalidRange ? '' : to
      })
      await exportCashRegistersToExcel(allHistory, `cajas_${todayLocal()}.xlsx`)
      toast.success('Reporte descargado')
    } catch {
      toast.error('No se pudo exportar el reporte')
    }
  }

  return (
    <PageShell>
      <Card as="section" className="mx-auto w-full max-w-5xl gap-4 p-4 sm:p-6">
        <header className="page-section-header">
          <div><h1 className="page-section-title">Historial de cajas</h1><p className="text-sm text-muted-foreground">Consulta aperturas, cierres, conteos y responsables.</p></div>
          <Button type="button" size="sm" variant="outline" onClick={exportHistory} disabled={isLoading || isError || !totalHistory}><Download aria-hidden="true" /> Exportar Excel</Button>
        </header>
        <div className="grid gap-3 sm:grid-cols-3">
          <div><Label htmlFor="cash-history-from">Desde</Label><Input id="cash-history-from" type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></div>
          <div><Label htmlFor="cash-history-to">Hasta</Label><Input id="cash-history-to" type="date" value={to} onChange={(event) => setTo(event.target.value)} /></div>
          <Button type="button" variant="ghost" className="self-end" onClick={() => { setFrom(''); setTo('') }}>Limpiar filtros</Button>
        </div>
        {invalidRange ? (
          <Alert variant="destructive">
            La fecha Desde no puede ser mayor que Hasta.
          </Alert>
        ) : isLoading ? (
          <p className="text-sm text-muted-foreground">Cargando historial...</p>
        ) : isError ? (
          <Alert variant="destructive">No se pudo cargar el historial.</Alert>
        ) : history.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No hay cierres registrados para este periodo.
          </p>
        ) : (
          <>
            <div className="grid gap-3 md:hidden">
              {history.map((item) => (
                <Card
                  as="article"
                  key={item._id}
                  className="gap-3 p-4"
                >
                  <header className="flex items-start justify-between gap-3">
                    <h2 className="text-base font-semibold">Caja cerrada</h2>
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      aria-label={`Eliminar registro del ${formatDateTime(item.closeAt)}`}
                      disabled={deleteRegister.isPending}
                      onClick={() => handleDelete(item._id)}
                    >
                      <Trash2 aria-hidden="true" />
                      Eliminar
                    </Button>
                  </header>
                  <dl className="grid grid-cols-2 gap-x-3 gap-y-3 text-sm">
                    <div>
                      <dt className="text-muted-foreground">Abierta</dt>
                      <dd>{formatDateTime(item.openAt)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Cerrada</dt>
                      <dd>{formatDateTime(item.closeAt)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Usuario apertura</dt>
                      <dd className="break-words">
                        {item.openedBy?.fullName ||
                          item.openedBy?.username ||
                          '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Usuario cierre</dt>
                      <dd className="break-words">
                        {item.closedBy?.fullName ||
                          item.closedBy?.username ||
                          '—'}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-muted-foreground">
                        Denominaciones apertura
                      </dt>
                      <dd className="pt-1">
                        <DenominationList
                          denominations={item.openingDenominations}
                        />
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">
                        Total contado (apertura)
                      </dt>
                      <dd>{formatAmount(item.OpenAmount)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">
                        Registro Yomp (apertura)
                      </dt>
                      <dd>{formatAmount(item.YompRegisterOpened)}</dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-muted-foreground">
                        Denominaciones cierre
                      </dt>
                      <dd className="pt-1">
                        <DenominationList
                          denominations={item.closingDenominations}
                        />
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">
                        Total contado (cierre)
                      </dt>
                      <dd>{formatAmount(item.ClosedAmount)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">
                        Registro Yomp (cierre)
                      </dt>
                      <dd>{formatAmount(item.YompRegisterClosed)}</dd>
                    </div>
                  </dl>
                </Card>
              ))}
            </div>
            <div className="hidden overflow-x-auto rounded-md border md:block">
              <table className="w-full text-sm">
                <caption className="mt-2 pb-2 text-sm text-muted-foreground">
                  Mostrando {history.length} de {totalHistory} cierres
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
                  {history.map((item) => (
                    <tr key={item._id} className="border-b last:border-0">
                      <td className="p-2">{formatDateTime(item.openAt)}</td>
                      <td className="p-2">
                        {item.openedBy?.fullName ||
                          item.openedBy?.username ||
                          '—'}
                      </td>
                      <td className="p-2">
                        {displayDenominations(item.openingDenominations)}
                      </td>
                      <td className="p-2">{formatAmount(item.OpenAmount)}</td>
                      <td className="p-2">{formatAmount(item.YompRegisterOpened)}</td>
                      <td className="p-2">{formatDateTime(item.closeAt)}</td>
                      <td className="p-2">
                        {item.closedBy?.fullName ||
                          item.closedBy?.username ||
                          '—'}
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
                          aria-label={`Eliminar registro del ${formatDateTime(item.closeAt)}`}
                          title="Eliminar registro"
                          disabled={deleteRegister.isPending}
                          onClick={() => handleDelete(item._id)}
                        >
                          <Trash2 aria-hidden="true" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <InfiniteScrollFooter
              hasNextPage={hasNextPage}
              isFetchingNextPage={isFetchingNextPage}
              fetchNextPage={fetchNextPage}
            />
          </>
        )}
      </Card>
    </PageShell>
  )
}

export default CashHistory
