import { useMemo, useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { Button } from '@/components/atoms/button'
import { Card } from '@/components/atoms/card'
import CountRow from '@/components/organisms/CountRow'
import PageShell from '@/components/templates/PageShell'
import { useCashVault, useUpdateCashVault } from '@/features/cashVault.features'
import { countedTotal, DENOMINATIONS, formatAmount, quantityOf } from '@/utils/cash'
import { formatDateTime, todayMexicoCity } from '@/utils/dateDisplay'

const money = (value: unknown) => formatAmount(Number(value) || 0)

const CashVault = () => {
  const { data, isLoading, isError, refetch } = useCashVault()
  const update = useUpdateCashVault()
  const [draft, setDraft] = useState<{
    date: string
    expectedUpdatedAt: string | null
    denominations: Record<string, number | string>
  } | null>(null)
  const quantities = draft?.denominations ?? data?.denominations ?? {}
  const setQuantities = (change: (current: typeof quantities) => typeof quantities) =>
    setDraft((previous) => ({
      date: previous?.date ?? data?.date ?? todayMexicoCity(),
      expectedUpdatedAt: previous ? previous.expectedUpdatedAt : data?.updatedAt ?? null,
      denominations: change(previous?.denominations ?? data?.denominations ?? {})
    }))
  const stale = draft && (draft.expectedUpdatedAt !== (data?.updatedAt ?? null) ||
    draft.date !== todayMexicoCity())
  const total = useMemo(() => countedTotal(DENOMINATIONS, quantities), [quantities])
  const change = (denomination: number, value: number | string) =>
    setQuantities((current) => ({ ...current, [denomination]: value }))
  const step = (denomination: number, difference: number) =>
    setQuantities((current) => ({
      ...current,
      [denomination]: Math.max(0, quantityOf(current, denomination) + difference)
    }))

  return (
    <PageShell>
      <section className="mx-auto grid w-full max-w-5xl gap-4" aria-labelledby="cash-vault-title">
        <header className="page-section-header">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-5 text-primary" aria-hidden="true" />
              <h1 id="cash-vault-title" className="page-section-title">Caja Fuerte</h1>
            </div>
          </div>
        </header>

        {(isError || stale || update.isError) && (
          <div role="alert">
            {stale ? 'El conteo cambió. Revisa los datos antes de guardar.' :
              isError ? 'No se pudo consultar la caja fuerte.' : 'No se guardó el conteo.'}
            <Button variant="outline" onClick={async () => {
              const result = await refetch()
              if (result.isSuccess) {
                setDraft(null)
                update.reset()
              }
            }}>{draft ? 'Descartar cambios y recargar' : 'Reintentar'}</Button>
          </div>
        )}
        <Card
          as="section"
          className="@container w-full gap-4 p-4 sm:p-6"
          aria-labelledby="cash-vault-count-title"
        >
          <div className="border-b border-border pb-3">
            <div className="flex items-center justify-between gap-3 text-lg font-semibold">
              <h2 id="cash-vault-count-title">Total</h2>
              <output className="shrink-0 tabular-nums" aria-label="Total de caja">
                {money(total)}
              </output>
            </div>
            <p className="mt-1 text-sm font-normal text-muted-foreground">
              Conteo de caja por denominación
            </p>
          </div>
          <p className="-mt-2 text-sm text-muted-foreground">
            Última actualización: {formatDateTime(data?.updatedAt) || 'Sin registro'}
          </p>
          <div className="grid @max-[22rem]:grid-cols-[minmax(0,1fr)_8rem] grid-cols-[minmax(0,1fr)_8rem_minmax(4.5rem,auto)] gap-2 border-y border-border py-2 text-[10px] font-semibold uppercase text-muted-foreground @min-[30rem]:grid-cols-[minmax(0,1fr)_9rem_minmax(5rem,auto)]">
            <span className="hyphens-auto [overflow-wrap:anywhere]">Denominación</span><span className="text-center">Cantidad</span><span className="text-right @max-[22rem]:hidden">Subtotal</span>
          </div>
          <fieldset className="min-w-0" disabled={isLoading || isError || update.isPending}>
          {DENOMINATIONS.map((denomination) => <CountRow key={denomination} denomination={denomination} quantity={quantities[denomination] ?? ''} onChange={(value) => change(denomination, value)} onStep={(difference) => step(denomination, difference)} />)}
          </fieldset>
        </Card>
        <div className="flex justify-end">
          <Button className="w-full sm:w-auto" type="button" onClick={() => {
            if (draft) update.mutate(draft, { onSuccess: () => setDraft(null) })
          }} disabled={!draft || !!stale || isError || update.isPending || isLoading}>
            {update.isPending ? 'Guardando…' : 'Guardar caja fuerte'}
          </Button>
        </div>
      </section>
    </PageShell>
  )
}

export default CashVault
