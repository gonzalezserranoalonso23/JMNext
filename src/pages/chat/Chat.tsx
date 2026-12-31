import { FormEvent, useEffect, useRef, useState } from 'react'
import { MessageCircle, Send, Wifi, WifiOff } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-hot-toast'
import { useAuthStore } from '@/store/auth'
import {
  getChatContacts,
  getChatMessages,
  markChatRead,
  postChatMessage
} from '@/services/chat.services'
import type { ChatContact, ChatMessageRecord } from '@/services/chat.services'
import { Button } from '@/components/atoms/button'
import { Card } from '@/components/atoms/card'
import { Input } from '@/components/atoms/input'
import PageShell from '@/components/templates/PageShell'

type ChatEvent =
  | { type: 'chat:error'; message: string }
  | { type: 'chat:message'; message: ChatMessageRecord }

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isChatPerson = (value: unknown): value is ChatMessageRecord['sender'] =>
  isRecord(value) &&
  typeof value.id === 'string' &&
  typeof value.username === 'string'

const isChatMessage = (value: unknown): value is ChatMessageRecord =>
  isRecord(value) &&
  typeof value.id === 'string' &&
  typeof value.body === 'string' &&
  (typeof value.createdAt === 'string' || value.createdAt === null) &&
  isChatPerson(value.sender) &&
  isChatPerson(value.recipient)

const parseChatEvent = (payload: string): ChatEvent => {
  const parsed: unknown = JSON.parse(payload)
  if (!isRecord(parsed)) throw new Error('Invalid chat event')
  if (parsed.type === 'chat:error') {
    return {
      type: 'chat:error',
      message:
        typeof parsed.message === 'string'
          ? parsed.message
          : 'No se pudo enviar el mensaje'
    }
  }
  if (parsed.type === 'chat:message' && isChatMessage(parsed.message)) {
    return { type: 'chat:message', message: parsed.message }
  }
  throw new Error('Invalid chat event')
}

const dateFromObjectId = (id: unknown) => {
  const value = String(id || '')
  if (!/^[a-f\d]{24}$/i.test(value)) return null
  const seconds = Number.parseInt(value.slice(0, 8), 16)
  return Number.isFinite(seconds) ? new Date(seconds * 1000) : null
}

