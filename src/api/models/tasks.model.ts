import mongoose from 'mongoose'
import { createSchema } from '../config/createSchema'

export interface TaskDocument {
  title: string
  description?: string
  status: TaskStatus
  priority: TaskPriority
  createdBy: mongoose.Types.ObjectId
  assignedTo?: mongoose.Types.ObjectId | null
  completedBy?: mongoose.Types.ObjectId | null
  completedAt?: Date | null
  createdAt?: Date
}

export const TASK_STATUS = {
  pending: 'pending',
  completed: 'completed'
} as const

export const TASK_PRIORITY = {
  low: 'low',
  medium: 'medium',
  high: 'high'
} as const

export type TaskStatus = typeof TASK_STATUS[keyof typeof TASK_STATUS]
export type TaskPriority = typeof TASK_PRIORITY[keyof typeof TASK_PRIORITY]

const taskSchema = createSchema(
  {
    title: {
      type: String,
      required: [true, 'El título es requerido'],
      maxlength: 200
    },
    description: {
      type: String,
      maxlength: 1000
    },
    status: {
      type: String,
      enum: Object.values(TASK_STATUS),
      default: TASK_STATUS.pending
    },
    priority: {
      type: String,
      enum: Object.values(TASK_PRIORITY),
      default: TASK_PRIORITY.medium
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    completedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    completedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
)

taskSchema.index({ status: 1, createdAt: -1, _id: -1 })
taskSchema.index({ status: 1, completedAt: -1, _id: -1 })

export default (mongoose.models.Task || mongoose.model<TaskDocument>('Task', taskSchema)) as mongoose.Model<TaskDocument>
