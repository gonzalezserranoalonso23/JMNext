import { useState } from 'react'
import { Download } from 'lucide-react'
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
  useDeleteLatestCashRegister
} from '@/features/cash.features'
import { getAllCashHistory } from '@/services/cash.services'
import { formatAmount } from '@/utils/cash'
import { todayLocal } from '@/utils/dateDisplay'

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
  const history = historyPages?.pages.flatMap((page) => page.data) || []
  const totalHistory = historyPages?.pages[0]?.total || 0
  const deleteLatest = useDeleteLatestCashRegister()

  const removeLatest = (item) => {
    const confirmed = window.confirm(
      `¿Eliminar permanentemente el último cierre de caja del ${item.date}? Esta acción no se puede deshacer.`
    )
    if (confirmed) deleteLatest.mutate(item._id)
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
          <div><h1 className="page-section-title">Historial de caja</h1><p className="text-sm text-muted-foreground">Consulta los cierres, movimientos y diferencias de caja.</p></div>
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
            <div className="overflow-x-auto rounded-md border">
              <table className="w-full text-sm">
                <caption className="mt-2 pb-2 text-sm text-muted-foreground">
                  Mostrando {history.length} de {totalHistory} cierres
                </caption>
                <thead>
                  <tr className="border-b text-left">
                    <th className="p-2">Fecha</th>
                    <th className="p-2">Abrió</th>
                    <th className="p-2">Fondo</th>
                    <th className="p-2">Ventas efectivo</th>
                    <th className="p-2">Entradas</th>
                    <th className="p-2">Salidas</th>
                    <th className="p-2">Contado</th>
                    <th className="p-2">Diferencia</th>
                    {!from && !to && <th className="p-2">Acción</th>}
                  </tr>
                </thead>
                <tbody>
                  {history.map((item, index) => (
                    <tr key={item._id} className="border-b last:border-0">
                      <td className="p-2">{item.date}</td>
                      <td className="p-2">
                        {item.openedBy?.fullName ||
                          item.openedBy?.username ||
                          '—'}
                      </td>
                      <td className="p-2">{formatAmount(item.openingTotal)}</td>
                      <td className="p-2">{formatAmount(item.cashSales)}</td>
                      <td className="p-2">{formatAmount(item.cashIn)}</td>
                      <td className="p-2">{formatAmount(item.cashOut)}</td>
                      <td className="p-2">{formatAmount(item.closingTotal)}</td>
                      <td
                        className={`p-2 font-semibold ${
                          item.difference < 0
                            ? 'text-destructive'
                            : item.difference > 0
                              ? 'text-amber-600'
                              : 'text-emerald-600'
                        }`}
                      >
                        {formatAmount(item.difference)}
                      </td>
                      {!from && !to && index === 0 && (
                        <td className="p-2">
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            disabled={deleteLatest.isPending}
                            onClick={() => removeLatest(item)}
                          >
                            Eliminar último cierre
                          </Button>
                        </td>
                      )}
                      {!from && !to && index !== 0 && <td className="p-2">—</td>}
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
