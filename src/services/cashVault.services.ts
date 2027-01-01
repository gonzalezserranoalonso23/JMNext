import axios from '@/libs/axios'

export interface CashVault {
  _id: string
  date: string
  denominations: Record<string, number>
  total: number
  updatedBy?: { username?: string; fullName?: string } | null
  updatedAt?: string | null
}

export const getCashVault = async () =>
  (await axios.get<CashVault | null>('/api/cash-vault')).data

export const updateCashVault = async (input: {
  denominations: Record<string, number | string>
  date: string
  expectedUpdatedAt: string | null
}) => (await axios.put<CashVault>('/api/cash-vault', input)).data
