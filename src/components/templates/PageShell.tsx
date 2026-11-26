import { cn } from '@/lib/utils'
import type { PropsWithChildren } from 'react'

const PageShell = ({ children, className }: PropsWithChildren<{ className?: string }>) => (
  <div className={cn('page-content-shell', className)}>{children}</div>
)

export default PageShell
