// The day comes from the stored YYYY-MM-DD part, without converting time
// zones, so it does not depend on the server or the browser.
const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})/
const LOCAL_DAY = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/

const createDate = (year, month, day) => {
  const date = new Date(year, month - 1, day)
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null
  }
  return date
}

const getDateParts = (value) => {
  const text = String(value || '')
  const isoMatch = ISO_DAY.exec(text)
  if (isoMatch) {
    return {
      year: Number(isoMatch[1]),
      month: Number(isoMatch[2]),
      day: Number(isoMatch[3])
    }
  }

  const localMatch = LOCAL_DAY.exec(text)
  if (!localMatch) return null
  const year = Number(localMatch[3])
  return {
    year: year < 100 ? 2000 + year : year,
    month: Number(localMatch[2]),
    day: Number(localMatch[1])
  }
}

const toLocalDate = (value) => {
  if (!value) return null
  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? null
      : new Date(value.getFullYear(), value.getMonth(), value.getDate())
  }
  const parts = getDateParts(value)
  return parts ? createDate(parts.year, parts.month, parts.day) : null
}

export const isoDay = (value) => {
  const parts = getDateParts(value)
  if (!parts) return ''
  const date = toLocalDate(value)
  if (!date) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`
}

export const formatDate = (value, locale = 'es-MX', options = {}) => {
  const date = toLocalDate(value)
  return date ? date.toLocaleDateString(locale, options) : ''
}

const mexicoCityDateTimeFormatter = new Intl.DateTimeFormat('es-MX', {
  timeZone: 'America/Mexico_City',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23'
})

export const formatDateTime = (value) => {
  if (!value) return ''
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime())
    ? ''
    : mexicoCityDateTimeFormatter.format(date)
}

const pad = (n) => String(n).padStart(2, '0')

// Today in Mexico City. Does not use the device time zone.
export const todayMexicoCity = () => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Mexico_City',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date())
  const value = (type) => parts.find((part) => part.type === type)?.value
  return `${value('year')}-${value('month')}-${value('day')}`
}

export const addCalendarDays = (isoDay, offsetDays) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDay || ''))
  if (!match) return ''
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  )
  date.setUTCDate(date.getUTCDate() + offsetDays)
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
}

export const yesterdayMexicoCity = () => addCalendarDays(todayMexicoCity(), -1)

export const latestSalesDate = (records = []) => {
  const dates = records
    .map((record) => isoDay(record?.date))
    .filter(Boolean)
  const today = todayMexicoCity()
  const yesterday = yesterdayMexicoCity()
  if (dates.includes(today)) return today
  if (dates.includes(yesterday)) return yesterday
  return dates.sort().at(-1) || ''
}

export const mondayMexicoCity = () => {
  const today = todayMexicoCity()
  const [year, month, day] = today.split('-').map(Number)
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay()
  const daysSinceMonday = (weekday + 6) % 7
  return addCalendarDays(today, -daysSinceMonday)
}

export const sundayMexicoCity = () => addCalendarDays(mondayMexicoCity(), 6)

const formatUtcDay = (date) => {
  const pad = (value) => String(value).padStart(2, '0')
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
}

export const currentMonthMexicoCity = () => todayMexicoCity().slice(0, 7)

export const firstDayOfMonthMexicoCity = (month) => {
  const [year, monthNumber] = String(month || '').split('-').map(Number)
  if (!year || !monthNumber) return ''
  return formatUtcDay(new Date(Date.UTC(year, monthNumber - 1, 1)))
}

export const lastDayOfMonthMexicoCity = (month) => {
  const [year, monthNumber] = String(month || '').split('-').map(Number)
  if (!year || !monthNumber) return ''
  return formatUtcDay(new Date(Date.UTC(year, monthNumber, 0)))
}

export const firstDayOfPreviousMonthMexicoCity = () => {
  const [year, month] = todayMexicoCity().split('-').map(Number)
  return formatUtcDay(new Date(Date.UTC(year, month - 2, 1)))
}

export const lastDayOfPreviousMonthMexicoCity = () => {
  const [year, month] = todayMexicoCity().split('-').map(Number)
  return formatUtcDay(new Date(Date.UTC(year, month - 1, 0)))
}

// Today in the device time zone, not UTC.
export const todayLocal = (offsetDays = 0) => {
  const date = new Date()
  date.setDate(date.getDate() + offsetDays)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
