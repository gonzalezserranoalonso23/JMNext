import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import {
  useDeleteRecordMovement,
  useMovementReport,
  useUpdateRecordMovement
} from '@/features/recordMovements.features'
import { Button } from '@/components/atoms/button'
import { Card } from '@/components/atoms/card'
import { Input } from '@/components/atoms/input'
import { Label } from '@/components/atoms/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/atoms/select'
import InfiniteScrollFooter from '@/components/molecules/InfiniteScrollFooter'
import PageShell from '@/components/templates/PageShell'
import { formatAmount } from '@/utils/cash'
import type { RecordMovement } from '@/services/recordMovements.services'

const isMovementType = (value: string): value is RecordMovement['type'] =>
  value === 'entrada' || value === 'salida'

const RecordMovements = () => {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [filterType, setFilterType] = useState<RecordMovement['type'] | ''>('')
  const [editingId, setEditingId] = useState('')
  const [editing, setEditing] = useState<{
    date: string
    type: 'entrada' | 'salida'
    amount: string
    description: string
  }>({ date: '', type: 'entrada', amount: '', description: '' })
  const query = useMovementReport({ from, to, type: filterType })
  const update = useUpdateRecordMovement()
  const remove = useDeleteRecordMovement()
  const rows = query.data?.pages.flatMap((page) => page.data) ?? []
  const totals = query.data?.pages[0]?.totals
  const netSales = totals ? totals.entries - totals.exits : 0
  const placeholder = query.isError ? 'No disponible' : '…'
  const startEdit = (row: RecordMovement) => {
    setEditingId(row._id)
    setEditing({
      date: row.date || '',
      type: row.type,
      amount: String(row.amount),
      description: row.description
    })
  }
  const saveEdit = () =>
    update.mutate(
      { id: editingId, ...editing, amount: Number(editing.amount) },
      { onSuccess: () => setEditingId('') }
    )
  const changeFrom = (nextFrom: string) => {
    if (!to || !nextFrom || nextFrom <= to) setFrom(nextFrom)
  }
  const changeTo = (nextTo: string) => {
    if (!from || !nextTo || nextTo >= from) setTo(nextTo)
  }
  return (
    <PageShell>
      <section className="mx-auto grid w-full max-w-5xl gap-4 px-1 sm:px-0">
        <header className="space-y-1">
          <h1 className="page-section-title">Movimientos</h1>
          <p className="text-sm text-muted-foreground">
            Historial administrativo de entradas y salidas.
          </p>
        </header>
        <Card as="section" className="gap-4 p-4 sm:p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="grid min-w-0 gap-2">
              <Label htmlFor="movement-from">Desde</Label>
              <Input
                id="movement-from"
                type="date"
                value={from}
                max={to || undefined}
                onChange={(event) => changeFrom(event.target.value)}
              />
            </div>
            <div className="grid min-w-0 gap-2">
              <Label htmlFor="movement-to">Hasta</Label>
              <Input
                id="movement-to"
                type="date"
                value={to}
                min={from || undefined}
                onChange={(event) => changeTo(event.target.value)}
              />
            </div>
            <div className="grid min-w-0 gap-2">
              <Label htmlFor="movement-filter-type">Tipo</Label>
              <Select
                value={filterType || 'todos'}
                onValueChange={(value) =>
                  setFilterType(isMovementType(value) ? value : '')
                }
              >
                <SelectTrigger id="movement-filter-type">
                  <SelectValue placeholder="Todos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  <SelectItem value="entrada">Entradas</SelectItem>
                  <SelectItem value="salida">Salidas</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className={`grid grid-cols-1 gap-3 ${filterType ? '' : 'sm:grid-cols-2 lg:grid-cols-4'}`}>
            {filterType !== 'salida' && (
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">Entradas</p>
                <p className="text-lg font-semibold text-emerald-700 dark:text-emerald-400">
                  {totals ? formatAmount(totals.entries) : placeholder}
                </p>
              </div>
            )}
            {filterType !== 'entrada' && (
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">Salidas</p>
                <p className="text-lg font-semibold text-destructive">
                  {totals ? formatAmount(totals.exits) : placeholder}
                </p>
              </div>
            )}
            {!filterType && (
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">Total vendido (neto)</p>
                <p className="text-lg font-semibold">
                  {totals ? formatAmount(netSales) : placeholder}
                </p>
              </div>
            )}
            {!filterType && (
              <div className="rounded-lg border border-cyan-200 bg-cyan-50 p-3 text-cyan-800 dark:border-cyan-800 dark:bg-cyan-950/40 dark:text-cyan-300">
                <p className="text-xs">Utilidad estimada (20 %)</p>
                <p className="text-lg font-semibold">
                  {totals ? formatAmount(netSales * 0.2) : placeholder}
                </p>
              </div>
            )}
          </div>
          {query.isLoading ? (
            <p className="text-sm text-muted-foreground">
              Cargando movimientos…
            </p>
          ) : query.isError && !query.data ? (
            <div role="alert">
              No se pudieron cargar los movimientos.
              <Button variant="ghost" onClick={() => query.refetch()}>Reintentar</Button>
            </div>
          ) : rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No hay movimientos registrados.
            </p>
          ) : (
            <div className="grid gap-2">
              {rows.map((row) =>
                editingId === row._id ? (
                  <div
                    key={row._id}
                    className="grid gap-3 rounded-lg border p-3 sm:grid-cols-2"
                  >
                    <Input
                      type="date"
                      value={editing.date}
                      onChange={(event) =>
                        setEditing({ ...editing, date: event.target.value })
                      }
                    />
                    <Select
                      value={editing.type}
                      onValueChange={(value) => {
                        if (isMovementType(value))
                          setEditing({ ...editing, type: value })
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="entrada">Entrada</SelectItem>
                        <SelectItem value="salida">Salida</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={editing.amount}
                      onChange={(event) =>
                        setEditing({ ...editing, amount: event.target.value })
                      }
                    />
                    <Input
                      value={editing.description}
                      onChange={(event) =>
                        setEditing({
                          ...editing,
                          description: event.target.value
                        })
                      }
                    />
                    <div className="flex flex-wrap gap-2 sm:col-span-2">
                      <Button
                        type="button"
                        onClick={saveEdit}
                        disabled={update.isPending}
                      >
                        {update.isPending ? 'Guardando…' : 'Guardar'}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setEditingId('')}
                        disabled={update.isPending}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div
                    key={row._id}
                    className="flex flex-col gap-3 rounded-lg border p-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                  >
                    <span className="min-w-0 break-words">
                      {row.date || 'Fecha de hoy'} · <strong>{row.type}</strong>{' '}
                      · {row.description} ·{' '}
                      {row.createdBy?.fullName ||
                        row.createdBy?.username ||
                        'Usuario'}
                    </span>
                    <div className="flex flex-wrap items-center gap-3">
                      <strong
                        className={
                          row.type === 'entrada'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-destructive'
                        }
                      >
                        {row.type === 'entrada' ? '+' : '-'}
                        {formatAmount(row.amount)}
                      </strong>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => startEdit(row)}
                      >
                        <Pencil aria-hidden="true" /> Editar
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (window.confirm('¿Eliminar este movimiento?'))
                            remove.mutate(row._id)
                        }}
                        disabled={remove.isPending}
                      >
                        <Trash2 aria-hidden="true" /> Borrar
                      </Button>
                    </div>
                  </div>
                )
              )}
            </div>
          )}
          {query.isError && query.data ? (
            <div role="alert">
              {query.isFetchNextPageError
                ? 'No se pudieron cargar más movimientos.'
                : 'No se pudo actualizar el reporte. Se muestran los datos anteriores.'}
              <Button variant="ghost" onClick={() => {
                if (query.isFetchNextPageError) void query.fetchNextPage()
                else void query.refetch()
              }}>Reintentar</Button>
            </div>
          ) : (
            <InfiniteScrollFooter
              hasNextPage={query.hasNextPage && !query.isFetching}
              isFetchingNextPage={query.isFetchingNextPage}
              fetchNextPage={() => query.fetchNextPage({ cancelRefetch: false })}
            />
          )}
        </Card>
      </section>
    </PageShell>
  )
}

export default RecordMovements
