import { LogOut } from 'lucide-react'
import { Button } from '@/components/atoms/button'

type LogoutButtonProps = { onLogout: () => void }

export const StaffLogoutButton = ({ onLogout }: LogoutButtonProps) => (
  <Button
    type="button"
    variant="destructive"
    size="icon-sm"
    className="size-11 shrink-0"
    aria-label="Cerrar sesión"
    onClick={onLogout}
  >
    <LogOut className="h-4 w-4" aria-hidden="true" />
  </Button>
)

export const AdminLogoutButton = ({ onLogout }: LogoutButtonProps) => (
  <Button
    type="button"
    variant="destructive"
    size="sm"
    onClick={onLogout}
    className="hidden shrink-0 xl:inline-flex"
  >
    Cerrar sesión
  </Button>
)
