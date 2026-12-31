import jwt from 'jsonwebtoken'
import {
  getMyAttendance,
  getAttendanceDay,
  checkIn,
  checkOut
} from './controllers/attendance.controller'
import {
  getCategory,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory
} from './controllers/categories.controller'
import {
  getDailyInformation,
  getDailyInformations,
  createDailyInformation,
  updateDailyInformation,
  deleteDailyInformation
} from './controllers/dailyInformation.controller'
import getDailyInformationDashboard from './controllers/dailyInformationDashboard.controller'
import {
  getProduct,
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct
} from './controllers/products.controller'
import {
  getVapidKey,
  subscribePush,
  unsubscribePush
} from './controllers/pushNotifications.controller'
import {
  getSupplier,
  getSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier
} from './controllers/suppliers.controller'
import {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
  getPendingTasks,
  getCompletedTasks
} from './controllers/tasks.controller'
import {
  loginUser,
  getUsers,
  getAssignableUsers,
  getCurrentUser,
  getUser,
  registerUser,
  updateUser,
  deleteUser,
  logoutUser,
  revokeUserSessions
} from './controllers/users.controller'
import User from './models/users.model'
import { getTodaySuppliers } from './controllers/supplierSchedule.controller'
import {
  getHourTypes,
  getPayments,
  saveHourType,
  savePayment,
  markPaymentPaid,
  deletePayment
} from './controllers/payroll.controller'
import { RELEASE_VERSION } from './config/release'
import { logError } from './utils/logError'
import {
  getChatContacts,
  getAdminChatHistory,
  getAdminChatUsers,
  getAdminChatConversations,
  getChatMessages,
  getChatUnread,
  readChatMessages,
  postChatMessage
} from './controllers/chat.controller'
import {
  createRecordMovement,
  deleteRecordMovement,
  getRecordMovement,
  getRecordMovements,
  updateRecordMovement
} from './controllers/recordMovements.controller'
import { getCashVault, updateCashVault } from './controllers/cashVault.controller'
import { asRecord } from './types'
import type {
  ApiController,
  ApiResponse,
  AuthClaims,
  NativeApiRequest,
  NativeRequest
} from './types'

interface Route {
  method: string
  pattern: RegExp
  controller: ApiController
  auth?: boolean
  admin?: boolean
}

const route = (
  method: string,
  pattern: string,
  controller: ApiController,
  options: Pick<Route, 'auth' | 'admin'> = {}
): Route => ({
  method,
  pattern: new RegExp(`^${pattern}$`),
  controller,
  ...options
})

// Static paths are deliberately registered before :id paths.
const routes: Route[] = [
  route('GET', 'cash-vault', getCashVault, { auth: true, admin: true }),
  route('PUT', 'cash-vault', updateCashVault, { auth: true, admin: true }),
  route('GET', 'record-movements', getRecordMovements, { auth: true }),
  route('GET', 'record-movements/([^/]+)', getRecordMovement, { auth: true }),
  route('POST', 'record-movements', createRecordMovement, { auth: true }),
  route('PUT', 'record-movements/([^/]+)', updateRecordMovement, { auth: true }),
  route('DELETE', 'record-movements/([^/]+)', deleteRecordMovement, { auth: true }),
  route('GET', 'hour-types', getHourTypes, { auth: true, admin: true }),
  // Administración de tarifas pausada temporalmente.
  route('POST', 'hour-types', saveHourType, { auth: true, admin: true }),
  route('PUT', 'hour-types/([^/]+)', saveHourType, { auth: true, admin: true }),
  route('GET', 'payment-history', getPayments, { auth: true, admin: true }),
  route('POST', 'payment-history', savePayment, { auth: true, admin: true }),
  route('PATCH', 'payment-history/([^/]+)/paid', markPaymentPaid, {
    auth: true,
    admin: true
  }),
  route('PUT', 'payment-history/([^/]+)', savePayment, {
    auth: true,
    admin: true
  }),
  route('DELETE', 'payment-history/([^/]+)', deletePayment, {
    auth: true,
    admin: true
  }),
  route('POST', 'users/login', loginUser),
  route('POST', 'users/logout', logoutUser, { auth: true }),
  route('POST', 'users/([^/]+)/logout', revokeUserSessions, {
    auth: true,
    admin: true
  }),
  route('POST', 'users/register', registerUser, { auth: true, admin: true }),
  route('GET', 'users/assignable', getAssignableUsers, {
    auth: true,
    admin: true
  }),
  route('GET', 'users/me', getCurrentUser, { auth: true }),
  route('GET', 'users', getUsers, { auth: true, admin: true }),
  route('GET', 'users/([^/]+)', getUser, { auth: true, admin: true }),
  route('PUT', 'users/([^/]+)', updateUser, { auth: true, admin: true }),
  route('DELETE', 'users/([^/]+)', deleteUser, { auth: true, admin: true }),

  route('GET', 'categories', getCategories, { auth: true }),
  route('GET', 'categories/([^/]+)', getCategory, { auth: true }),
  route('POST', 'categories', createCategory, { auth: true, admin: true }),
  route('PUT', 'categories/([^/]+)', updateCategory, {
    auth: true,
    admin: true
  }),
  route('DELETE', 'categories/([^/]+)', deleteCategory, {
    auth: true,
    admin: true
  }),

  route('GET', 'suppliers/today', getTodaySuppliers, { auth: true }),
  route('GET', 'suppliers', getSuppliers, { auth: true }),
  route('GET', 'suppliers/([^/]+)', getSupplier, { auth: true }),
  route('POST', 'suppliers', createSupplier, { auth: true, admin: true }),
  route('PUT', 'suppliers/([^/]+)', updateSupplier, {
    auth: true
  }),
  route('DELETE', 'suppliers/([^/]+)', deleteSupplier, {
    auth: true,
    admin: true
  }),

  route('GET', 'products', getProducts, { auth: true }),
  route('GET', 'products/([^/]+)', getProduct, { auth: true }),
  route('POST', 'products', createProduct, { auth: true, admin: true }),
  route('PUT', 'products/([^/]+)', updateProduct, {
    auth: true
  }),
  route('DELETE', 'products/([^/]+)', deleteProduct, {
    auth: true,
    admin: true
  }),

  route('GET', 'daily-information', getDailyInformations, {
    auth: true,
    admin: true
  }),
  route('GET', 'daily-information/dashboard', getDailyInformationDashboard, {
    auth: true,
    admin: true
  }),
  route('GET', 'daily-information/([^/]+)', getDailyInformation, {
    auth: true,
    admin: true
  }),
  route('POST', 'daily-information', createDailyInformation, {
    auth: true,
    admin: true
  }),
  route('PUT', 'daily-information/([^/]+)', updateDailyInformation, {
    auth: true,
    admin: true
  }),
  route('DELETE', 'daily-information/([^/]+)', deleteDailyInformation, {
    auth: true,
    admin: true
  }),

  route('GET', 'tasks/pending', getPendingTasks, { auth: true }),
  route('GET', 'tasks/completed', getCompletedTasks, { auth: true }),
  route('GET', 'tasks', getTasks, { auth: true }),
  route('GET', 'tasks/([^/]+)', getTask, { auth: true }),
  route('POST', 'tasks', createTask, { auth: true }),
  route('PUT', 'tasks/([^/]+)', updateTask, { auth: true }),
  route('DELETE', 'tasks/([^/]+)', deleteTask, { auth: true }),

  route('GET', 'attendance/me', getMyAttendance, { auth: true }),
  route('GET', 'attendance', getAttendanceDay, { auth: true, admin: true }),
  route('POST', 'attendance/check-in', checkIn, { auth: true }),
  route('POST', 'attendance/check-out', checkOut, { auth: true }),

  route('GET', 'push/vapid-public-key', getVapidKey, { auth: true }),
  route('POST', 'push/subscribe', subscribePush, { auth: true }),
  route('DELETE', 'push/subscribe', unsubscribePush, { auth: true }),
  route('GET', 'chat/contacts', getChatContacts, { auth: true }),
  route('GET', 'chat/history/users', getAdminChatUsers, { auth: true, admin: true }),
  route('GET', 'chat/history/conversations', getAdminChatConversations, { auth: true, admin: true }),
  route('GET', 'chat/history', getAdminChatHistory, { auth: true, admin: true }),
  route('GET', 'chat/unread', getChatUnread, { auth: true }),
  route('GET', 'chat/messages', getChatMessages, { auth: true }),
  route('POST', 'chat/messages', postChatMessage, { auth: true }),
  route('PATCH', 'chat/messages/read', readChatMessages, { auth: true })
]

