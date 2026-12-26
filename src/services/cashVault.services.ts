import axios from '@/libs/axios'

export type CashVault = {
  _id: string
  date: string
  denominations: Record<string, number>
  total: number
  updatedBy?: { username?: string; fullName?: string } | null
  updatedAt: string
}

export const getCashVault = async () =>
  (await axios.get('/api/cash-vault')).data as CashVault | null

export const updateCashVault = async (
  denominations: Record<string, number | string>
) =>
  (await axios.put('/api/cash-vault', { denominations })).data as CashVault
