export const WEEK_DAYS = [
  ['monday', 'Lunes', 'Lun'],
  ['tuesday', 'Martes', 'Mar'],
  ['wednesday', 'Miércoles', 'Mié'],
  ['thursday', 'Jueves', 'Jue'],
  ['friday', 'Viernes', 'Vie'],
  ['saturday', 'Sábado', 'Sáb'],
  ['sunday', 'Domingo', 'Dom']
] as const

export type ScheduleDay = typeof WEEK_DAYS[number][0]
export type Schedule = Record<ScheduleDay, { enabled: boolean; start: string; end: string }>

export const hasSchedule = (user: { haveSchedule?: boolean; schedule?: Partial<Schedule> } | null | undefined) =>
  Boolean(user?.haveSchedule) ||
  WEEK_DAYS.some(([day]) => user?.schedule?.[day]?.enabled)

export const scheduleFromUser = (user: { schedule?: Partial<Schedule> } | null | undefined): Schedule =>
  Object.fromEntries(
    WEEK_DAYS.map(([day]) => {
      const row = user?.schedule?.[day]
      return [
        day,
        {
          enabled: Boolean(row?.enabled),
          start: row?.start || '09:00',
          end: row?.end || '18:00'
        }
      ]
    })
  ) as Schedule

