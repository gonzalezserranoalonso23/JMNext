import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query'
import { toast } from 'react-hot-toast'
import { notifyError } from '@/libs/handleErrors'
import {
  closeCashRegister,
  addCashMovement,
  deleteLatestCashRegister,
  getCashHistory,
  getCurrentCashRegister,
  openCashRegister
} from '@/services/cash.services'

const queryKey = ['CashRegister', 'current']

export const useCurrentCashRegister = () =>
  useQuery({
    queryKey,
    queryFn: getCurrentCashRegister,
    staleTime: 30_000,
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true
  })

export const useCashHistory = ({ from = '', to = '' } = {}) =>
  useInfiniteQuery({
    queryKey: ['CashRegister', 'history', from, to],
    queryFn: ({ pageParam, signal }) =>
      getCashHistory({ from, to, page: pageParam, limit: 20, signal }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.hasNextPage ? lastPage.page + 1 : undefined,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false
  })

export const useDeleteLatestCashRegister = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteLatestCashRegister,
    onSuccess: () => {
      toast.success('Último cierre de caja eliminado')
      queryClient.invalidateQueries({ queryKey: ['CashRegister', 'history'] })
    },
    onError: (error) =>
      notifyError(error, 'No se pudo eliminar el último cierre de caja')
  })
}

export const useOpenCashRegister = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: openCashRegister,
    onSuccess: (data) => {
      toast.success('Caja abierta')
      queryClient.setQueryData(queryKey, { register: data })
    },
    onError: (error) => notifyError(error, 'No se pudo abrir la caja')
  })
}

export const useCloseCashRegister = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: closeCashRegister,
    onSuccess: (data) => {
      toast.success('Caja cerrada')
      queryClient.setQueryData(queryKey, { register: null, lastClosed: data })
    },
    onError: (error) => notifyError(error, 'No se pudo cerrar la caja')
  })
}

export const useAddCashMovement = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: addCashMovement,
    onSuccess: (data) => {
      toast.success('Movimiento registrado')
      queryClient.setQueryData(queryKey, { register: data })
      queryClient.invalidateQueries({ queryKey: ['CashRegister', 'history'] })
    },
    onError: (error) => notifyError(error, 'No se pudo registrar el movimiento')
  })
}
