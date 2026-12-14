import { useEffect, useState } from 'react'
import { Banknote, Coins, Minus, Plus } from 'lucide-react'
import { Alert } from '@/components/atoms/alert'
import { Button } from '@/components/atoms/button'
import { Card } from '@/components/atoms/card'
import { Input } from '@/components/atoms/input'
import { Label } from '@/components/atoms/label'
import PageShell from '@/components/templates/PageShell'
import {
  useCloseCashRegister,
  useCurrentCashRegister,
  useOpenCashRegister
} from '@/features/cash.features'
import {
  countedTotal,
  DENOMINATIONS,
  formatAmount,
  formatDenomination,
  quantityOf
} from '@/utils/cash'
import { formatDateTime } from '@/utils/dateDisplay'

const CashRow = ({ denomination, quantity, onChange, onStep }) => (
  <div className="grid grid-cols-[minmax(0,1fr)_8rem_minmax(4.5rem,auto)] items-center gap-2 border-b border-border py-2 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_9rem_minmax(5rem,auto)]">
    <div className="flex min-w-0 items-center gap-2">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
        {denomination >= 20 ? (
          <Banknote className="size-4" aria-hidden="true" />
        ) : (
          <Coins className="size-4" aria-hidden="true" />
        )}
      </span>
      <strong className="truncate text-sm">
        {formatDenomination(denomination)}
      </strong>
    </div>
    <div className="flex h-11 items-center justify-between rounded-md border border-input bg-input/30">
      <button
        type="button"
        className="flex size-11 shrink-0 items-center justify-center text-muted-foreground disabled:opacity-40"
        aria-label={`Quitar uno de ${formatDenomination(denomination)}`}
        disabled={!quantity}
        onClick={() => onStep(-1)}
      >
        <Minus className="size-4" aria-hidden="true" />
      </button>
      <Input
        type="number"
        inputMode="numeric"
        min="0"
        step="1"
        placeholder="0"
        className="h-10 min-w-0 border-0 bg-transparent px-0 text-center text-sm shadow-none focus-visible:ring-0"
        aria-label={`Cantidad de ${formatDenomination(denomination)}`}
        value={quantity}
        onChange={(event) => onChange(event.target.value)}
      />
      <button
        type="button"
        className="flex size-11 shrink-0 items-center justify-center text-muted-foreground hover:text-primary"
        aria-label={`Agregar uno de ${formatDenomination(denomination)}`}
        onClick={() => onStep(1)}
      >
        <Plus className="size-4" aria-hidden="true" />
      </button>
    </div>
    <span className="text-right text-xs tabular-nums text-muted-foreground sm:text-sm">
      {formatAmount(
        denomination * quantityOf({ [denomination]: quantity }, denomination)
      )}
    </span>
  </div>
)

const CountTable = ({ quantities, onChange, onStep, totalLabel }) => (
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
    <div className="flex items-center justify-between border-t border-border pt-3 text-sm font-semibold">
      <span>{totalLabel}</span>
      <span>{formatAmount(countedTotal(DENOMINATIONS, quantities))}</span>
    </div>
  </>
)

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

const denominationPayload = (quantities) =>
  Object.fromEntries(
    DENOMINATIONS.map((denomination) => [
      String(denomination),
      quantityOf(quantities, denomination)
    ]).filter(([, quantity]) => Number(quantity) > 0)
  )

const AmountInput = ({ id, label, value, onChange }) => (
  <div className="grid max-w-sm gap-2">
    <Label htmlFor={id}>{label}</Label>
    <Input
      id={id}
      type="number"
      inputMode="decimal"
      min="0"
      step="0.01"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      required
    />
  </div>
)

