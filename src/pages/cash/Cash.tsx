import { useState } from 'react'
import { Banknote, Coins, Minus, Plus } from 'lucide-react'
import { Alert } from '@/components/atoms/alert'
import { Button } from '@/components/atoms/button'
import { Card } from '@/components/atoms/card'
import { Input } from '@/components/atoms/input'
import { Label } from '@/components/atoms/label'
import PageShell from '@/components/templates/PageShell'
import {
  useCloseCashRegister,
  useAddCashMovement,
  useCurrentCashRegister,
  useOpenCashRegister
} from '@/features/cash.features'
import {
  cashDifference,
  countedBreakdown,
  countedTotal,
  DENOMINATIONS,
  expectedCash,
  formatAmount,
  formatDenomination,
  quantityOf
} from '@/utils/cash'

const CashRow = ({ denomination, quantity, onChange, onStep }) => (
  <div className="grid grid-cols-[minmax(0,1fr)_8rem_minmax(4.5rem,auto)] items-center gap-2 border-b border-border py-2 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_9rem_minmax(5rem,auto)]">
    <div className="flex min-w-0 items-center gap-2">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
        {denomination >= 20 ? <Banknote className="size-4" aria-hidden="true" /> : <Coins className="size-4" aria-hidden="true" />}
      </span>
      <strong className="truncate text-sm">{formatDenomination(denomination)}</strong>
    </div>
    <div className="flex h-11 items-center justify-between rounded-md border border-input bg-input/30">
      <button type="button" className="flex size-11 shrink-0 items-center justify-center text-muted-foreground disabled:opacity-40" aria-label={`Quitar uno de ${formatDenomination(denomination)}`} disabled={!quantity} onClick={() => onStep(-1)}>
        <Minus className="size-4" aria-hidden="true" />
      </button>
      <Input type="number" inputMode="numeric" min="0" step="1" placeholder="0" className="h-10 min-w-0 border-0 bg-transparent px-0 text-center text-sm shadow-none focus-visible:ring-0" aria-label={`Cantidad de ${formatDenomination(denomination)}`} value={quantity} onChange={(event) => onChange(event.target.value)} />
      <button type="button" className="flex size-11 shrink-0 items-center justify-center text-muted-foreground hover:text-primary" aria-label={`Agregar uno de ${formatDenomination(denomination)}`} onClick={() => onStep(1)}>
        <Plus className="size-4" aria-hidden="true" />
      </button>
    </div>
    <span className="text-right text-xs tabular-nums text-muted-foreground sm:text-sm">
      {formatAmount(denomination * quantityOf({ [denomination]: quantity }, denomination))}
    </span>
  </div>
)

const CountTable = ({ quantities, onChange, onStep }) => {
  const total = countedTotal(DENOMINATIONS, quantities)
  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)_8rem_minmax(4.5rem,auto)] gap-2 border-y border-border py-2 text-[10px] font-semibold uppercase text-muted-foreground sm:grid-cols-[minmax(0,1fr)_9rem_minmax(5rem,auto)]">
        <span>Denominación</span>
        <span className="text-center">Cantidad</span>
        <span className="text-right">Subtotal</span>
      </div>
      <div>
        {DENOMINATIONS.map((denomination) => (
          <CashRow
            key={denomination}
            denomination={denomination}
            quantity={quantities[denomination] || ''}
            onChange={(value) => onChange(denomination, value)}
            onStep={(difference) => onStep(denomination, difference)}
          />
        ))}
      </div>
      <div className="flex items-center justify-between border-t border-border pt-3 text-lg font-bold">
        <span>Total contado</span>
        <span>{formatAmount(total)}</span>
      </div>
    </>
  )
}

const useQuantities = () => {
  const [quantities, setQuantities] = useState({})
  const changeQuantity = (denomination, value) =>
    setQuantities((current) => ({ ...current, [denomination]: value }))
  const stepQuantity = (denomination, difference) =>
    setQuantities((current) => {
      const next = Math.max(0, quantityOf(current, denomination) + difference)
      return { ...current, [denomination]: next ? String(next) : '' }
    })
  return {
    quantities,
    changeQuantity,
    stepQuantity,
    reset: () => setQuantities({})
  }
}

const MovementPanel = ({ register, onAdded = () => {} }) => {
  const addMovement = useAddCashMovement()
  const [type, setType] = useState('out')
  const [concept, setConcept] = useState('')
  const [amount, setAmount] = useState('')
  const [notes, setNotes] = useState('')
  const movements = register?.movements || []
  const submit = (event) => {
    event.preventDefault()
    addMovement.mutate({ type, concept, amount: Number(amount), notes }, {
      onSuccess: () => {
        setConcept('')
        setAmount('')
        setNotes('')
        onAdded?.()
      }
    })
  }
  return (
    <Card as="section" className="gap-4 p-4 sm:p-6">
      <div><h2 className="text-lg font-semibold">Movimientos de caja</h2><p className="text-sm text-muted-foreground">Registra cada entrada o salida para que el cierre se calcule automáticamente.</p></div>
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[9rem_minmax(0,1fr)_9rem_minmax(0,1fr)_auto] sm:items-end">
        <div><Label htmlFor="movement-type">Tipo</Label><select id="movement-type" value={type} onChange={(event) => setType(event.target.value)} className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"><option value="out">Salida</option><option value="in">Entrada</option></select></div>
        <div><Label htmlFor="movement-concept">Concepto</Label><Input id="movement-concept" value={concept} onChange={(event) => setConcept(event.target.value)} placeholder="Ej. pago a proveedor" required /></div>
        <div><Label htmlFor="movement-amount">Importe</Label><Input id="movement-amount" type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} required /></div>
        <div><Label htmlFor="movement-notes">Nota</Label><Input id="movement-notes" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Opcional" /></div>
        <Button type="submit" disabled={addMovement.isPending}>{addMovement.isPending ? 'Guardando...' : 'Registrar'}</Button>
      </form>
      <div className="grid gap-2 text-sm sm:grid-cols-2"><div className="rounded-md border p-3">Entradas: <strong>{formatAmount(register?.cashIn)}</strong></div><div className="rounded-md border p-3">Salidas: <strong>{formatAmount(register?.cashOut)}</strong></div></div>
      {movements.length > 0 && <div className="overflow-x-auto rounded-md border"><table className="w-full text-sm"><thead><tr className="border-b text-left"><th className="p-2">Tipo</th><th className="p-2">Concepto</th><th className="p-2 text-right">Importe</th><th className="p-2">Nota</th></tr></thead><tbody>{movements.map((movement) => <tr key={movement._id} className="border-b last:border-0"><td className="p-2">{movement.type === 'in' ? 'Entrada' : 'Salida'}</td><td className="p-2">{movement.concept}</td><td className="p-2 text-right">{formatAmount(movement.amount)}</td><td className="p-2 text-muted-foreground">{movement.notes || '—'}</td></tr>)}</tbody></table></div>}
    </Card>
  )
}

