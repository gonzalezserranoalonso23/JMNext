import DailyInformation from '../models/dailyInformation.model'
import type { ApiResponse, NativeRequest } from '../types'
import { logError } from '../utils/logError'

const DASHBOARD_HISTORY_DAYS = 120

const addDays = (value: string, amount: number): string => {
  const date = new Date(`${value}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + amount)
  return date.toISOString().slice(0, 10)
}

const getDailyInformationDashboard = async (_req: NativeRequest, res: ApiResponse) => {
  try {
    const allRecords = await DailyInformation.find({})
      .select('date cashSales cardSales totalSales totalTransactions')
      .sort({ date: 1, _id: 1 })
      .lean()
    const latest = allRecords.at(-1)

    if (!latest) {
      return res.status(200).json({
        latest: null,
        recent: [],
        monthly: [],
        weekday: [],
        historical: { cashSales: 0, cardSales: 0, totalTransactions: 0, registeredDays: 0 },
        trend: null
      })
    }

    const from = addDays(latest.date, -DASHBOARD_HISTORY_DAYS)
    const recent = allRecords.filter((record) => record.date >= from)
    const monthTotals = new Map<string, number>()
    const weekdayTotals = new Map<number, { totalSales: number; totalTransactions: number; registeredDays: number }>()
    const totals = { cashSales: 0, cardSales: 0, totalTransactions: 0 }

    allRecords.forEach((record) => {
      const totalSales = Number(record.totalSales) || 0
      const month = String(record.date || '').slice(0, 7)
      if (/^\d{4}-\d{2}$/.test(month)) {
        monthTotals.set(month, (monthTotals.get(month) || 0) + totalSales)
      }
      const dayMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(record.date || ''))
      if (dayMatch) {
        const weekday = new Date(Date.UTC(Number(dayMatch[1]), Number(dayMatch[2]) - 1, Number(dayMatch[3]))).getUTCDay()
        const current = weekdayTotals.get(weekday) || { totalSales: 0, totalTransactions: 0, registeredDays: 0 }
        current.totalSales += totalSales
        current.totalTransactions += Number(record.totalTransactions) || 0
        current.registeredDays += 1
        weekdayTotals.set(weekday, current)
      }
      totals.cashSales += Number(record.cashSales) || 0
      totals.cardSales += Number(record.cardSales) || 0
      totals.totalTransactions += Number(record.totalTransactions) || 0
    })

    const registeredDays = allRecords.length
    const historical = {
      cashSales: registeredDays ? totals.cashSales / registeredDays : 0,
      cardSales: registeredDays ? totals.cardSales / registeredDays : 0,
      totalTransactions: registeredDays ? totals.totalTransactions / registeredDays : 0,
      registeredDays
    }
    const monthly = [...monthTotals.entries()].map(([month, totalSales]) => ({ month, totalSales }))
    const weekday = [...weekdayTotals.entries()].map(([weekday, value]) => ({
      weekday,
      salesAverage: value.registeredDays ? value.totalSales / value.registeredDays : 0,
      transactionsAverage: value.registeredDays ? value.totalTransactions / value.registeredDays : 0,
      registeredDays: value.registeredDays
    })).sort((first, second) => first.weekday - second.weekday)

    return res.status(200).json({
      latest,
      recent,
      monthly,
      weekday,
      historical
    })
  } catch (error) {
    logError('daily-information.dashboard', error)
    return res.status(500).json({ message: 'Hubo un error al cargar el dashboard de ventas' })
  }
}

export default getDailyInformationDashboard