const formatMessageTime = (value: unknown, id: unknown) => {
  const rawValue =
    value && typeof value === 'object' && '$date' in value
      ? value.$date
      : value
  let date =
    rawValue instanceof Date
      ? new Date(rawValue)
      : typeof rawValue === 'string' || typeof rawValue === 'number'
        ? new Date(rawValue)
        : null
  if (!date || Number.isNaN(date.getTime())) date = dateFromObjectId(id)
  if (!date || Number.isNaN(date.getTime())) return 'Sin fecha'
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

const Chat = () => {
  const token = useAuthStore((state) => state.auth)
  const currentUser = useAuthStore((state) => state.profile)
  const queryClient = useQueryClient()
  const [contact, setContact] = useState<ChatContact | null>(null)
  const [messages, setMessages] = useState<ChatMessageRecord[]>([])
  const [body, setBody] = useState('')
  const [connected, setConnected] = useState(false)
  const [liveAnnouncement, setLiveAnnouncement] = useState('')
  const socketRef = useRef<WebSocket | null>(null)
  const contactRef = useRef<ChatContact | null>(null)
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const contactsQuery = useQuery({
    queryKey: ['chat', 'contacts'],
    queryFn: getChatContacts
  })
  const messagesQuery = useQuery({
    queryKey: ['chat', 'messages', contact?._id],
    queryFn: () => getChatMessages(contact!._id),
    enabled: Boolean(contact)
  })

  useEffect(() => {
    if (!contact && contactsQuery.data?.[0]) setContact(contactsQuery.data[0])
  }, [contact, contactsQuery.data])
  useEffect(() => {
    setMessages(messagesQuery.data?.messages || [])
  }, [messagesQuery.data])
  useEffect(() => {
    contactRef.current = contact
  }, [contact])
  useEffect(() => {
    if (!contact) return
    void markChatRead(contact._id)
      .then(() => {
        void queryClient.invalidateQueries({ queryKey: ['chat', 'contacts'] })
        void queryClient.invalidateQueries({ queryKey: ['chat', 'unread'] })
      })
      .catch(() => {
        toast.error('No se pudo marcar la conversación como leída')
      })
  }, [contact, queryClient])
  useEffect(() => {
    if (!token || typeof window === 'undefined') return undefined
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws'
    let disposed = false
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined
    const connect = () => {
      if (disposed) return
      // Prefer the HttpOnly cookie. The subprotocol fallback supports sessions
      // created before that cookie existed, without putting the token in a URL.
      const socket = new WebSocket(`${protocol}://${window.location.host}/ws`, [
        `jm-auth.${token}`
      ])
      socketRef.current = socket
      socket.onopen = () => setConnected(true)
      socket.onerror = () => setConnected(false)
      socket.onclose = () => {
        setConnected(false)
        if (!disposed) reconnectTimer = setTimeout(connect, 1500)
      }
      socket.onmessage = (event) => {
        try {
          const data = parseChatEvent(event.data)
          if (data.type === 'chat:error') {
            toast.error(data.message || 'No se pudo enviar el mensaje')
            return
          }
          if (data.type !== 'chat:message') return
          const message = data.message
          setLiveAnnouncement(
            `${message.sender.fullName || message.sender.username}: ${message.body}`
          )
          if (message.sender.username !== currentUser) {
            toast(
              `${message.sender.fullName || message.sender.username}: ${message.body}`,
              { duration: 5000 }
            )
          }
          void queryClient.invalidateQueries({ queryKey: ['chat', 'contacts'] })
          void queryClient.invalidateQueries({ queryKey: ['chat', 'unread'] })
          const activeContact = contactRef.current
          if (
            activeContact &&
            (message.sender.id === activeContact._id ||
              message.recipient.id === activeContact._id)
          )
            setMessages((current) =>
              current.some((item) => item.id === message.id)
                ? current
                : [...current, message]
            )
        } catch {
          toast.error('Se recibió un mensaje inválido del servidor')
        }
      }
    }
    connect()
    return () => {
      disposed = true
      if (reconnectTimer) clearTimeout(reconnectTimer)
      socketRef.current?.close()
      socketRef.current = null
      setConnected(false)
    }
  }, [token, currentUser, queryClient])
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async (event: FormEvent) => {
    event.preventDefault()
    const clean = body.trim()
    if (!clean || !contact) return
    try {
      if (socketRef.current?.readyState === WebSocket.OPEN) {
        socketRef.current.send(
          JSON.stringify({
            type: 'chat:send',
            recipientId: contact._id,
            body: clean
          })
        )
      } else {
        const message = await postChatMessage(contact._id, clean)
        setMessages((current) =>
          current.some((item) => item.id === message.id)
            ? current
            : [...current, message]
        )
        void queryClient.invalidateQueries({ queryKey: ['chat', 'contacts'] })
        void queryClient.invalidateQueries({ queryKey: ['chat', 'unread'] })
      }
      setBody('')
    } catch {
      toast.error('No se pudo enviar el mensaje. Intenta de nuevo.')
    }
  }
  const contacts = contactsQuery.data || []

  return (
    <PageShell>
      <Card
        as="section"
        className="mx-auto flex h-[calc(100dvh-9rem)] w-full max-w-4xl gap-0 overflow-hidden p-0"
      >
        <div className="grid min-h-0 flex-1 md:grid-cols-[16rem_1fr]">
          <aside className="border-b p-3 md:border-r md:border-b-0">
            <h1 className="mb-3 px-2 text-lg font-semibold">Mensajes</h1>
            <div className="space-y-1">
              {contacts.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => setContact(item)}
                  aria-pressed={contact?._id === item._id}
                  className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm ${contact?._id === item._id ? 'bg-accent font-semibold' : 'hover:bg-accent/60'}`}
                >
                  <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">
                    {item.fullName || item.username}
                  </span>
              {(item.unreadCount ?? 0) > 0 && (
                    <span
                      role="status"
                      aria-label={`${item.unreadCount} mensajes sin leer`}
                      className="rounded-full bg-destructive px-1.5 text-[10px] leading-4 text-white"
                    >
                {(item.unreadCount ?? 0) > 99 ? '99+' : (item.unreadCount ?? 0)}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </aside>
          <div className="flex min-h-0 flex-col">
            <header className="flex items-center justify-between border-b px-4 py-4">
              <div>
                <h2 className="font-semibold">
                  {contact
                    ? contact.fullName || contact.username
                    : 'Selecciona un usuario'}
                </h2>
                <p className="text-sm text-muted-foreground">
                  Conversación privada
                </p>
              </div>
              <span
                className="flex items-center gap-1.5 text-xs text-muted-foreground"
                role="status"
              >
                {connected ? (
                  <Wifi className="size-4 text-emerald-500" aria-hidden="true" />
                ) : (
                  <WifiOff className="size-4" aria-hidden="true" />
                )}
                {connected ? 'Conectado' : 'Desconectado'}
              </span>
            </header>
            <div
              className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4"
            >
              {!contact && (
                <p className="text-sm text-muted-foreground">
                  Elige un miembro para iniciar una conversación.
                </p>
              )}
              {contact && !messages.length && (
                <p className="text-center text-sm text-muted-foreground">
                  No hay mensajes todavía.
                </p>
              )}
              {messages.map((message) => {
                const mine = message.sender.username === currentUser
                return (
                  <div
                    key={message.id}
                    className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${mine ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}
                    >
                      <p className="whitespace-pre-wrap break-words">
                        {message.body}
                      </p>
                      <time className="mt-1 block text-[10px] opacity-60">
                        {formatMessageTime(message.createdAt, message.id)}
                      </time>
                    </div>
                  </div>
                )
              })}
              <div ref={bottomRef} />
            </div>
            <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
              {liveAnnouncement}
            </p>
            <form onSubmit={sendMessage} className="flex gap-2 border-t p-3">
              <Input
                value={body}
                onChange={(event) => setBody(event.target.value)}
                placeholder="Escribe un mensaje…"
                maxLength={2000}
                aria-label="Mensaje"
                disabled={!contact}
              />
              <Button
                type="submit"
                size="icon"
                aria-label="Enviar mensaje"
                disabled={!body.trim() || !contact}
              >
                <Send />
              </Button>
            </form>
          </div>
        </div>
      </Card>
    </PageShell>
  )
}
export default Chat