const Cash = () => {
  const current = useCurrentCashRegister()
  const openCash = useOpenCashRegister()
  const closeCash = useCloseCashRegister()
  const opening = useQuantities()
  const closing = useQuantities()
  const [cashSales, setCashSales] = useState('')
  const register = current.data?.register
  const closingTotal = countedTotal(DENOMINATIONS, closing.quantities)
  const expectedTotal = register
    ? expectedCash({
        openingTotal: register.openingTotal,
        cashSales: Number(cashSales || 0),
        cashIn: register.cashIn,
        cashOut: register.cashOut
      })
    : 0
  const difference = cashDifference(closingTotal, expectedTotal)
  const closingBreakdown = countedBreakdown(DENOMINATIONS, closing.quantities)

  const handleOpen = (event) => {
    event.preventDefault()
    openCash.mutate(opening.quantities)
  }

  const handleClose = (event) => {
    event.preventDefault()
    closeCash.mutate({
      id: register._id,
      closingDenominations: closing.quantities,
      cashSales: Number(cashSales || 0)
    })
  }


  if (current.isLoading) {
    return (
      <PageShell>
        <Card className="mx-auto w-full max-w-5xl p-6">Cargando caja...</Card>
      </PageShell>
    )
  }
  if (current.isError) {
    return (
      <PageShell>
        <Alert variant="destructive">No se pudo cargar la caja</Alert>
      </PageShell>
    )
  }

  return (
    <PageShell>
      <section aria-labelledby="cash-title" className="mx-auto grid w-full max-w-5xl gap-4">
        <header>
          <h1 id="cash-title" className="page-section-title">Caja</h1>
          <p className="text-sm text-muted-foreground">
            Registra el fondo al abrir y concilia el efectivo al cerrar.
          </p>
        </header>
        {!register ? (
          <Card as="section" className="gap-4 p-4 sm:p-6">
            <div>
              <h2 className="text-lg font-semibold">Abrir caja</h2>
              <p className="text-sm text-muted-foreground">
                Cuenta el fondo inicial antes de comenzar la jornada.
              </p>
            </div>
            <form onSubmit={handleOpen} className="grid gap-4">
              <CountTable quantities={opening.quantities} onChange={opening.changeQuantity} onStep={opening.stepQuantity} />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={opening.reset}>Limpiar</Button>
                <Button type="submit" disabled={openCash.isPending}>{openCash.isPending ? 'Abriendo...' : 'Abrir caja'}</Button>
              </div>
            </form>
          </Card>
        ) : (
          <>
            <Card as="section" className="gap-3 p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold">Caja abierta</h2>
                  <p className="text-sm text-muted-foreground">Fondo inicial: <strong>{formatAmount(register.openingTotal)}</strong></p>
                </div>
                <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-sm text-emerald-600">En operación</span>
              </div>
            </Card>
            <MovementPanel register={register} />
            <Card as="section" className="gap-4 p-4 sm:p-6">
              <div>
                <h2 className="text-lg font-semibold">Cerrar caja</h2>
                <p className="text-sm text-muted-foreground">Captura las ventas y movimientos del día, luego cuenta el efectivo final.</p>
              </div>
              <form onSubmit={handleClose} className="grid gap-4">
                <div className="max-w-sm"><Label htmlFor="cash-sales">Ventas en efectivo</Label><Input id="cash-sales" type="number" min="0" step="0.01" value={cashSales} onChange={(event) => setCashSales(event.target.value)} required /></div>
                <CountTable quantities={closing.quantities} onChange={closing.changeQuantity} onStep={closing.stepQuantity} />
                <div className="grid gap-2 rounded-lg border bg-muted/30 p-4 text-sm sm:grid-cols-3">
                  <div><p className="text-muted-foreground">Esperado</p><strong>{formatAmount(expectedTotal)}</strong></div>
                  <div><p className="text-muted-foreground">Contado</p><strong>{formatAmount(closingTotal)}</strong></div>
                  <div><p className="text-muted-foreground">Diferencia</p><strong className={difference < 0 ? 'text-destructive' : difference > 0 ? 'text-amber-600' : 'text-emerald-600'}>{formatAmount(difference)}</strong></div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={closing.reset}>Limpiar conteo</Button>
                  <Button type="submit" disabled={closeCash.isPending || !closingBreakdown.units}>{closeCash.isPending ? 'Cerrando...' : 'Confirmar cierre'}</Button>
                </div>
              </form>
            </Card>
          </>
        )}
      </section>
    </PageShell>
  )
}

export default Cash
