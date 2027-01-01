/** Reuse one MongoDB connection attempt per running server process. */
import mongoose from 'mongoose'
import dotenv from 'dotenv'
import { ensureAttendanceIndexes } from '../models/attendance.model'

dotenv.config({ quiet: true })

type Runtime = typeof globalThis & {
  jmMongoConnectionPromise?: Promise<void>
}

const runtime = globalThis as Runtime

// Atlas uses MONGODB_URI. Loose variables stay for older environments.
export const getMongoUri = () => {
  if (process.env.MONGODB_URI) return process.env.MONGODB_URI
  const { MONGO_USER, MONGO_PASSWORD, MONGO_DB_NAME } = process.env
  const user = encodeURIComponent(MONGO_USER || '')
  const password = encodeURIComponent(MONGO_PASSWORD || '')
  const database = encodeURIComponent(MONGO_DB_NAME || '')
  return `mongodb+srv://${user}:${password}@cluster0.c1x9mou.mongodb.net/${database}?appName=Cluster0&retryWrites=true&w=majority`
}

const connection = () => {
  if (runtime.jmMongoConnectionPromise) return runtime.jmMongoConnectionPromise
  if (mongoose.connection.readyState === 1) return

  runtime.jmMongoConnectionPromise = mongoose
    .connect(getMongoUri(), {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
      maxPoolSize: 10
    })
    .then(() => undefined)
    .finally(() => { runtime.jmMongoConnectionPromise = undefined })
  return runtime.jmMongoConnectionPromise
}

// Also initialize indexes when the custom server already warmed the connection.
let attendanceReady: Promise<void> | undefined
export const prepareAttendance = () => {
  attendanceReady ??= ensureAttendanceIndexes().catch((error) => {
    attendanceReady = undefined
    throw error
  })
  return attendanceReady
}
export default connection
