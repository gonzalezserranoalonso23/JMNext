import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { notifyError } from '@/libs/handleErrors'
import { getCashVault, updateCashVault } from '@/services/cashVault.services'

const queryKey = ['CashVault']

export const useCashVault = () =>
  useQuery({ queryKey, queryFn: getCashVault, staleTime: 30_000 })

export const useUpdateCashVault = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateCashVault,
    onSuccess: (saved) => {
      queryClient.setQueryData(queryKey, saved)
      toast.success('Caja fuerte actualizada')
      queryClient.invalidateQueries({ queryKey })
    },
    onError: (error) => notifyError(error, 'No se pudo actualizar la caja fuerte')
  })
}
