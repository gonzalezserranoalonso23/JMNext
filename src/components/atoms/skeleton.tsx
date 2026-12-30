import { cn } from '@/lib/utils'
import type { HTMLAttributes } from 'react'

const Skeleton = ({ className }: HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn('animate-pulse rounded-md bg-muted', className)}
    aria-hidden="true"
  />
)

export default Skeleton
