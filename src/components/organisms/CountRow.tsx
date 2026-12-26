import { Banknote, Coins, Minus, Plus } from 'lucide-react'
import { Input } from '@/components/atoms/input'
import { formatAmount, formatDenomination, quantityOf } from '@/utils/cash'

const money = (value) => formatAmount(Number(value) || 0)

type CountRowProps = {
  denomination: number
  quantity: number | string
  onChange: (value: string) => void
  onStep: (difference: number) => void
}

const CountRow = ({ denomination, quantity, onChange, onStep }: CountRowProps) => (
  <div className="grid grid-cols-[minmax(0,1fr)_8rem_minmax(4.5rem,auto)] items-center gap-2 border-b border-border py-2 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_9rem_minmax(5rem,auto)]">
    <div className="flex min-w-0 items-center gap-2"><span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">{denomination >= 20 ? <Banknote className="size-4" aria-hidden="true" /> : <Coins className="size-4" aria-hidden="true" />}</span><strong className="truncate text-sm">{formatDenomination(denomination)}</strong></div>
    <div className="flex h-11 items-center justify-between rounded-md border border-input bg-input/30"><button type="button" className="flex size-11 items-center justify-center text-muted-foreground disabled:opacity-40" aria-label={`Quitar uno de ${formatDenomination(denomination)}`} disabled={!quantity} onClick={() => onStep(-1)}><Minus className="size-4" aria-hidden="true" /></button><Input type="number" min="0" step="1" className="h-10 min-w-0 border-0 bg-transparent px-0 text-center shadow-none focus-visible:ring-0" aria-label={`Cantidad de ${formatDenomination(denomination)}`} value={quantity} onChange={(event) => onChange(event.target.value)} /><button type="button" className="flex size-11 items-center justify-center text-muted-foreground" aria-label={`Agregar uno de ${formatDenomination(denomination)}`} onClick={() => onStep(1)}><Plus className="size-4" aria-hidden="true" /></button></div>
    <span className="text-right text-xs tabular-nums text-muted-foreground sm:text-sm">{money(denomination * quantityOf({ [denomination]: quantity }, denomination))}</span>
  </div>
)

export default CountRow
