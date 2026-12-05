import mongoose from 'mongoose'
import { createSchema } from '../config/createSchema'

// One entry/exit reminder record per person per day.
const shiftReminderSchema = createSchema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: String,
    required: true
  },
  checkInSent: {
    type: Boolean,
    default: false
  },
  checkOutSent: {
    type: Boolean,
    default: false
  },
  lateSent: {
    type: Boolean,
    default: false
  }
})

shiftReminderSchema.index({ user: 1, date: 1 }, { unique: true })

export default (mongoose.models.ShiftReminder ||
  mongoose.model('ShiftReminder', shiftReminderSchema)) as mongoose.Model<any>
