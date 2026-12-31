import { Alert } from '@/components/atoms/alert'
import { Button } from '@/components/atoms/button'

interface DashboardErrorProps {
  message: string
  onRetry: () => void
  isRetrying?: boolean
}

const DashboardError = ({ message, onRetry, isRetrying = false }: DashboardErrorProps) => (
  <Alert variant="destructive" className="gap-2">
    <p>{message}</p>
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="h-11"
      onClick={onRetry}
      disabled={isRetrying}
      aria-label={`Reintentar: ${message}`}
    >
      {isRetrying ? 'Reintentando…' : 'Reintentar'}
    </Button>
  </Alert>
)

export default DashboardError
