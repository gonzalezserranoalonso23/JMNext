import mongoose from 'mongoose'
import { createSchema } from '../config/createSchema'

export interface Shift {
  enabled: boolean
  start: string
  end: string
}

export interface UserSchedule {
  monday: Shift
  tuesday: Shift
  wednesday: Shift
  thursday: Shift
  friday: Shift
  saturday: Shift
  sunday: Shift
  [weekday: string]: Shift
}

export interface UserDocument {
  username: string
  password: string
  fullName?: string
  isAdmin: boolean
  haveSchedule: boolean
  schedule?: UserSchedule
  salary?: number
  tokenVersion: number
}

const shiftSchema = new mongoose.Schema(
  {
    enabled: { type: Boolean, default: false },
    start: { type: String, default: '' },
    end: { type: String, default: '' }
  },
  { _id: false }
)

const day = () => ({ type: shiftSchema })

const scheduleSchema = new mongoose.Schema(
  {
    monday: day(),
    tuesday: day(),
    wednesday: day(),
    thursday: day(),
    friday: day(),
    saturday: day(),
    sunday: day()
  },
  { _id: false }
)

const userSchema = createSchema({
  username: {
    type: String,
    required: [true, 'Proporcionar un nombre de usuario'],
    unique: [true, 'El nombre de usuario ya existe']
  },
  password: {
    type: String,
    required: [true, 'Proporcionar una contraseña']
  },
  fullName: {
    type: String
  },
  isAdmin: {
    type: Boolean,
    default: false
  },
  haveSchedule: {
    type: Boolean,
    default: false
  },
  schedule: {
    type: scheduleSchema,
    default: undefined
  },
  salary: {
    type: Number,
    min: [0, 'El salario semanal no puede ser negativo'],
    required: [
      function (this: UserDocument) {
        return this.haveSchedule === true
      },
      'El salario semanal es requerido para usuarios con horario'
    ]
  },
  // Bump to invalidate every token already issued for this user.
  tokenVersion: {
    type: Number,
    default: 0
  }
})

userSchema.statics.findAuthState = function (id) {
  return this.findById(id)
    .select('tokenVersion isAdmin')
    .lean()
}

interface UserModel extends mongoose.Model<UserDocument> {
  findAuthState(id: string): mongoose.Query<Pick<UserDocument, 'tokenVersion' | 'isAdmin'> | null, UserDocument>
}

const UserModel = (mongoose.models.User || mongoose.model<UserDocument>('User', userSchema)) as UserModel

export default UserModel
