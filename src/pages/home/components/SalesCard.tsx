import {
  Card,
  CardContent,
  CardHeader,
  CardTitle
} from '@/components/atoms/card'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import Skeleton from '@/components/atoms/skeleton'
import { cn } from '@/lib/utils'

interface SalesCardProps {
  id: string
  title: string
  icon: LucideIcon
  aside?: ReactNode
  children: ReactNode
  className?: string
  headerClassName?: string
}
export const SalesCard = ({
  id,
  title,
  icon: Icon,
  aside = null,
  children,
  className = '',
  headerClassName = ''
}: SalesCardProps) => (
  <Card
    as="section"
    className={cn('min-w-0 gap-4 p-4 sm:p-6', className)}
    aria-labelledby={id}
  >
    <CardHeader
      className={cn('flex flex-col items-start gap-3 px-0', headerClassName)}
    >
      <CardTitle>
        <h2 id={id} className="flex min-w-0 items-start gap-3 text-lg font-semibold">
          <Icon className="mt-1 size-5 shrink-0 text-primary" aria-hidden="true" />
          <span className="min-w-0">{title}</span>
        </h2>
      </CardTitle>
      {aside}
    </CardHeader>
    <CardContent className="px-0">{children}</CardContent>
  </Card>
)

const figureLabel = (value: unknown) => {
  const text = String(value ?? '').toLocaleLowerCase('es-MX')
  return text.charAt(0).toLocaleUpperCase('es-MX') + text.slice(1)
}

interface SalesFigure { label: string; value: ReactNode }
export const SalesFigures = ({ items, loading }: { items: SalesFigure[]; loading: boolean }) => (
  <dl className="grid grid-cols-2 gap-4 2xl:grid-cols-4">
    {items.map((item) => (
      <div key={item.label} className="min-w-0">
        <dt className="text-sm font-medium text-muted-foreground">
          {figureLabel(item.label)}
        </dt>
        <dd className="mt-1 break-words text-lg font-bold text-foreground tabular-nums 2xl:text-2xl">
          {loading ? (
            <Skeleton className="h-7 w-24 xl:h-8 xl:w-28" />
          ) : (
            item.value
          )}
        </dd>
      </div>
    ))}
  </dl>
)
