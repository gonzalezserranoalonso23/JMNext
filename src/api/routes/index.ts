import usersRouter from './users.routes'
import categoriesRouter from './categories.routes'
import suppliersRouter from './suppliers.routes'
import productsRouter from './products.routes'
import dailyInformationRouter from './dailyInformation.routes'
import tasksRouter from './tasks.routes'
import attendanceRouter from './attendance.routes'
import pushNotificationsRouter from './pushNotifications.routes'

/**
 * Public URL map. This is the only file that mounts routers.
 *
 * A new resource is four steps:
 * 1. models/<resource>.model.js stores the document.
 * 2. controllers/<resource>.controller.js handles the request.
 * 3. routes/<resource>.routes.js binds the path to the controller and to middleware.
 * 4. Import that router here and add one app.use line in the matching group.
 *
 * File names stay camelCase, matching the frontend service of the same resource.
 * The string passed to app.use is the URL the frontend already calls, so do not
 * rename it when the file name changes.
 * Shared helpers belong in utils/. Token checks and the error shape belong in middleware/.
 * One-time database work belongs in config/connection.js.
 */
export const registerRoutes = (app) => {
  // Authentication and account management.
  app.use('/api/users', usersRouter)

  // Records the store keeps and edits from the catalogs.
  app.use('/api/categories', categoriesRouter)
  app.use('/api/suppliers', suppliersRouter)
  app.use('/api/products', productsRouter)

  // Day-to-day work: sales information, shifts, and alerts.
  app.use('/api/daily-information', dailyInformationRouter)
  app.use('/api/tasks', tasksRouter)
  app.use('/api/attendance', attendanceRouter)
  app.use('/api/push', pushNotificationsRouter)
}
