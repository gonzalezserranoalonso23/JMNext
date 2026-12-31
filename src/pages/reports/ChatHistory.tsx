import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, MessageCircle, RefreshCw, Search } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import PageShell from '@/components/templates/PageShell'
import { Card } from '@/components/atoms/card'
import { Input } from '@/components/atoms/input'
import { Button } from '@/components/atoms/button'
import { Alert } from '@/components/atoms/alert'
import { Label } from '@/components/atoms/label'
import {
  getAdminChatConversations,
  getAdminChatHistory,
  getAdminChatUsers
} from '@/services/chat.services'
import type { ChatSummary } from '@/services/chat.services'
import type { ChatMessageRecord } from '@/services/chat.services'

const displayName = (
  user: Pick<ChatSummary, 'fullName' | 'username'> | null | undefined
) => user?.fullName || user?.username || 'Usuario'

const formatDate = (value: string | null | undefined) => {
  const date = new Date(value || '')
  return Number.isNaN(date.getTime())
    ? 'Sin fecha'
    : date.toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' })
}

const Summary = ({ item, onClick, selected }: { item: ChatSummary; onClick: () => void; selected: boolean }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={selected}
    className={`min-w-0 w-full rounded-lg border p-3 text-left transition-colors ${selected ? 'border-primary bg-primary/10' : 'hover:bg-accent'}`}
  >
    <div className="flex items-start gap-3">
      <MessageCircle className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{displayName(item)}</p>
        <p className="truncate text-xs text-muted-foreground">
          {item.lastMessage || 'Sin contenido'}
        </p>
        <p className="mt-1 text-[11px] text-muted-foreground">
          {item.messageCount} mensaje{item.messageCount === 1 ? '' : 's'} ·{' '}
          {formatDate(item.lastMessageAt)}
        </p>
      </div>
    </div>
  </button>
)

