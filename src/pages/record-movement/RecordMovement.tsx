import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { useCreateRecordMovement, useDeleteRecordMovement, useRecordMovements, useUpdateRecordMovement } from '@/features/recordMovements.features'
import { Button } from '@/components/atoms/button'
import { Card } from '@/components/atoms/card'
import { Input } from '@/components/atoms/input'
import { Label } from '@/components/atoms/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/atoms/select'
import PageShell from '@/components/templates/PageShell'
import { todayLocal } from '@/utils/dateDisplay'
import { formatAmount } from '@/utils/cash'
import { useAuthStore } from '@/store/auth'
import type { FormEvent } from 'react'

const RecordMovement = () => {
  const today = todayLocal()
  const [type, setType] = useState<'entrada' | 'salida'>('entrada')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [editingId, setEditingId] = useState('')
  const profile = useAuthStore((state) => state.profile)
  const query = useRecordMovements({ from: today, to: today })
  const create = useCreateRecordMovement()
  const update = useUpdateRecordMovement()
  const remove = useDeleteRecordMovement()
  const rows = query.data || []

  const reset = () => { setType('entrada'); setAmount(''); setDescription(''); setEditingId('') }
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const body = { type, amount: Number(amount), description: description.trim() || 'Movimiento de caja' }
    const options = { onSuccess: reset }
    if (editingId) update.mutate({ id: editingId, ...body }, options)
    else create.mutate(body, options)
  }
  const edit = (row: { _id: string; type: 'entrada' | 'salida'; amount: number; description: string }) => { setEditingId(row._id); setType(row.type); setAmount(String(row.amount)); setDescription(row.description) }
  const busy = create.isPending || update.isPending

  return <PageShell><section className="mx-auto grid w-full max-w-3xl gap-4 px-1 sm:px-0"><header className="space-y-1"><h1 className="page-section-title">Movimientos</h1><p className="text-sm text-muted-foreground">Registra entradas y salidas de caja.</p></header><Card as="section" className="gap-4 p-4 sm:p-6"><div><h2 className="text-lg font-semibold">{editingId ? 'Editar movimiento' : 'Registrar movimiento'}</h2><p className="text-sm text-muted-foreground">Fecha: hoy ({today}). La fecha la asigna el sistema.</p></div><form onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2"><div className="grid min-w-0 gap-2"><Label htmlFor="movement-type">Tipo</Label><Select value={type} onValueChange={(value) => setType(value as 'entrada' | 'salida')}><SelectTrigger id="movement-type"><SelectValue placeholder="Selecciona" /></SelectTrigger><SelectContent><SelectItem value="entrada">Entrada</SelectItem><SelectItem value="salida">Salida</SelectItem></SelectContent></Select></div><div className="grid min-w-0 gap-2"><Label htmlFor="movement-amount">Cantidad</Label><Input id="movement-amount" type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} required /></div><div className="grid min-w-0 gap-2 sm:col-span-2"><Label htmlFor="movement-description">Concepto</Label><Input id="movement-description" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Concepto" /></div><div className="flex flex-wrap gap-2 sm:col-span-2"><Button className="flex-1" type="submit" disabled={busy}>{busy ? 'Guardando…' : editingId ? 'Actualizar' : 'Registrar'}</Button>{editingId && <Button type="button" variant="outline" onClick={reset} disabled={busy}>Cancelar</Button>}</div></form></Card><Card as="section" className="gap-4 p-4 sm:p-6"><div><h2 className="text-lg font-semibold">Movimientos de hoy</h2><p className="text-sm text-muted-foreground">Puedes editar o borrar los movimientos que registraste.</p></div>{query.isError ? <div role="alert">No se pudieron cargar los movimientos. <Button type="button" variant="outline" onClick={() => query.refetch()}>Reintentar</Button></div> : query.isLoading ? <p className="text-sm text-muted-foreground">Cargando movimientos…</p> : rows.length === 0 ? <p className="text-sm text-muted-foreground">No hay movimientos registrados hoy.</p> : <div className="grid gap-2">{rows.map((row) => { const canManage = row.createdBy?.username === profile || row.createdBy?.fullName === profile; return <div key={row._id} className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0 text-sm"><p className="break-words"><strong>{row.type === 'entrada' ? 'Entrada' : 'Salida'}</strong> · {row.description}</p><p className="text-xs text-muted-foreground">{row.date || today} · {formatAmount(row.amount)} · {row.createdBy?.fullName || row.createdBy?.username || 'Usuario'}</p></div>{canManage && <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" size="sm" onClick={() => edit(row)}><Pencil aria-hidden="true" /> Editar</Button><Button type="button" variant="outline" size="sm" onClick={() => { if (window.confirm('¿Eliminar este movimiento?')) remove.mutate(row._id) }} disabled={remove.isPending}><Trash2 aria-hidden="true" /> Borrar</Button></div>}</div> })}</div>}</Card></section></PageShell>
}

export default RecordMovement
