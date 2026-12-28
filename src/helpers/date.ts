import { addCalendarDays, todayMexicoCity } from '@/utils/dateDisplay'

export const getDate = () => todayMexicoCity()

export const getBeforeDay = () => addCalendarDays(getDate(), -1)
