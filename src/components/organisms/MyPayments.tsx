import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/atoms/button'
import { getMyPayments } from '@/services/payroll.services'
import { formatMoney } from '@/utils/commonFunctions'

const day = (date: string) => date.split('-').reverse().join('/')

const eventDate = (value?: string) => value
  ? new Date(value).toLocaleDateString('es-MX', { timeZone: 'America/Mexico_City' })
  : '—'

function PaymentList({ userId }: { userId: string }) {
  const [page, setPage] = useState(1)
  const { data, isError, refetch } = useQuery({
    queryKey: ['payroll', 'mine', userId, page],
    queryFn: ({ signal }) => getMyPayments(page, signal),
    gcTime: 0
  })
  if (isError) return (
    <div role="alert">
      No se pudieron cargar tus pagos.
      <Button variant="ghost" onClick={() => refetch()}>Reintentar</Button>
    </div>
  )
  if (!data) return <p role="status">Cargando pagos…</p>
  return (
    <>
      {!data.data.length && <p className="py-2">No hay pagos registrados.</p>}
      <ul className="divide-y">
        {data.data.map((payment) => (
          <li key={payment._id} className="flex justify-between gap-2 py-3">
            <div>
              <p>{payment.status === 'pagado'
                ? 'Pago: ' + eventDate(payment.paidAt)
                : 'Registro: ' + eventDate(payment.registeredAt ?? payment.paidAt)}</p>
              {payment.periodStart && payment.periodEnd && (
                <p className="text-xs text-muted-foreground">
                  Periodo: {day(payment.periodStart)} – {day(payment.periodEnd)}
                </p>
              )}
            </div>
            <div className="text-right">
              <p className="font-semibold tabular-nums">{formatMoney(payment.amount)}</p>
              <p className="text-xs">{payment.status === 'pagado' ? 'Pagado' : 'Pendiente'}</p>
            </div>
          </li>
        ))}
      </ul>
      {(page > 1 || data.hasNextPage) && (
        <div className="flex items-center justify-between">
          <Button variant="ghost" disabled={page === 1} onClick={() => setPage(page - 1)}>Anterior</Button>
          <span>Página {page}</span>
          <Button variant="ghost" disabled={!data.hasNextPage} onClick={() => setPage(page + 1)}>Siguiente</Button>
        </div>
      )}
    </>
  )
}

export default function MyPayments({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false)
  return (
    <details className="rounded-xl border p-4 text-sm" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="cursor-pointer font-semibold">Mis pagos</summary>
      {open && <PaymentList userId={userId} />}
    </details>
  )
}
