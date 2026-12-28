import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { notifyError } from '@/libs/handleErrors'
import {
  createRecordMovement,
  deleteRecordMovement,
  getRecordMovements,
  updateRecordMovement,
  type RecordMovementInput
} from '@/services/recordMovements.services'

const queryKey = ['RecordMovements']

export const useRecordMovements = ({ from = '', to = '', type = '', summary = false, enabled = true } = {}) =>
  useQuery({
    queryKey: [...queryKey, from, to, type, summary],
    queryFn: () => getRecordMovements({ from, to, type, summary }),
    enabled,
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
