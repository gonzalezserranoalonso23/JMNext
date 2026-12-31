export interface DailyInformationRecord {
  _id: string
  date: string
  cashSales?: number
  cardSales?: number
  totalSales?: number
  totalTransactions?: number
}

export type DailySalesRecord = Pick<
  DailyInformationRecord,
  'date' | 'totalSales' | 'totalTransactions'
>

export interface DailyInformationPage {
  data: DailyInformationRecord[]
  page: number
  limit?: number
  total: number
  hasNextPage: boolean
}

export interface MonthlySalesTotal {
  month: string
  totalSales: number
}

export interface WeekdaySalesAverage {
  weekday: number
  salesAverage: number
  transactionsAverage: number
  registeredDays: number
}

export interface HistoricalSalesAverage {
  cashSales: number
  cardSales: number
  totalTransactions: number
  registeredDays: number
}

export interface DailyInformationDashboardData {
  latest: DailyInformationRecord | null
  recent: DailyInformationRecord[]
  monthly: MonthlySalesTotal[]
  weekday: WeekdaySalesAverage[]
  historical: HistoricalSalesAverage
  trend?: null
}
