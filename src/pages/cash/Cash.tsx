import { useMemo, useState } from 'react'
import { Banknote, Coins, Download, Minus, Plus, Share2 } from 'lucide-react'
import { Button } from '@/components/atoms/button'
import { Card } from '@/components/atoms/card'
import { Input } from '@/components/atoms/input'
import PageShell from '@/components/templates/PageShell'
import { useAuthStore } from '@/store/auth'
import { DENOMINATIONS, formatAmount, formatDenomination, quantityOf } from '@/utils/cash'

const money = (value) => formatAmount(Number(value) || 0)

const CountRow = ({ denomination, quantity, onChange, onStep }) => (
  <div className="grid grid-cols-[minmax(0,1fr)_8rem_minmax(4.5rem,auto)] items-center gap-2 border-b border-border py-2 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_9rem_minmax(5rem,auto)]">
    <div className="flex min-w-0 items-center gap-2"><span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">{denomination >= 20 ? <Banknote className="size-4" aria-hidden="true" /> : <Coins className="size-4" aria-hidden="true" />}</span><strong className="truncate text-sm">{formatDenomination(denomination)}</strong></div>
    <div className="flex h-11 items-center justify-between rounded-md border border-input bg-input/30"><button type="button" className="flex size-11 items-center justify-center text-muted-foreground disabled:opacity-40" aria-label={`Quitar uno de ${formatDenomination(denomination)}`} disabled={!quantity} onClick={() => onStep(-1)}><Minus className="size-4" aria-hidden="true" /></button><Input type="number" min="0" step="1" className="h-10 min-w-0 border-0 bg-transparent px-0 text-center shadow-none focus-visible:ring-0" aria-label={`Cantidad de ${formatDenomination(denomination)}`} value={quantity} onChange={(event) => onChange(event.target.value)} /><button type="button" className="flex size-11 items-center justify-center text-muted-foreground" aria-label={`Agregar uno de ${formatDenomination(denomination)}`} onClick={() => onStep(1)}><Plus className="size-4" aria-hidden="true" /></button></div>
    <span className="text-right text-xs tabular-nums text-muted-foreground sm:text-sm">{money(denomination * quantityOf({ [denomination]: quantity }, denomination))}</span>
  </div>
)

const Cash = () => {
  const [quantities, setQuantities] = useState({})
  const profile = useAuthStore((state) => state.profile)
  const actor = profile || 'Usuario no identificado'
  const total = useMemo(() => DENOMINATIONS.reduce((sum, denomination) => sum + denomination * quantityOf(quantities, denomination), 0), [quantities])
  const step = (denomination, difference) => setQuantities((current) => ({ ...current, [denomination]: Math.max(0, quantityOf(current, denomination) + difference) || '' }))
  const change = (denomination, value) => setQuantities((current) => ({ ...current, [denomination]: value }))
  const summary = [`Caja`, `Usuario: ${actor}`, `Efectivo contado: ${money(total)}`].join('\n')
  const share = async () => { if (navigator.share) await navigator.share({ title: 'Resumen de caja', text: summary }); else await navigator.clipboard?.writeText(summary) }
  const exportPdf = async () => { const { jsPDF } = await import('jspdf'); const pdf = new jsPDF(); pdf.setFontSize(18); pdf.text('Resumen de caja', 20, 20); pdf.setFontSize(11); pdf.text(`Usuario: ${actor}`, 20, 30); pdf.text(`Fecha: ${new Date().toLocaleString('es-MX')}`, 20, 37); pdf.text(`Efectivo contado: ${money(total)}`, 20, 50); pdf.save(`caja_${new Date().toISOString().slice(0, 10)}.pdf`) }

  return <PageShell><section className="mx-auto grid w-full max-w-5xl gap-4" aria-labelledby="cash-title"><header className="flex flex-wrap items-start justify-between gap-3"><div><h1 id="cash-title" className="page-section-title">Caja</h1><p className="text-sm text-muted-foreground">Cuenta las denominaciones y calcula el efectivo en esta pantalla.</p><p className="mt-1 text-sm text-muted-foreground">Elaboró: <strong>{actor}</strong></p></div><div className="flex flex-wrap gap-2"><Button type="button" variant="outline" onClick={share}><Share2 aria-hidden="true" /> Compartir</Button><Button type="button" variant="outline" onClick={exportPdf}><Download aria-hidden="true" /> Exportar a PDF</Button></div></header><Card className="gap-4 p-4 sm:p-6"><div className="grid grid-cols-[minmax(0,1fr)_8rem_minmax(4.5rem,auto)] gap-2 border-y border-border py-2 text-[10px] font-semibold uppercase text-muted-foreground sm:grid-cols-[minmax(0,1fr)_9rem_minmax(5rem,auto)]"><span>Denominación</span><span className="text-center">Cantidad</span><span className="text-right">Subtotal</span></div>{DENOMINATIONS.map((denomination) => <CountRow key={denomination} denomination={denomination} quantity={quantities[denomination] || ''} onChange={(value) => change(denomination, value)} onStep={(difference) => step(denomination, difference)} />)}<div className="flex items-center justify-between border-t border-border pt-3 text-lg font-semibold"><span>Total contado</span><span>{money(total)}</span></div></Card></section></PageShell>
}

export default Cash
