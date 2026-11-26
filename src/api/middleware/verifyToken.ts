/**
 * Request gate. A route opts in by using verifyToken.
 * requireAdmin allows users whose isAdmin flag is true.
 */
import jwt from 'jsonwebtoken'
import User from '../models/users.model'
import { RELEASE_VERSION } from '../config/release'

const unauthorized = (res) =>
  res.status(401).json({ message: 'Token inválido o expirado' })

// Checks signature, release, expiry, tokenVersion, and the current account.
export const verifyToken = (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ')
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Token requerido' })
  }
  jwt.verify(
    token,
    process.env.SECURITY_JM,
    { algorithms: ['HS256'] },
    async (err, decoded) => {
      if (err || decoded?.sv !== RELEASE_VERSION) return unauthorized(res)
      try {
        const user = await User.findAuthState(decoded?.id)
        if (!user || (user.tokenVersion ?? 0) !== (decoded.tv ?? 0)) {
          return unauthorized(res)
        }
        req.user = decoded
        req.userId = decoded.id
        req.isAdmin = Boolean(user.isAdmin ?? decoded.isAdmin)
        next()
      } catch (error) {
        console.error(error)
        res.status(500).json({ message: 'Error al validar la sesión' })
      }
    }
  )
}

export const requireAdmin = (req, res, next) => {
  if (!req.isAdmin) {
    return res.status(403).json({ message: 'Acceso solo para administradores' })
  }
  next()
}

export default verifyToken
