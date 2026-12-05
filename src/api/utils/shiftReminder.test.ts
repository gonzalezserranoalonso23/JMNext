import { describe, expect, it } from 'vitest'
import {
  isLateReminderDue,
  isShiftReminderDue,
  minutesFromClock
} from './shiftReminder'

describe('shift reminders', () => {
  it('uses a five-minute window by default', () => {
    expect(isShiftReminderDue(8 * 60 + 55, 9 * 60)).toBe(true)
    expect(isShiftReminderDue(8 * 60 + 54, 9 * 60)).toBe(false)
    expect(isShiftReminderDue(8 * 60 + 59, 9 * 60)).toBe(true)
    expect(isShiftReminderDue(9 * 60, 9 * 60)).toBe(false)
  })

  it('notifies a missing check-in 15 minutes after the scheduled start', () => {
    expect(isLateReminderDue(9 * 60 + 15, 9 * 60)).toBe(true)
    expect(isLateReminderDue(9 * 60 + 14, 9 * 60)).toBe(false)
    expect(isLateReminderDue(9 * 60 + 16, 9 * 60)).toBe(false)
  })

  it('parses scheduled clock values', () => {
    expect(minutesFromClock('09:05')).toBe(545)
    expect(minutesFromClock('25:00')).toBeNull()
  })
})
