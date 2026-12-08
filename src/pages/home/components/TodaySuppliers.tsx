import { useQuery } from '@tanstack/react-query'
import { ClipboardList, Truck } from 'lucide-react'
import { Card } from '@/components/atoms/card'
import { Button } from '@/components/atoms/button'
import { getTodaySuppliers } from '@/services/suppliers.services'

export default function TodaySuppliers() {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['Suppliers', 'today'],
    queryFn: getTodaySuppliers,
    staleTime: 60_000,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false
  })
  return (
    <div className="grid w-full min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
      {([
        { key: 'orders', title: 'Levantar pedido hoy', Icon: ClipboardList, empty: 'No hay proveedores para levantar pedido hoy.' },
        { key: 'deliveries', title: 'Entregan hoy', Icon: Truck, empty: 'No hay entregas de proveedores para hoy.' }
      ] as const).map(({ key, title, Icon, empty }) => (
        <Card as="section" key={key} aria-labelledby={`suppliers-${key}`} className="min-w-0 gap-4 p-4 sm:p-6">
          <header className="flex items-start gap-3">
            <Icon className="mt-1 size-5 shrink-0 text-primary" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <h2 id={`suppliers-${key}`} className="text-lg font-semibold">{title}</h2>
              {data && !isError && <p className="text-sm text-muted-foreground capitalize">{data.day} · {data[key].length} proveedores</p>}
            </div>
          </header>
          {isPending ? <p role="status" className="text-sm text-muted-foreground">Cargando proveedores…</p> : isError ? (
            <div role="alert" className="space-y-2"><p className="text-sm">No se pudieron cargar los proveedores.</p><Button variant="outline" onClick={() => void refetch()}>Reintentar</Button></div>
          ) : data?.[key].length ? (
            <ul className="max-h-80 divide-y overflow-y-auto">
              {data[key].map((supplier) => <li key={supplier._id} className="space-y-1 py-3 first:pt-0 last:pb-0 [overflow-wrap:anywhere]">
                <p className="text-sm font-normal">{supplier.suppliersName}</p>
              </li>)}
            </ul>
          ) : <p className="text-sm text-muted-foreground">{empty}</p>}
        </Card>
      ))}
    </div>
  )
}
