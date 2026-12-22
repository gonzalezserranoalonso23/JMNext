import { FormEvent, useEffect, useRef, useState } from 'react'
import { MessageCircle, Send, Wifi, WifiOff } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/store/auth'
import { getChatContacts, getChatMessages } from '@/services/chat.services'
import { Button } from '@/components/atoms/button'
import { Card } from '@/components/atoms/card'
import { Input } from '@/components/atoms/input'
import PageShell from '@/components/templates/PageShell'

type Contact = { _id: string; username: string; fullName?: string }
type ChatMessage = {
  id: string
  body: string
  createdAt: string
  sender: { id: string; username: string; fullName?: string }
}

const Chat = () => {
  const token = useAuthStore((state) => state.auth)
  const currentUser = useAuthStore((state) => state.profile)
  const [contact, setContact] = useState<Contact | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [body, setBody] = useState('')
  const [connected, setConnected] = useState(false)
  const socketRef = useRef<WebSocket | null>(null)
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
    if (!token || typeof window === 'undefined') return undefined
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws'
    const socket = new WebSocket(
      `${protocol}://${window.location.host}/ws?token=${encodeURIComponent(token)}`
    )
    socketRef.current = socket
    socket.onopen = () => setConnected(true)
    socket.onclose = () => setConnected(false)
    socket.onmessage = (event) => {
      const data = JSON.parse(event.data)
      if (data.type !== 'chat:message') return
      const message = data.message
      if (
        contact &&
        (message.sender.id === contact._id ||
          message.recipient.id === contact._id)
      )
        setMessages((current) =>
          current.some((item) => item.id === message.id)
            ? current
            : [...current, message]
        )
    }
    return () => {
      socket.close()
      socketRef.current = null
    }
  }, [token, contact])
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = (event: FormEvent) => {
    event.preventDefault()
    const clean = body.trim()
    if (!clean || !contact || socketRef.current?.readyState !== WebSocket.OPEN)
      return
    socketRef.current.send(
      JSON.stringify({
        type: 'chat:send',
        recipientId: contact._id,
        body: clean
      })
    )
    setBody('')
  }
  const contacts = (contactsQuery.data || []) as Contact[]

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
                  className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm ${contact?._id === item._id ? 'bg-accent font-semibold' : 'hover:bg-accent/60'}`}
                >
                  <MessageCircle className="size-4 shrink-0" />
                  <span className="truncate">
                    {item.fullName || item.username}
                  </span>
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
                  <Wifi className="size-4 text-emerald-500" />
                ) : (
                  <WifiOff className="size-4" />
                )}
                {connected ? 'Conectado' : 'Desconectado'}
              </span>
            </header>
            <div
              className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4"
              aria-live="polite"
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
                        {new Date(message.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </time>
                    </div>
                  </div>
                )
              })}
              <div ref={bottomRef} />
            </div>
            <form onSubmit={sendMessage} className="flex gap-2 border-t p-3">
              <Input
                value={body}
                onChange={(event) => setBody(event.target.value)}
                placeholder="Escribe un mensaje…"
                maxLength={2000}
                aria-label="Mensaje"
                disabled={!connected || !contact}
              />
              <Button
                type="submit"
                size="icon"
                aria-label="Enviar mensaje"
                disabled={!body.trim() || !connected || !contact}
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
