import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogBody,
  DialogFooter,
  DialogTitle
} from '@/components/atoms/dialog'
import { Button } from '@/components/atoms/button'
import ScheduleDays from './ScheduleDays'
import type { UserRecord } from '@/services/users.services'

const ScheduleModal = ({ user, open, onClose }: { user: UserRecord | null; open: boolean; onClose: () => void }) => (
  <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>
          Horario de {user?.fullName || user?.username || 'usuario'}
        </DialogTitle>
      </DialogHeader>
      <DialogBody>
        <ScheduleDays schedule={user?.schedule} />
      </DialogBody>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cerrar
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
)

export default ScheduleModal