const Cash = () => {
  const current = useCurrentCashRegister()
  const openCash = useOpenCashRegister()
  const closeCash = useCloseCashRegister()
  const opening = useQuantities()
  const closing = useQuantities()
  const [hasMounted, setHasMounted] = useState(false)
  const [yompRegisterOpened, setYompRegisterOpened] = useState('')
  const [yompRegisterClosed, setYompRegisterClosed] = useState('')
  const register = current.data?.register

  useEffect(() => {
    setHasMounted(true)
  }, [])

  const handleOpen = (event) => {
    event.preventDefault()
    openCash.mutate({
      openingDenominations: denominationPayload(opening.quantities),
      YompRegisterOpened: Number(yompRegisterOpened)
    })
  }

  const handleClose = (event) => {
    event.preventDefault()
    closeCash.mutate({
      id: register._id,
      closingDenominations: denominationPayload(closing.quantities),
      YompRegisterClosed: Number(yompRegisterClosed)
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
      <section
        aria-labelledby="cash-title"
        className="mx-auto grid w-full max-w-5xl gap-4"
      >
        <header>
          <h1 id="cash-title" className="page-section-title">
            {hasMounted ? (register ? 'Cerrar caja' : 'Abrir caja') : 'Caja'}
          </h1>
          <p className="text-sm text-muted-foreground">
            Registra el conteo de denominaciones y el registro de Yomp al abrir
            y cerrar.
          </p>
        </header>
        {!register ? (
          <Card as="section" className="gap-4 p-4 sm:p-6">
            <div>
              <h2 className="text-lg font-semibold">Abrir caja</h2>
              <p className="text-sm text-muted-foreground">
                Cuenta las denominaciones para obtener el total contado y
                captura aparte el registro de Yomp.
              </p>
            </div>
            <form onSubmit={handleOpen} className="grid gap-4">
              <CountTable
                quantities={opening.quantities}
                onChange={opening.changeQuantity}
                onStep={opening.stepQuantity}
                totalLabel="Total contado"
              />
              <AmountInput
                id="opening-total"
                label="Registro Yomp"
                value={yompRegisterOpened}
                onChange={setYompRegisterOpened}
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    opening.reset()
                    setYompRegisterOpened('')
                  }}
                >
                  Limpiar
                </Button>
                <Button type="submit" disabled={openCash.isPending}>
                  {openCash.isPending ? 'Abriendo...' : 'Abrir caja'}
                </Button>
              </div>
            </form>
          </Card>
        ) : (
          <>
            <Card as="section" className="gap-3 p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold">Caja abierta</h2>
                  <p className="text-sm text-muted-foreground">
                    Apertura: {formatDateTime(register.openAt)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Abrió:{' '}
                    {register.openedBy?.fullName ||
                      register.openedBy?.username ||
                      'Usuario'}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Total contado: {formatAmount(register.OpenAmount)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Registro Yomp:{' '}
                    {formatAmount(register.YompRegisterOpened)}
                  </p>
                </div>
                <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-sm text-emerald-600">
                  En operación
                </span>
              </div>
            </Card>
            <Card as="section" className="gap-4 p-4 sm:p-6">
              <div>
                <h2 className="text-lg font-semibold">Cerrar caja</h2>
                <p className="text-sm text-muted-foreground">
                  Cuenta las denominaciones e ingresa por separado el importe
                  de Yomp al cierre.
                </p>
              </div>
              <form onSubmit={handleClose} className="grid gap-4">
                <CountTable
                  quantities={closing.quantities}
                  onChange={closing.changeQuantity}
                  onStep={closing.stepQuantity}
                  totalLabel="Total contado"
                />
                <AmountInput
                  id="closing-total"
                  label="Registro Yomp"
                  value={yompRegisterClosed}
                  onChange={setYompRegisterClosed}
                />
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      closing.reset()
                      setYompRegisterClosed('')
                    }}
                  >
                    Limpiar conteo
                  </Button>
                  <Button type="submit" disabled={closeCash.isPending}>
                    {closeCash.isPending ? 'Cerrando...' : 'Cerrar caja'}
                  </Button>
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
