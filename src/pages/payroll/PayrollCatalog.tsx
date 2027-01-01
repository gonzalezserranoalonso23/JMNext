import { useState, type FormEvent } from 'react'
import { Banknote, Trash2 } from 'lucide-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import PageShell from '@/components/templates/PageShell'
import { Button } from '@/components/atoms/button'
import { Input } from '@/components/atoms/input'
import { Label } from '@/components/atoms/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogBody, DialogFooter } from '@/components/atoms/dialog'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/atoms/select'
import { getAssignableUsers } from '@/services/users.services'
import { deletePayment, getHourTypes, getPayments, markPaymentPaid, saveHourType, savePayment, type HourType, type Payment, type PayrollUser } from '@/services/payroll.services'

const money = (amount: number) => new Intl.NumberFormat('es-MX', {
  style: 'currency', currency: 'MXN'
}).format(amount)

interface ApiFailure {
  response?: { data?: { message?: string } }
}

const message = (error: unknown, fallback = 'No se pudo guardar. Intenta nuevamente.') => {
  const failure = error as ApiFailure
  return failure.response?.data?.message || fallback
}

const paymentDate = (payment: Payment) =>
  payment.status === 'pagado' && payment.paidAt
    ? new Date(payment.paidAt).toLocaleString('es-MX', { timeZone: 'America/Mexico_City' })
    : '—'

const paymentItems = (payment: Payment) => payment.items?.length ? payment.items :
  [{ type_salary_hour: payment.type_salary_hour, hours: payment.hours || 0, amount: payment.amount }]
const displayDay = (day: string) => day.split('-').reverse().join('/')
const paymentUser = (payment: Payment) =>
  payment.user?.fullName || payment.user?.username || 'Usuario eliminado'
const paymentPeriod = (payment: Payment) =>
  payment.periodStart && payment.periodEnd
    ? `${displayDay(payment.periodStart)} – ${displayDay(payment.periodEnd)}`
    : 'Sin período registrado'

