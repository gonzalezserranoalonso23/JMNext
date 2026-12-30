import { useEffect, useMemo, useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { Button } from '@/components/atoms/button'
import { Card } from '@/components/atoms/card'
import CountRow from '@/components/organisms/CountRow'
import PageShell from '@/components/templates/PageShell'
import { useCashVault, useUpdateCashVault } from '@/features/cashVault.features'
import { countedTotal, DENOMINATIONS, formatAmount, quantityOf } from '@/utils/cash'
import { formatDateTime } from '@/utils/dateDisplay'

const money = (value: unknown) => formatAmount(Number(value) || 0)

const CashVault = () => {
  const { data, isLoading } = useCashVault()
  const update = useUpdateCashVault()
  const [quantities, setQuantities] = useState<Record<string, number | string>>({})

  useEffect(() => {
    if (data?.denominations) setQuantities(data.denominations)
  }, [data])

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

        <Card
          as="section"
          className="w-full gap-4 p-4 sm:p-6"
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
          <div className="grid grid-cols-[minmax(0,1fr)_8rem_minmax(4.5rem,auto)] gap-2 border-y border-border py-2 text-[10px] font-semibold uppercase text-muted-foreground sm:grid-cols-[minmax(0,1fr)_9rem_minmax(5rem,auto)]">
            <span>Denominación</span><span className="text-center">Cantidad</span><span className="text-right">Subtotal</span>
          </div>
          {DENOMINATIONS.map((denomination) => <CountRow key={denomination} denomination={denomination} quantity={quantities[denomination] ?? ''} onChange={(value) => change(denomination, value)} onStep={(difference) => step(denomination, difference)} />)}
        </Card>
        <div className="flex justify-end">
          <Button className="w-full sm:w-auto" type="button" onClick={() => update.mutate(quantities)} disabled={update.isPending || isLoading}>
            {update.isPending ? 'Guardando…' : 'Guardar caja fuerte'}
          </Button>
        </div>
      </section>
    </PageShell>
  )
}

export default CashVault
