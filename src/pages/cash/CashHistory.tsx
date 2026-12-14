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
  useDeleteCashHistoryRecord
} from '@/features/cash.features'
import { getAllCashHistory } from '@/services/cash.services'
import CashHistoryCard from './components/CashHistoryCard'
import CashHistoryTable from './components/CashHistoryTable'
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
                <CashHistoryCard
                  key={item._id}
                  item={item}
                  onDelete={handleDelete}
                  isDeleting={deleteRegister.isPending}
                />
              ))}
            </div>
            <div className="hidden md:block">
              <CashHistoryTable
                history={history}
                total={totalHistory}
                onDelete={handleDelete}
                isDeleting={deleteRegister.isPending}
              />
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
