import { Badge } from '@/components/atoms/badge'
import type { UserRecord } from '@/services/users.services'

const IsAdminBadge = ({ user }: { user: UserRecord }) => {
  const label = user.isAdmin ? 'Administrador' : 'Usuario'
  const variant = user.isAdmin ? 'outline' : 'secondary'
  const className = user.isAdmin
    ? 'shrink-0 text-amber-700 dark:text-amber-300'
    : 'shrink-0'

  return (
    <Badge variant={variant} className={className}>
      {label}
    </Badge>
  )
}

export default IsAdminBadge
