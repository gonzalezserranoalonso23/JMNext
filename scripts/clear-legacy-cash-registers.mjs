import mongoose from 'mongoose'
import dotenv from 'dotenv'

dotenv.config({ path: '.env.local', quiet: true })
dotenv.config({ quiet: true })

if (process.env.CONFIRM_LEGACY_CASH_DELETE !== 'DELETE_LEGACY_CASH_REGISTERS') {
  throw new Error(
    'Para confirmar, define CONFIRM_LEGACY_CASH_DELETE=DELETE_LEGACY_CASH_REGISTERS'
  )
}

if (!process.env.MONGODB_URI) {
  throw new Error('MONGODB_URI no está configurada')
}

try {
  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 5000
  })
  const collection = mongoose.connection.collection('cashregisters')
  const indexes = await collection.indexes()
  const obsoleteIndexes = indexes.filter(
    (index) =>
      index.name !== '_id_' &&
      ['status', 'date', 'openedAt'].some((field) =>
        Object.hasOwn(index.key, field)
      )
  )
  for (const index of obsoleteIndexes) {
    await collection.dropIndex(index.name)
  }
  const result = await collection.deleteMany({
    status: { $in: ['open', 'closed'] }
  })
  console.log(
    `Se eliminaron ${result.deletedCount} registros y ${obsoleteIndexes.length} índices antiguos.`
  )
} finally {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect()
  }
}
