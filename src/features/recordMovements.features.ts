import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { notifyError } from '@/libs/handleErrors'
import {
  createRecordMovement,
  deleteRecordMovement,
  getMovementReport,
  getRecordMovementSummary,
  getRecordMovements,
  updateRecordMovement,
  type RecordMovementQuery,
  type RecordMovementInput
} from '@/services/recordMovements.services'

const queryKey = ['RecordMovements']

export const useMovementReport = (filters: RecordMovementQuery) =>
  useInfiniteQuery({
    queryKey: [...queryKey, 'report', filters.from, filters.to, filters.type],
    initialPageParam: '',
    queryFn: ({ pageParam, signal }) => getMovementReport(filters, pageParam, signal),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    staleTime: 2 * 60_000
  })

export const useRecordMovements = ({
  from = '',
  to = '',
  type = '',
  enabled = true
}: RecordMovementQuery & { enabled?: boolean } = {}) =>
  useQuery({
    queryKey: [...queryKey, from, to, type],
    queryFn: () => getRecordMovements({ from, to, type }),
    enabled,
    staleTime: 2 * 60_000
  })

export const useRecordMovementSummary = () =>
  useQuery({
    queryKey: [...queryKey, 'summary'],
    queryFn: getRecordMovementSummary,
    staleTime: 2 * 60_000
  })

export const useCreateRecordMovement = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: RecordMovementInput) => createRecordMovement(body),
    onSuccess: () => {
      toast.success('Movimiento registrado')
      queryClient.invalidateQueries({ queryKey })
    },
    onError: (error) => notifyError(error, 'No se pudo registrar el movimiento')
  })
}

export const useUpdateRecordMovement = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateRecordMovement,
    onSuccess: () => {
      toast.success('Movimiento actualizado')
      queryClient.invalidateQueries({ queryKey })
    },
    onError: (error) => notifyError(error, 'No se pudo actualizar el movimiento')
  })
}

export const useDeleteRecordMovement = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteRecordMovement,
    onSuccess: () => {
      toast.success('Movimiento eliminado')
      queryClient.invalidateQueries({ queryKey })
    },
    onError: (error) => notifyError(error, 'No se pudo eliminar el movimiento')
  })
}
