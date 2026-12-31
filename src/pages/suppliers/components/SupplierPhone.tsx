import { callHref, whatsappHref } from '@/utils/phone'

const SupplierPhone = ({ phone }: { phone?: string }) => {
  const value = String(phone || '').trim()
  const call = callHref(value)
  const chat = whatsappHref(value)
  if (!call) return '-'

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <a
        href={call}
        className="inline-flex h-11 items-center text-accent-foreground underline-offset-4 hover:underline"
      >
        {value}
      </a>
      {chat && (
        <a
          href={chat}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 items-center text-sm font-medium text-accent-foreground underline-offset-4 hover:underline xl:hidden"
        >
          WhatsApp
        </a>
      )}
    </span>
  )
}

export default SupplierPhone
