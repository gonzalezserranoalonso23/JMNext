/**
 * Notify 5 minutes before scheduled check-in and check-out. Mexico City time.
 * Only users with an enabled schedule and an active push subscription are notified.
 */
import Attendance from '../models/attendance.model'
import ShiftReminder from '../models/shiftReminder.model'
import User from '../models/users.model'
import PushSubscription from '../models/pushNotifications.model'
import { sendPushToUser } from './pushService'
import {
  closeExpiredAttendance,
  mexicoCityDate,
  mexicoCityWeekday
} from '../services/attendance.service'

const LEAD_MINUTES = 5
const LATE_AFTER_MINUTES = 15
const MINUTE = 60 * 1000
const CLOCK = /^([01]\d|2[0-3]):([0-5]\d)$/

export const minutesFromClock = (value) => {
  const match = CLOCK.exec(String(value || '').trim())
  if (!match) return null
  return Number(match[1]) * 60 + Number(match[2])
}

export const isShiftReminderDue = (
  nowMinutes,
  startMinutes,
  lead = LEAD_MINUTES
) => {
  if (!Number.isInteger(nowMinutes) || !Number.isInteger(startMinutes)) {
    return false
  }
  if (startMinutes < 0 || startMinutes >= 24 * 60) return false
  if (nowMinutes < 0 || nowMinutes >= 24 * 60) return false
  const reminderAt = startMinutes - lead
  if (reminderAt < 0) return nowMinutes < startMinutes
  return nowMinutes >= reminderAt && nowMinutes < startMinutes
}

export const isLateReminderDue = (
  nowMinutes,
  startMinutes,
  delay = LATE_AFTER_MINUTES
) => {
  if (!Number.isInteger(nowMinutes) || !Number.isInteger(startMinutes)) {
    return false
  }
  if (startMinutes < 0 || startMinutes >= 24 * 60) return false
  if (nowMinutes < 0 || nowMinutes >= 24 * 60) return false
  const reminderAt = startMinutes + delay
  return nowMinutes >= reminderAt && nowMinutes < reminderAt + 1
}

const mexicoCityMinutes = (instant) => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Mexico_City',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(instant)
  const value = (type) => parts.find((part) => part.type === type)?.value
  let hour = Number(value('hour'))
  const minute = Number(value('minute'))
  if (hour === 24) hour = 0
  if (!Number.isInteger(hour) || !Number.isInteger(minute)) return null
  return hour * 60 + minute
}

const reminderBody = (remaining, type) => {
  const minutes = remaining === 1 ? '1 minuto' : `${remaining} minutos`
  return type === 'checkOut'
    ? `En ${minutes} termina tu turno. Registra tu salida.`
    : `En ${minutes} empieza tu turno. Registra tu entrada.`
}

const reserveReminder = async (userId, date, field) =>
  ShiftReminder.findOneAndUpdate(
    { user: userId, date, [field]: { $ne: true } },
    { $set: { [field]: true }, $setOnInsert: { user: userId, date } },
    { upsert: true, returnDocument: 'after' }
  )

const releaseReminder = (userId, date, field) =>
  ShiftReminder.updateOne({ user: userId, date }, { $set: { [field]: false } })

export const remindDueShifts = async (instant = new Date()) => {
  const nowMinutes = mexicoCityMinutes(instant)
  if (nowMinutes === null) return
  const date = mexicoCityDate(instant)
  const weekday = mexicoCityWeekday(instant)
  const users = await User.find({ haveSchedule: true })
    .select('schedule')
    .lean()

  for (const user of users) {
    const shift = user.schedule?.[weekday]
    if (!shift?.enabled) continue
    const startMinutes = minutesFromClock(shift.start)
    const endMinutes = minutesFromClock(shift.end)
    const entryDue = isShiftReminderDue(nowMinutes, startMinutes)
    const exitDue = isShiftReminderDue(nowMinutes, endMinutes)
    const lateDue = isLateReminderDue(nowMinutes, startMinutes)
    if (!entryDue && !exitDue && !lateDue) continue

    const subscribed = await PushSubscription.exists({ user: user._id })
    if (!subscribed) continue

    if (entryDue) {
      const hasAttendanceToday = await Attendance.exists({
        user: user._id,
        $or: [{ date }, { checkOutAt: null, closedAt: null }]
      })
      if (hasAttendanceToday) continue
      const remaining = startMinutes - nowMinutes
      try {
        const reserved = await reserveReminder(user._id, date, 'checkInSent')
        if (!reserved) continue
        await sendPushToUser(String(user._id), {
          title: 'Tu entrada',
          body: reminderBody(remaining, 'checkIn'),
          url: '/home',
          tag: `shift-check-in-${date}`
        })
      } catch (error) {
        await releaseReminder(user._id, date, 'checkInSent')
        console.error(`No se pudo avisar la entrada: ${error.message}`)
      }
    }

    if (lateDue) {
      const hasAttendanceToday = await Attendance.exists({
        user: user._id,
        $or: [{ date }, { checkOutAt: null, closedAt: null }]
      })
      if (!hasAttendanceToday) {
        try {
          const reserved = await reserveReminder(user._id, date, 'lateSent')
          if (reserved) {
            await sendPushToUser(String(user._id), {
              title: 'Tardanza pendiente',
              body: 'No has registrado tu entrada. Comunícate con Miguel Herrera para desbloquear la tardanza.',
              url: '/home',
              tag: `shift-late-${date}`
            })
          }
        } catch (error) {
          await releaseReminder(user._id, date, 'lateSent')
          console.error(`No se pudo avisar la tardanza: ${error.message}`)
        }
      }
    }

    if (exitDue) {
      const openAttendance = await Attendance.exists({
        user: user._id,
        date,
        checkOutAt: null,
        closedAt: null
      })
      if (!openAttendance) continue
      const checkoutRemaining = endMinutes - nowMinutes
      try {
        const reserved = await reserveReminder(user._id, date, 'checkOutSent')
        if (!reserved) continue
        await sendPushToUser(String(user._id), {
          title: 'Tu salida',
          body: reminderBody(checkoutRemaining, 'checkOut'),
          url: '/home',
          tag: `shift-check-out-${date}`
        })
      } catch (error) {
        await releaseReminder(user._id, date, 'checkOutSent')
        console.error(`No se pudo avisar la salida: ${error.message}`)
      }
    }
  }
}

export const startShiftReminders = () => {
  let running = false
  const tick = async () => {
    if (running) return
    running = true
    const instant = new Date()
    try {
      try {
        await closeExpiredAttendance(instant)
      } catch (error) {
        console.error(
          `No se pudieron cerrar las asistencias sin salida: ${error.message}`
        )
      }
      try {
        await remindDueShifts(instant)
      } catch (error) {
        console.error(
          `No se pudieron revisar los avisos de entrada: ${error.message}`
        )
      }
    } finally {
      running = false
    }
  }

  const timer = setInterval(tick, MINUTE)
  timer.unref?.()
  tick()
  return () => clearInterval(timer)
}
