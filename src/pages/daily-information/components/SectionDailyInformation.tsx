import { useState } from 'react'
import {
  useCreateDailyInformation,
  useDeleteDailyInformation,
  useGetDailyInformationPages,
  useUpdateDailyInformation
} from '@/features/dailyInformation.features'
import ListSkeleton from '@/components/molecules/ListSkeleton'
import { Button } from '@/components/atoms/button'
import { Alert } from '@/components/atoms/alert'
import { Card } from '@/components/atoms/card'
import { Input } from '@/components/atoms/input'
import { Label } from '@/components/atoms/label'
import { hasFullAccess } from '@/auth/access'
import { useIsAdmin } from '@/features/users.features'
import ModalDailyInformation from './ModalDailyInformation'
import TableDailyInformation from './TableDailyInformation'
import { notifyError } from '@/libs/handleErrors'
import { todayLocal } from '@/utils/dateDisplay'
import { getAllDailyInformations, type DailyInformationInput } from '@/services/dailyInformation.services'
import type { DailyInformationRecord } from '@/types/dailyInformation'

const SectionDailyInformation = () => {
  const fullAccess = hasFullAccess(useIsAdmin())
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const invalidRange = Boolean(from && to && from > to)
  const hasFilters = Boolean(from || to)
  const {
    data: recordPages,
    isLoading,
    isPlaceholderData,
    isError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useGetDailyInformationPages('', !invalidRange, from, to)
  const records = recordPages?.pages.flatMap((page) => page.data) || []
  const total = recordPages?.pages[0]?.total || 0
  const createAction = useCreateDailyInformation()
  const updateAction = useUpdateDailyInformation()
  const deleteAction = useDeleteDailyInformation()
  const [modalShow, setModalShow] = useState(false)
  const [record, setRecord] = useState<DailyInformationRecord | null>(null)
  const [isExporting, setIsExporting] = useState(false)

  const handleExport = async () => {
    setIsExporting(true)
    try {
      const { exportDailyInformationToExcel } = await import(
        '@/utils/exportExcel'
      )
      const rows = await getAllDailyInformations({ from, to })
      await exportDailyInformationToExcel(
        rows,
        `ventas_${todayLocal()}.xlsx`
      )
    } catch (error) {
      notifyError(error, 'No se pudo exportar el reporte de ventas a Excel')
    } finally {
      setIsExporting(false)
    }
  }

  const handleClose = () => {
    setModalShow(false)
    setRecord(null)
  }

  const handleCreate = () => {
    setRecord(null)
    setModalShow(true)
  }

  const handleUpdate = (selectedRecord: DailyInformationRecord) => {
    setRecord(selectedRecord)
    setModalShow(true)
  }

  const handleSave = (
    selectedRecord: DailyInformationRecord | null,
    input: DailyInformationInput,
    onSuccess: () => void
  ) => {
    if (selectedRecord) {
      updateAction.mutate(
        { id: selectedRecord._id, body: input },
        { onSuccess }
      )
    } else {
      createAction.mutate(input, { onSuccess })
    }
  }

  const handleDelete = (id: string) => {
    if (window.confirm('¿Deseas eliminar este registro?')) {
      deleteAction.mutate(id)
    }
  }

  return (
    <section aria-labelledby="daily-information-title">
      <Card as="section" className="gap-4 p-4 sm:p-6">
        <header className="page-section-header">
          <h1 id="daily-information-title" className="page-section-title">
            Información diaria
          </h1>
          {fullAccess && (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-11"
                onClick={handleExport}
                disabled={invalidRange || isPlaceholderData || isLoading || isError || isExporting || total === 0}
              >
                {isExporting ? 'Exportando...' : 'Exportar a Excel'}
              </Button>
              <Button type="button" size="sm" className="h-11" onClick={handleCreate}>
                + Nuevo registro
              </Button>
            </div>
          )}
        </header>

        <ModalDailyInformation
          record={record}
          modalShow={modalShow}
          handleClose={handleClose}
          onSave={handleSave}
          isSaving={createAction.isPending || updateAction.isPending}
        />

        <div className="flex flex-wrap items-end gap-4">
          <div className="w-full sm:w-48">
            <Label className="mb-1" htmlFor="daily-information-from">
              Desde
            </Label>
            <Input
              id="daily-information-from"
              type="date"
              placeholder="dd/mm/aaaa"
              className="h-11 py-0"
              value={from}
              aria-invalid={invalidRange}
              onChange={(event) => setFrom(event.target.value)}
            />
          </div>
          <div className="w-full sm:w-48">
            <Label className="mb-1" htmlFor="daily-information-to">
              Hasta
            </Label>
            <Input
              id="daily-information-to"
              type="date"
              placeholder="dd/mm/aaaa"
              className="h-11 py-0"
              value={to}
              aria-invalid={invalidRange}
              onChange={(event) => setTo(event.target.value)}
            />
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setFrom('')
              setTo('')
            }}
            disabled={!hasFilters}
          >
            Borrar filtros
          </Button>
        </div>

        {invalidRange ? (
          <Alert variant="destructive">
            La fecha Desde no puede ser mayor que la fecha Hasta.
          </Alert>
        ) : isLoading ? (
          <ListSkeleton />
        ) : isError ? (
          <Alert variant="destructive">
            Error al cargar la información diaria
          </Alert>
        ) : records.length ? (
          <TableDailyInformation
            records={records}
            total={total}
            hasNextPage={hasNextPage}
            fetchNextPage={fetchNextPage}
            isFetchingNextPage={isFetchingNextPage}
            handleUpdate={handleUpdate}
            handleDelete={handleDelete}
            canManage={fullAccess}
          />
        ) : (
          <Alert className="text-amber-700 dark:text-amber-300">
            No hay registros que coincidan
          </Alert>
        )}
      </Card>
    </section>
  )
}

export default SectionDailyInformation
