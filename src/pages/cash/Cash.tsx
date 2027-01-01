import { useMemo, useState } from 'react'
import { Download, Share2 } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { Button } from '@/components/atoms/button'
import { Card } from '@/components/atoms/card'
import CountRow from '@/components/organisms/CountRow'
import PageShell from '@/components/templates/PageShell'
import { useAuthStore } from '@/store/auth'
import { DENOMINATIONS, formatAmount, quantityOf } from '@/utils/cash'

const money = (value: unknown) => formatAmount(Number(value) || 0)

const dateLabel = () => new Date().toLocaleString('es-MX', {
  dateStyle: 'medium',
  timeStyle: 'short'
})

const loadLogoDataUrl = async () => {
  const response = await fetch('/logo.svg')
  if (!response.ok) throw new Error('No se pudo cargar el logo')
  const svg = await response.text()
  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  await new Promise((resolve, reject) => {
    image.onload = resolve
    image.onerror = reject
  })
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  canvas.getContext('2d')?.drawImage(image, 0, 0, 256, 256)
  return canvas.toDataURL('image/png')
}

const Cash = () => {
  const [quantities, setQuantities] = useState<Record<number, number | string>>({})
  const profile = useAuthStore((state) => state.profile)
  const actor = profile || 'Usuario no identificado'
  const total = useMemo(() => DENOMINATIONS.reduce((sum, denomination) => sum + denomination * quantityOf(quantities, denomination), 0), [quantities])
  const step = (denomination: number, difference: number) => setQuantities((current) => ({ ...current, [denomination]: Math.max(0, quantityOf(current, denomination) + difference) || '' }))
  const change = (denomination: number, value: number | string) => setQuantities((current) => ({ ...current, [denomination]: value }))
  const countedRows = DENOMINATIONS
    .map((denomination) => ({ denomination, quantity: quantityOf(quantities, denomination) }))
    .filter(({ quantity }) => quantity > 0)
  const createPdf = async () => {
    try {
      const { jsPDF } = await import('jspdf')
      const pdf = new jsPDF()
      const red: [number, number, number] = [228, 49, 58]
      const dark: [number, number, number] = [28, 28, 28]
      const gray: [number, number, number] = [105, 105, 105]
      const pageWidth = pdf.internal.pageSize.getWidth()

      pdf.setFillColor(...red)
      pdf.rect(0, 0, pageWidth, 10, 'F')
      try {
        pdf.addImage(await loadLogoDataUrl(), 'PNG', 20, 18, 18, 18)
      } catch {
        pdf.setFillColor(...red)
        pdf.roundedRect(20, 18, 18, 18, 3, 3, 'F')
        pdf.setTextColor(255, 255, 255)
        pdf.setFontSize(9)
        pdf.setFont('helvetica', 'bold')
        pdf.text('JM', 29, 29, { align: 'center' })
      }
      pdf.setTextColor(...dark)
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(18)
      pdf.text('Resumen de caja', 45, 25)
      pdf.setFont('helvetica', 'normal')
      pdf.setTextColor(...gray)
      pdf.setFontSize(9)
      pdf.text('JM Control · Corte de efectivo', 45, 31)
      pdf.text(`Fecha: ${dateLabel()}`, 20, 47)
      pdf.text(`Usuario: ${actor}`, 20, 53)

      let y = 69
      pdf.setFillColor(248, 248, 248)
      pdf.roundedRect(18, 61, pageWidth - 36, 10, 2, 2, 'F')
      pdf.setTextColor(...gray)
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(8)
      pdf.text('DENOMINACIÓN', 24, y)
      pdf.text('CANTIDAD', 113, y, { align: 'center' })
      pdf.text('SUBTOTAL', pageWidth - 24, y, { align: 'right' })
      y += 10
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(10)
      pdf.setTextColor(...dark)
      for (const { denomination, quantity } of countedRows) {
        pdf.text(money(denomination), 24, y)
        pdf.text(String(quantity), 113, y, { align: 'center' })
        pdf.text(money(denomination * quantity), pageWidth - 24, y, { align: 'right' })
        y += 8
      }
      if (!countedRows.length) {
        pdf.setTextColor(...gray)
        pdf.text('Sin efectivo capturado', 24, y)
        y += 8
      }
      pdf.setDrawColor(...red)
      pdf.setLineWidth(0.6)
      pdf.line(18, y + 2, pageWidth - 18, y + 2)
      pdf.setTextColor(...dark)
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(14)
      pdf.text('TOTAL CONTADO', 24, y + 14)
      pdf.setTextColor(...red)
      pdf.text(money(total), pageWidth - 24, y + 14, { align: 'right' })
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(8)
      pdf.setTextColor(...gray)
      pdf.text('Documento generado desde JM Control', 20, 268)
      return pdf
    } catch {
      throw new Error('No se pudo generar el PDF')
    }
  }
  const exportPdf = async () => {
    try {
      const pdf = await createPdf()
      pdf.save(`caja_${new Date().toISOString().slice(0, 10)}.pdf`)
      toast.success('PDF descargado')
    } catch {
      toast.error('No se pudo generar el PDF')
    }
  }
  const share = async () => {
    try {
      const pdf = await createPdf()
      const file = new File(
        [pdf.output('blob')],
        `caja_${new Date().toISOString().slice(0, 10)}.pdf`,
        { type: 'application/pdf' }
      )

      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: 'Resumen de caja · JM Control',
          text: 'Corte de efectivo generado desde JM Control.',
          files: [file]
        })
        toast.success('PDF compartido')
      } else {
        pdf.save(file.name)
        toast.success('Tu dispositivo no comparte archivos; se descargó el PDF')
      }
    } catch (error) {
      if (!(error instanceof Error) || error.name !== 'AbortError') toast.error('No se pudo compartir el PDF')
    }
  }

  return <PageShell><section className="mx-auto grid w-full max-w-5xl gap-4" aria-labelledby="cash-title"><header className="page-section-header"><div><h1 id="cash-title" className="page-section-title">Caja</h1><p className="text-sm text-muted-foreground">Cuenta las denominaciones y calcula el efectivo en esta pantalla.</p></div><div className="flex flex-wrap gap-2"><Button type="button" variant="outline" onClick={share}><Share2 aria-hidden="true" /> Compartir</Button><Button type="button" variant="outline" onClick={exportPdf}><Download aria-hidden="true" /> Exportar a PDF</Button></div></header><Card className="@container w-full gap-4 p-4 sm:p-6"><div className="grid @max-[22rem]:grid-cols-[minmax(0,1fr)_8rem] grid-cols-[minmax(0,1fr)_8rem_minmax(4.5rem,auto)] gap-2 border-y border-border py-2 text-[10px] font-semibold uppercase text-muted-foreground @min-[30rem]:grid-cols-[minmax(0,1fr)_9rem_minmax(5rem,auto)]"><span className="hyphens-auto [overflow-wrap:anywhere]">Denominación</span><span className="text-center">Cantidad</span><span className="text-right @max-[22rem]:hidden">Subtotal</span></div>{DENOMINATIONS.map((denomination) => <CountRow key={denomination} denomination={denomination} quantity={quantities[denomination] || ''} onChange={(value) => change(denomination, value)} onStep={(difference) => step(denomination, difference)} />)}<div className="flex items-center justify-between border-t border-border pt-3 text-lg font-semibold"><span>Total contado</span><span>{money(total)}</span></div></Card></section></PageShell>
}

export default Cash
