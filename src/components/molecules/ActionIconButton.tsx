import { Button } from '@/components/atoms/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/atoms/tooltip'
import {
  Check,
  Clock,
  Eye,
  LogOut,
  Pencil,
  RotateCcw,
  Trash2,
  X
} from 'lucide-react'
import type { ComponentProps } from 'react'

type Action = keyof typeof ICONS
type ActionIconButtonProps = Omit<ComponentProps<typeof Button>, 'size' | 'variant'> & {
  action: Action
  label: string
}

const ICONS = {
  edit: Pencil,
  delete: Trash2,
  activate: Check,
  deactivate: X,
  open: Eye,
  reopen: RotateCcw,
  logout: LogOut,
  schedule: Clock
} as const

const VARIANTS = {
  edit: 'outline',
  delete: 'destructive',
  activate: 'outline',
  deactivate: 'outline',
  open: 'outline',
  reopen: 'outline',
  logout: 'outline',
  schedule: 'outline'
} as const

const ActionIconButton = ({ action, label, className = '', ...props }: ActionIconButtonProps) => {
  const Icon = ICONS[action]
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant={VARIANTS[action]}
          size="icon"
          className={className}
          aria-label={label}
          {...props}
        >
          <Icon aria-hidden="true" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

export default ActionIconButton