const pathFromRequest = (req: Pick<NativeApiRequest, 'url'>) => {
  const pathname = req.url?.split('?')[0] || ''
  return pathname.replace(/^\/api\/?/, '').replace(/\/+$/, '')
}

const runAuth = async (
  req: NativeRequest,
  res: ApiResponse,
  admin: boolean
) => {
  const authorization = Array.isArray(req.headers.authorization)
    ? req.headers.authorization[0]
    : req.headers.authorization
  const [scheme, token] = (authorization || '').split(' ')
  if (scheme !== 'Bearer' || !token) {
    res.status(401).json({ message: 'Token requerido' })
    return false
  }

  try {
    const claims = jwt.verify(token, process.env.SECURITY_JM || '', {
      algorithms: ['HS256']
    }) as unknown as AuthClaims
    if (!claims?.id || claims.sv !== RELEASE_VERSION)
      throw new Error('Invalid session')

    const user = await User.findAuthState(claims.id)
    if (!user || (user.tokenVersion ?? 0) !== (claims.tv ?? 0)) {
      throw new Error('Invalid session')
    }

    req.user = claims
    req.userId = claims.id
    req.isAdmin = Boolean(user.isAdmin ?? claims.isAdmin)
    if (typeof res.setHeader === 'function') {
      const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
      res.setHeader(
        'Set-Cookie',
        `jm-auth=${encodeURIComponent(token)}; Path=/; Max-Age=604800; HttpOnly; SameSite=Lax${secure}`
      )
    }
    if (admin && !req.isAdmin) {
      res.status(403).json({ message: 'Acceso solo para administradores' })
      return false
    }
    return true
  } catch (error) {
    if (error instanceof Error && error.message !== 'Invalid session') {
      logError('session.validation', error)
    }
    res.status(401).json({ message: 'Token inválido o expirado' })
    return false
  }
}

export const dispatchNativeApi = async (
  req: NativeApiRequest,
  res: ApiResponse
) => {
  const path = pathFromRequest(req)
  const match = routes.find(
    (item) => item.method === req.method && item.pattern.test(path)
  )

  if (!match) {
    return res.status(404).json({ message: 'Ruta no encontrada' })
  }

  const nativeReq: NativeRequest = {
    method: req.method,
    url: req.url,
    headers: req.headers,
    body: asRecord(req.body),
    query: req.query || {},
    params: {},
    user: { id: '', sv: RELEASE_VERSION },
    userId: '',
    isAdmin: false
  }
  const parameterMatch = match.pattern.exec(path)
  if (parameterMatch?.[1]) nativeReq.params.id = parameterMatch[1]

  if (match.auth && !(await runAuth(nativeReq, res, Boolean(match.admin)))) {
    return undefined
  }

  return match.controller(nativeReq, res)
}