const ChatHistory = () => {
  const [search, setSearch] = useState('')
  const [submittedSearch, setSubmittedSearch] = useState('')
  const [selectedUser, setSelectedUser] = useState<ChatSummary | null>(null)
  const [selectedConversation, setSelectedConversation] = useState<ChatSummary | null>(null)
  const [messagePage, setMessagePage] = useState(1)
  const [navigationAnnouncement, setNavigationAnnouncement] = useState('')
  const conversationsHeadingRef = useRef<HTMLHeadingElement | null>(null)
  const messagesHeadingRef = useRef<HTMLHeadingElement | null>(null)
  const usersHeadingRef = useRef<HTMLHeadingElement | null>(null)
  const pendingFocusRef = useRef<'users' | 'conversations' | 'messages' | null>(null)

  const usersQuery = useQuery({
    queryKey: ['admin', 'chat-users', submittedSearch],
    queryFn: () => getAdminChatUsers({ search: submittedSearch }),
    refetchOnWindowFocus: false
  })
  const conversationsQuery = useQuery({
    queryKey: ['admin', 'chat-conversations', selectedUser?._id],
      queryFn: () => getAdminChatConversations({ userId: selectedUser!._id }),
    enabled: Boolean(selectedUser),
    refetchOnWindowFocus: false
  })
  const messagesQuery = useQuery({
    queryKey: [
      'admin',
      'chat-history',
      selectedUser?._id,
      selectedConversation?._id,
      messagePage
    ],
    queryFn: () =>
      getAdminChatHistory({
        senderId: selectedUser!._id,
        recipientId: selectedConversation!._id,
        page: messagePage
      }),
    enabled: Boolean(selectedUser && selectedConversation),
    refetchOnWindowFocus: false
  })

  const users: ChatSummary[] = usersQuery.data?.data || []
  const conversations: ChatSummary[] = conversationsQuery.data?.data || []
  const messages: ChatMessageRecord[] = messagesQuery.data?.data || []

  useEffect(() => {
    const target = pendingFocusRef.current
    if (!target) return

    const heading =
      target === 'users'
        ? usersHeadingRef.current
        : target === 'conversations'
          ? conversationsHeadingRef.current
          : messagesHeadingRef.current

    heading?.focus()
    pendingFocusRef.current = null
  }, [selectedUser, selectedConversation])

  const selectUser = (user: ChatSummary) => {
    pendingFocusRef.current = 'conversations'
    setNavigationAnnouncement(`Conversaciones de ${displayName(user)}.`)
    setSelectedUser(user)
    setSelectedConversation(null)
    setMessagePage(1)
  }

  const selectConversation = (conversation: ChatSummary) => {
    pendingFocusRef.current = 'messages'
    setNavigationAnnouncement(`Mensajes de ${displayName(conversation)}.`)
    setSelectedConversation(conversation)
    setMessagePage(1)
  }

  return (
    <PageShell>
      <Card as="section" className="min-w-0 gap-4 overflow-hidden p-4 sm:p-6">
        <header className="page-section-header">
          <div>
            <h1 className="page-section-title">Historial de chats</h1>
            <p className="text-sm text-muted-foreground">
              Selecciona un usuario y después una conversación específica.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              void usersQuery.refetch()
              void conversationsQuery.refetch()
              void messagesQuery.refetch()
            }}
            disabled={usersQuery.isFetching || conversationsQuery.isFetching || messagesQuery.isFetching}
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Actualizar
          </Button>
        </header>

        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault()
            setSubmittedSearch(search.trim())
            setNavigationAnnouncement('Lista de usuarios actualizada.')
            setSelectedUser(null)
            setSelectedConversation(null)
          }}
          role="search"
          aria-label="Buscar usuarios con conversaciones"
        >
          <div className="relative flex-1">
            <Label className="sr-only" htmlFor="chat-history-user-search">
              Buscar usuario
            </Label>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              id="chat-history-user-search"
              className="pl-9"
              placeholder="Buscar usuario con conversaciones"
              value={search}
              maxLength={100}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <Button type="submit" variant="outline" className="w-full sm:w-auto">
            Buscar
          </Button>
        </form>

        <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {navigationAnnouncement}
        </p>

        {usersQuery.isError ? (
          <Alert variant="destructive">No se pudieron cargar los usuarios con chats.</Alert>
        ) : usersQuery.isLoading ? (
          <p role="status" className="py-8 text-center text-muted-foreground">Cargando usuarios...</p>
        ) : users.length === 0 ? (
          <Alert>No hay usuarios con conversaciones.</Alert>
        ) : (
          <div className="grid min-h-[28rem] min-w-0 gap-4 lg:grid-cols-[18rem_18rem_minmax(0,1fr)]">
            <section className={`min-w-0 ${selectedUser ? 'hidden lg:block' : 'block'}`} aria-label="Usuarios con conversaciones">
              <h2 ref={usersHeadingRef} tabIndex={-1} className="mb-2 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">Usuarios</h2>
              <div className="space-y-2">
                {users.map((user) => (
                  <Summary key={user._id} item={user} selected={selectedUser?._id === user._id} onClick={() => selectUser(user)} />
                ))}
              </div>
            </section>

            <section className={`min-w-0 ${selectedUser && !selectedConversation ? 'block' : 'hidden lg:block'}`} aria-label="Conversaciones del usuario">
              <div className="mb-2 flex items-center gap-2">
                <Button type="button" size="icon-xs" variant="ghost" className="lg:hidden" onClick={() => { pendingFocusRef.current = 'users'; setNavigationAnnouncement('Lista de usuarios.'); setSelectedUser(null); setSelectedConversation(null) }} aria-label="Volver a usuarios">
                  <ArrowLeft aria-hidden="true" />
                </Button>
                <h2 ref={conversationsHeadingRef} tabIndex={-1} className="text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">Conversaciones</h2>
              </div>
              {!selectedUser ? (
                <Alert>Selecciona un usuario.</Alert>
              ) : conversationsQuery.isLoading ? (
                <p role="status" className="py-6 text-center text-sm text-muted-foreground">Cargando conversaciones...</p>
              ) : conversations.length === 0 ? (
                <Alert>Este usuario no tiene conversaciones.</Alert>
              ) : (
                <div className="space-y-2">
                  {conversations.map((conversation) => (
                    <Summary key={conversation._id} item={conversation} selected={selectedConversation?._id === conversation._id} onClick={() => selectConversation(conversation)} />
                  ))}
                </div>
              )}
            </section>

            <section className={`min-w-0 ${selectedConversation ? 'block' : 'hidden lg:block'}`} aria-label="Mensajes de la conversación">
              <div className="mb-2 flex items-center gap-2">
                <Button type="button" size="icon-xs" variant="ghost" className="lg:hidden" onClick={() => { pendingFocusRef.current = 'conversations'; setNavigationAnnouncement('Conversaciones.'); setSelectedConversation(null) }} aria-label="Volver a conversaciones">
                  <ArrowLeft aria-hidden="true" />
                </Button>
                <h2 ref={messagesHeadingRef} tabIndex={-1} className="truncate text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {selectedConversation ? displayName(selectedConversation) : 'Mensajes'}
                </h2>
              </div>
              {!selectedConversation ? (
                <Alert>Selecciona una conversación para ver sus mensajes.</Alert>
              ) : messagesQuery.isLoading ? (
                <p role="status" className="py-6 text-center text-sm text-muted-foreground">Cargando mensajes...</p>
              ) : messagesQuery.isError ? (
                <Alert variant="destructive">No se pudieron cargar los mensajes.</Alert>
              ) : (
                <div className="max-h-[32rem] min-w-0 max-w-full space-y-2 overflow-x-hidden overflow-y-auto rounded-lg border p-3">
                  {messages.map((message) => (
                    <article key={message.id} className="min-w-0 max-w-full rounded-lg bg-muted/50 p-3 text-sm">
                      <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span className="min-w-0 max-w-full [overflow-wrap:anywhere]">{displayName(message.sender)} → {displayName(message.recipient)}</span>
                        <span className="max-w-full [overflow-wrap:anywhere]">{formatDate(message.createdAt)}</span>
                      </div>
                      <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{message.body}</p>
                    </article>
                  ))}
                  {messagesQuery.data?.hasNextPage && (
                    <Button type="button" variant="outline" className="w-full" onClick={() => setMessagePage((current) => current + 1)} disabled={messagesQuery.isFetching}>
                      Cargar mensajes anteriores
                    </Button>
                  )}
                </div>
              )}
            </section>
          </div>
        )}
      </Card>
    </PageShell>
  )
}

export default ChatHistory
