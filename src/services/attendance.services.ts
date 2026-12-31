import axios from '@/libs/axios'

export interface AttendanceUser {
  _id: string
  username: string
  fullName?: string
}

export interface AttendanceRecord {
  _id: string
  date: string
  checkInAt?: string
  checkOutAt?: string | null
  closedAt?: string | null
  user?: AttendanceUser
  cashReceived?: number
  cashCut?: number
  supplierPayments?: Array<{ supplier?: { suppliersName?: string; name?: string }; amount?: number }>
}

export interface AttendancePage {
  records: AttendanceRecord[]
  open: AttendanceRecord | null
  workDay: boolean
  page: number
  limit: number
  total: number
  hasNextPage: boolean
}

export interface AttendanceDay {
  date: string
  staff: AttendanceUser[]
  records: AttendanceRecord[]
}

export const getMyAttendance = async ({
  page = 1,
  from = '',
  to = ''
} = {}): Promise<AttendancePage> => {
  const { data } = await axios.get<AttendancePage>('/api/attendance/me', {
    params: {
      page,
      limit: 10,
      ...(from && { from }),
      ...(to && { to })
    }
  })
  return data
}

export const getAttendanceDay = async (date: string): Promise<AttendanceDay> => {
  const { data } = await axios.get<AttendanceDay>('/api/attendance', { params: { date } })
  return data
}

export const checkIn = async ({ latitude, longitude }: { latitude: number; longitude: number }) => {
  const { data } = await axios.post<AttendanceRecord>(
    '/api/attendance/check-in',
    { latitude, longitude }
  )
  return data
}

export const checkOut = async ({ latitude, longitude }: { latitude: number; longitude: number }) => {
  const { data } = await axios.post<AttendanceRecord>(
    '/api/attendance/check-out',
    { latitude, longitude }
  )
  return data
}