function CatalogModal({ paymentMode, item, types, users, close }: {
  paymentMode: boolean
  item: HourType | Payment | null
  types: HourType[]
  users: PayrollUser[]
  close: () => void
}) {
  const payment = paymentMode ? item as Payment | null : null
  const hourType = !paymentMode ? item as HourType | null : null
  const [type, setType] = useState(hourType?.type || '')
  const [rate, setRate] = useState(hourType ? String(hourType.amout) : '')
  const [user, setUser] = useState(payment?.user?._id || '')
  const [periodStart, setPeriodStart] = useState(payment?.periodStart || '')
  const [periodEnd, setPeriodEnd] = useState(payment?.periodEnd || '')
  const [items, setItems] = useState(() => payment ? paymentItems(payment).map((entry) => ({
    type_salary_hour: entry.type_salary_hour?._id || '', hours: String(entry.hours), amount: String(entry.amount)
  })) : [{ type_salary_hour: '', hours: '', amount: '' }])
  const total = items.reduce((sum, entry) => sum + Math.round((Number(entry.amount) + Number.EPSILON) * 100), 0) / 100
  const [error, setError] = useState('')
  const [dirty, setDirty] = useState(false)
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: async (): Promise<void> => {
      if (paymentMode) {
        await savePayment(
          {
            user,
            periodStart,
            periodEnd,
            items: items.map((entry) => ({
              type_salary_hour: entry.type_salary_hour,
              hours: Number(entry.hours),
              amount: Number(entry.amount)
            }))
          },
          item?._id
        )
        return
      }
      await saveHourType({ type: type.trim(), amout: Number(rate) }, item?._id)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['payroll'] })
      void queryClient.invalidateQueries({ queryKey: ['users', 'me'] })
      toast.success('Registro guardado')
      close()
    },
    onError: (err) => setError(message(err))
  })
  const updateItem = (index: number, field: 'type_salary_hour' | 'hours' | 'amount', value: string) => {
    setDirty(true)
    setItems((current) => current.map((entry, i) => {
      if (i !== index) return entry
      const next = { ...entry, [field]: value }
      if (field !== 'amount') {
        const selected = types.find((type) => type._id === next.type_salary_hour)
        next.amount = selected && next.hours !== '' ? (selected.amout * Number(next.hours)).toFixed(2) : ''
      }
      return next
    }))
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    setError('')
    if (mutation.isPending) return
    if (paymentMode && (!user || !periodStart || !periodEnd || periodEnd < periodStart || !items.length || items.some((entry) => !entry.type_salary_hour || !entry.hours || !Number.isFinite(Number(entry.hours)) || Number(entry.hours) <= 0 || entry.amount === '' || !Number.isFinite(Number(entry.amount)) || Number(entry.amount) < 0))) {
      setError('Completa un período válido y todos los conceptos con tipo de hora, cantidad y monto.')
      return
    }
    if (!paymentMode && (!type.trim() || rate === '' || Number(rate) < 0)) {
      setError('Completa el nombre y la tarifa por hora.')
      return
    }
    mutation.mutate()
  }
  const requestClose = () => {
    if (!mutation.isPending && (!dirty || window.confirm('Hay cambios sin guardar. ¿Deseas descartarlos?'))) close()
  }
  const title = `${item ? 'Editar' : 'Registrar'} ${paymentMode ? 'pago' : 'tipo de hora'}`
  return (
    <Dialog open onOpenChange={(open) => { if (!open) requestClose() }}>
      <DialogContent trackChanges={false}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{paymentMode ? 'Selecciona el período y agrega los tipos de hora trabajados por el usuario. El total es la suma de los conceptos.' : 'Define el nombre y la tarifa por hora.'}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} onChange={() => setDirty(true)} className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-4">
            {paymentMode ? <>
              <div><Label htmlFor="payment-user">Usuario</Label>
                <Select value={user} onValueChange={(value: string) => { setUser(value); setDirty(true) }} disabled={mutation.isPending}>
                  <SelectTrigger id="payment-user"><SelectValue placeholder="Selecciona un usuario" /></SelectTrigger>
                  <SelectContent>{users.map((entry) => <SelectItem key={entry._id} value={entry._id}>{entry.fullName || entry.username}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><Label htmlFor="period-start">Del día</Label><Input id="period-start" type="date" required value={periodStart} max={periodEnd || undefined} disabled={mutation.isPending} onChange={(event) => setPeriodStart(event.target.value)} /></div>
                <div><Label htmlFor="period-end">Al día</Label><Input id="period-end" type="date" required value={periodEnd} min={periodStart || undefined} disabled={mutation.isPending} onChange={(event) => setPeriodEnd(event.target.value)} /></div>
              </div>
              {items.map((entry, index) => <fieldset key={index} className="space-y-3 rounded-lg border p-4" disabled={mutation.isPending}>
                <legend className="px-1 font-medium">Concepto {index + 1}</legend>
                <div><Label htmlFor={`payment-type-${index}`}>Tipo de hora {index + 1}</Label>
                  <Select value={entry.type_salary_hour} onValueChange={(value: string) => updateItem(index, 'type_salary_hour', value)} disabled={mutation.isPending}>
                    <SelectTrigger id={`payment-type-${index}`}><SelectValue placeholder="Selecciona un tipo de hora" /></SelectTrigger>
                    <SelectContent>{types.map((type) => <SelectItem key={type._id} value={type._id}>{type.type} · {money(type.amout)} / hora</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div><Label htmlFor={`payment-hours-${index}`}>Cantidad de horas {index + 1}</Label><Input id={`payment-hours-${index}`} type="number" min="0.01" step="0.01" required value={entry.hours} onChange={(event) => updateItem(index, 'hours', event.target.value)} /></div>
                  <div><Label htmlFor={`payment-amount-${index}`}>Importe {index + 1} (MXN)</Label><Input id={`payment-amount-${index}`} type="number" min="0" step="0.01" required value={entry.amount} onChange={(event) => updateItem(index, 'amount', event.target.value)} /></div>
                </div>
                <Button type="button" variant="outline" disabled={items.length === 1 || mutation.isPending} onClick={() => { setItems((current) => current.filter((_, i) => i !== index)); setDirty(true) }}>Quitar concepto {index + 1}</Button>
              </fieldset>)}
              <Button type="button" variant="outline" disabled={mutation.isPending} onClick={() => { setItems((current) => [...current, { type_salary_hour: '', hours: '', amount: '' }]); setDirty(true) }}>Agregar horas</Button>
              <p className="text-sm text-muted-foreground">Cada importe se sugiere según tarifa × horas y se puede ajustar.</p>
              <p className="text-lg font-semibold" role="status">Total a pagar: {money(total)}</p>
              <p className="text-sm text-muted-foreground">La fecha y hora se asignan en el controlador con la zona horaria operativa de Ciudad de México.</p>
            </> : <>
              <div><Label htmlFor="hour-type-name">Tipo de hora</Label><Input id="hour-type-name" required value={type} disabled={mutation.isPending} onChange={(event) => setType(event.target.value)} /></div>
              <div><Label htmlFor="hour-type-rate">Tarifa por hora (MXN)</Label><Input id="hour-type-rate" type="number" min="0" step="0.01" required value={rate} disabled={mutation.isPending} onChange={(event) => setRate(event.target.value)} /></div>
            </>}
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={requestClose} disabled={mutation.isPending}>Cancelar</Button>
            <Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? 'Guardando…' : 'Guardar'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default function PayrollCatalog({ paymentMode = false }: { paymentMode?: boolean }) {
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState<{ item: HourType | Payment | null } | null>(null)
  const queryClient = useQueryClient()
  const typesQuery = useQuery({ queryKey: ['payroll', 'types'], queryFn: getHourTypes })
  const usersQuery = useQuery<PayrollUser[]>({ queryKey: ['payroll', 'users'], queryFn: getAssignableUsers, enabled: paymentMode })
  const paymentsQuery = useQuery({ queryKey: ['payroll', 'payments', page], queryFn: () => getPayments(page), enabled: paymentMode })
  const markPaidMutation = useMutation({
    mutationFn: markPaymentPaid,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['payroll'] })
      void queryClient.invalidateQueries({ queryKey: ['users', 'me'] })
      toast.success('Pago marcado como pagado')
    },
    onError: (err) => toast.error(message(err))
  })
  const deletePaymentMutation = useMutation({
    mutationFn: deletePayment,
    onSuccess: () => {
      if (paymentsQuery.data?.data.length === 1 && page > 1) {
        setPage((currentPage) => Math.max(1, currentPage - 1))
      }
      void queryClient.invalidateQueries({ queryKey: ['payroll'] })
      void queryClient.invalidateQueries({ queryKey: ['users', 'me'] })
      toast.success('Pago eliminado del historial')
    },
    onError: (err) =>
      toast.error(message(err, 'No se pudo eliminar el pago. Intenta nuevamente.'))
  })
  const query = paymentMode ? paymentsQuery : typesQuery
  const types = typesQuery.data || []
  const users = usersQuery.data || []
  const ready = !paymentMode || (typesQuery.isSuccess && usersQuery.isSuccess && types.length > 0 && users.length > 0)
  const title = paymentMode ? 'Historial de pagos' : 'Tipos de hora'
  const handleDeletePayment = (payment: Payment) => {
    if (deletePaymentMutation.isPending || markPaidMutation.isPending) return
    const user = paymentUser(payment)
    const period = paymentPeriod(payment)
    const confirmed = window.confirm(
      `¿Eliminar el historial de pago de ${user} del período ${period}? Esta acción es permanente y el pago dejará de aparecer en el historial y en las consultas del usuario.`
    )
    if (confirmed) deletePaymentMutation.mutate(payment._id)
  }
  const deletePaymentButton = (payment: Payment) => (
    <Button
      type="button"
      variant="outline"
      size="icon"
      className="min-h-11 min-w-11 border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive"
      aria-label={`Eliminar pago de ${paymentUser(payment)} (${paymentPeriod(payment)})`}
      title="Eliminar pago"
      disabled={deletePaymentMutation.isPending || markPaidMutation.isPending}
      onClick={() => handleDeletePayment(payment)}
    >
      <Trash2 aria-hidden="true" />
    </Button>
  )
  return (
    <PageShell>
      <section className="min-w-0 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h1 className="text-2xl font-semibold">{title}</h1><p className="mt-1 text-sm text-muted-foreground">{paymentMode ? 'Horas trabajadas y montos pagados por usuario.' : 'Catálogo de tarifas para cada tipo de hora.'}</p></div>
          <Button className="min-h-11 w-full sm:w-auto" disabled={!ready} onClick={() => setModal({ item: null })}>{paymentMode ? 'Registrar pago' : 'Agregar tipo de hora'}</Button>
        </div>
        {paymentMode && (typesQuery.isError || usersQuery.isError) && <div role="alert">No se pudieron cargar los usuarios o tipos de hora. <Button variant="outline" onClick={() => { void typesQuery.refetch(); void usersQuery.refetch() }}>Reintentar</Button></div>}
        {paymentMode && typesQuery.isSuccess && !types.length && <p role="status">No hay tipos de hora disponibles. La administración de tarifas está desactivada temporalmente.</p>}
        {paymentMode && usersQuery.isSuccess && !users.length && <p role="status">Agrega un usuario antes de registrar pagos.</p>}
        {query.isPending ? <p role="status">Cargando…</p> : query.isError ? <div role="alert">No se pudo cargar el catálogo. <Button variant="outline" onClick={() => void query.refetch()}>Reintentar</Button></div> : (
          <>
          {paymentMode && <div className="grid min-w-0 gap-4 md:hidden">
            {paymentsQuery.data?.data.map((entry) => <article key={entry._id} className="min-w-0 rounded-xl border bg-card p-4 text-card-foreground shadow-sm">
              <header className="space-y-1 border-b pb-3">
                <h2 className="break-words text-base font-semibold [overflow-wrap:anywhere]">{paymentUser(entry)}</h2>
                <p className="text-sm text-muted-foreground">Período</p>
                <p className="text-sm">{paymentPeriod(entry)}</p>
              </header>
              <h3 className="mb-2 mt-3 text-sm font-medium">Desglose de horas</h3>
              <ul className="space-y-3">
                {paymentItems(entry).map((line, index) => <li key={index} className="min-w-0 rounded-md bg-muted/50 p-3">
                  <p className="break-words text-sm font-medium [overflow-wrap:anywhere]">{line.type_salary_hour?.type || 'Tipo eliminado'}</p>
                  <div className="mt-1 flex flex-wrap justify-between gap-x-3 gap-y-1 text-sm">
                    <span className="text-muted-foreground">{line.hours} horas</span>
                    <span className="break-all font-medium tabular-nums">{money(line.amount)}</span>
                  </div>
                </li>)}
              </ul>
              <dl className="mt-4 space-y-3 border-t pt-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2"><dt className="text-sm font-medium">Importe</dt><dd className="break-all text-xl font-semibold tabular-nums">{money(entry.amount)}</dd></div>
                <div className="flex flex-wrap items-baseline justify-between gap-2"><dt className="text-sm text-muted-foreground">Estado</dt><dd className="text-sm font-medium capitalize">{entry.status}</dd></div>
                <div><dt className="text-sm text-muted-foreground">Fecha de pago</dt><dd className="mt-1 text-sm">{paymentDate(entry)}</dd></div>
              </dl>
              <div className="mt-4 flex gap-2">
                {entry.status === 'pendiente' && <Button className="min-h-11 flex-1" variant="outline" disabled={markPaidMutation.isPending || deletePaymentMutation.isPending} aria-label="Marcar como pagado" onClick={() => markPaidMutation.mutate(entry._id)}><Banknote aria-hidden="true" /> Pagar</Button>}
                <Button className="min-h-11 flex-1" variant="outline" disabled={!ready || deletePaymentMutation.isPending} onClick={() => setModal({ item: entry })}>Editar pago</Button>
                {deletePaymentButton(entry)}
              </div>
            </article>)}
            {!paymentsQuery.data?.data.length && <p className="rounded-xl border p-6 text-center text-sm text-muted-foreground">No hay pagos registrados.</p>}
          </div>}
          <div className={`${paymentMode ? 'hidden md:block ' : ''}overflow-x-auto rounded-lg border`}>
            <table className="w-full text-left text-sm">
              <caption className="sr-only">{title}</caption>
              <thead className="bg-muted"><tr>{(paymentMode ? ['Usuario', 'Período', 'Desglose de horas', 'Importe', 'Estado', 'Fecha de pago', 'Acciones'] : ['Tipo de hora', 'Tarifa por hora', 'Acciones']).map((label) => <th scope="col" key={label} className="whitespace-nowrap p-3">{label}</th>)}</tr></thead>
              <tbody>
                {paymentMode ? paymentsQuery.data?.data.map((entry) => <tr key={entry._id} className="border-t">
                  <td className="p-3">{paymentUser(entry)}</td>
                  <td className="whitespace-nowrap p-3">{paymentPeriod(entry)}</td>
                  <td className="p-3"><ul className="space-y-1">{paymentItems(entry).map((line, index) => <li key={index}>{line.type_salary_hour?.type || 'Tipo eliminado'}: {line.hours} h · {money(line.amount)}</li>)}</ul></td><td className="whitespace-nowrap p-3">{money(entry.amount)}</td>
                  <td className="whitespace-nowrap p-3 capitalize">{entry.status}</td><td className="whitespace-nowrap p-3">{paymentDate(entry)}</td>
                  <td className="p-3"><div className="flex gap-2">{entry.status === 'pendiente' && <Button variant="outline" size="icon" disabled={markPaidMutation.isPending || deletePaymentMutation.isPending} aria-label="Marcar como pagado" onClick={() => markPaidMutation.mutate(entry._id)}><Banknote aria-hidden="true" /></Button>}<Button variant="outline" disabled={!ready || deletePaymentMutation.isPending} onClick={() => setModal({ item: entry })}>Editar</Button>{deletePaymentButton(entry)}</div></td>
                </tr>) : types.map((entry) => <tr key={entry._id} className="border-t"><td className="p-3">{entry.type}</td><td className="p-3">{money(entry.amout)}</td><td className="p-3"><Button variant="outline" onClick={() => setModal({ item: entry })}>Editar</Button></td></tr>)}
                {(paymentMode ? !paymentsQuery.data?.data.length : !types.length) && <tr><td colSpan={paymentMode ? 7 : 3} className="p-6 text-center text-muted-foreground">{paymentMode ? 'No hay pagos registrados.' : 'No hay tipos de hora registrados.'}</td></tr>}
              </tbody>
            </table>
          </div>
          </>
        )}
        {paymentMode && paymentsQuery.isSuccess && <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm">{paymentsQuery.data.total} pagos · Página {page}</p><div className="flex w-full gap-2 sm:w-auto"><Button className="min-h-11 flex-1 sm:flex-none" variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Anterior</Button><Button className="min-h-11 flex-1 sm:flex-none" variant="outline" disabled={!paymentsQuery.data.hasNextPage} onClick={() => setPage(page + 1)}>Siguiente</Button></div></div>}
        {modal && <CatalogModal paymentMode={paymentMode} item={modal.item} types={types} users={users} close={() => setModal(null)} />}
      </section>
    </PageShell>
  )
}
