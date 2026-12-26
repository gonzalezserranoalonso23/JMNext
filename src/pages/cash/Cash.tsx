import { useMemo, useState } from 'react'
import { Download, Share2 } from 'lucide-react'
import { Button } from '@/components/atoms/button'
import { Card } from '@/components/atoms/card'
import CountRow from '@/components/organisms/CountRow'
import PageShell from '@/components/templates/PageShell'
import { useAuthStore } from '@/store/auth'
import { DENOMINATIONS, formatAmount, quantityOf } from '@/utils/cash'

const money = (value) => formatAmount(Number(value) || 0)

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

  return <PageShell><section className="mx-auto grid w-full max-w-5xl gap-4" aria-labelledby="cash-title"><header className="page-section-header"><div><h1 id="cash-title" className="page-section-title">Caja</h1><p className="text-sm text-muted-foreground">Cuenta las denominaciones y calcula el efectivo en esta pantalla.</p></div><div className="flex flex-wrap gap-2"><Button type="button" variant="outline" onClick={share}><Share2 aria-hidden="true" /> Compartir</Button><Button type="button" variant="outline" onClick={exportPdf}><Download aria-hidden="true" /> Exportar a PDF</Button></div></header><Card className="w-full gap-4 p-4 sm:p-6"><div className="grid grid-cols-[minmax(0,1fr)_8rem_minmax(4.5rem,auto)] gap-2 border-y border-border py-2 text-[10px] font-semibold uppercase text-muted-foreground sm:grid-cols-[minmax(0,1fr)_9rem_minmax(5rem,auto)]"><span>Denominación</span><span className="text-center">Cantidad</span><span className="text-right">Subtotal</span></div>{DENOMINATIONS.map((denomination) => <CountRow key={denomination} denomination={denomination} quantity={quantities[denomination] || ''} onChange={(value) => change(denomination, value)} onStep={(difference) => step(denomination, difference)} />)}<div className="flex items-center justify-between border-t border-border pt-3 text-lg font-semibold"><span>Total contado</span><span>{money(total)}</span></div></Card></section></PageShell>
}

export default Cash
