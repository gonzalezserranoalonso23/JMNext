/** Reuse one MongoDB connection attempt per running server process. */
import mongoose from 'mongoose'
import dotenv from 'dotenv'
import { ensureAttendanceIndexes } from '../models/attendance.model'
import { dropLegacyEmail, migrateUsers } from '../models/users.model'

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
  if (mongoose.connection.readyState === 1) return
  if (runtime.jmMongoConnectionPromise) return runtime.jmMongoConnectionPromise

  runtime.jmMongoConnectionPromise = mongoose
    .connect(getMongoUri(), {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
      maxPoolSize: 10
    })
    .then(() => {
      setTimeout(() => {
        Promise.all([
          ensureAttendanceIndexes(),
          migrateUsers(),
          dropLegacyEmail()
        ]).catch((error) => {
          console.error(
            `Mantenimiento de base de datos fallido: ${error.message}`
          )
        })
      }, 0)

      console.log(
        `Se ha conectado correctamente a la base de datos ${mongoose.connection.name}`
      )
    })
    .catch((error) => {
      runtime.jmMongoConnectionPromise = undefined
      throw error
    })

  return runtime.jmMongoConnectionPromise
}
export default connection
