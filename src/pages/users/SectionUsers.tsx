import { Alert } from '@/components/atoms/alert'
import { Button } from '@/components/atoms/button'
import { Card } from '@/components/atoms/card'
import { useState } from 'react'
import {
  useGetUserPages,
  useRegisterUser,
  useUpdateUser,
  useDeleteUser,
  useRevokeUserSessions
} from '@/features/users.features'
import ListSkeleton from '@/components/molecules/ListSkeleton'
import DataList, { Column } from '@/components/organisms/DataList'
import ModalUsers from './components/ModalUsers'
import useFilterQuery from '@/hooks/useFilterQuery'
import FormFilter from '@/components/molecules/FormFilter'
import ActionIconButton from '@/components/molecules/ActionIconButton'
import ScheduleModal from './components/ScheduleModal'
import IsAdminBadge from './components/IsAdminBadge'
import { hasFullAccess } from '@/auth/access'
import { useIsAdmin } from '@/features/users.features'
import { hasSchedule } from './schedule'
import type { UserRecord } from '@/services/users.services'
import type { UserAction } from './components/ModalUsers'

const SectionUsers = () => {
  const actorIsAdmin = useIsAdmin()
  const [search, setSearch] = useFilterQuery()
  const {
    data: userPages,
    isLoading,
    isError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useGetUserPages(search)
  const users = userPages?.pages.flatMap((page) => page.data) || []
  const totalUsers = userPages?.pages[0]?.total || 0
  const registerUser = useRegisterUser()
  const updateUser = useUpdateUser()
  const deleteUser = useDeleteUser()
  const revokeSessions = useRevokeUserSessions()

  const [modalShow, setModalShow] = useState(false)
  const [selectedUser, setSelectedUser] = useState<UserRecord | null>(null)
  const [update, setUpdate] = useState(false)
  const [scheduleUser, setScheduleUser] = useState<UserRecord | null>(null)

  const handleClose = () => setModalShow(false)
  const handleShowCreate = () => {
    setSelectedUser(null)
    setUpdate(false)
    setModalShow(true)
  }
  const handleShowEdit = (user: UserRecord) => {
    setSelectedUser(user)
    setUpdate(true)
    setModalShow(true)
  }
  const handleDelete = (id: string) => {
    if (window.confirm('¿Eliminar este usuario?')) deleteUser.mutate(id)
  }
  const handleRevoke = (user: UserRecord) => {
    if (
      !window.confirm(
        `¿Cerrar las sesiones de ${user.username}? Tendrá que volver a entrar.`
      )
    )
      return
    revokeSessions.mutate(user._id)
  }

  return (
    <Card
      as="section"
      aria-labelledby="users-title"
      className="gap-4 p-4 sm:p-6"
    >
      {/* Header */}
      <header className="page-section-header">
        <div>
          <h1 id="users-title" className="page-section-title">
            Usuarios
          </h1>
          <p className="text-sm text-muted-foreground">
            Gestión de cuentas del sistema
          </p>
        </div>
        <Button size="sm" className="h-11" onClick={handleShowCreate}>
          + Nuevo Usuario
        </Button>
      </header>

      {/* Modal */}
      <ModalUsers
        user={selectedUser}
        modalShow={modalShow}
        handleClose={handleClose}
        action={(update ? {
          mutate: (value, options) => {
            if (typeof value === 'object' && value && 'id' in value && 'data' in value) {
              updateUser.mutate({ id: String(value.id), data: value.data as import('@/services/users.services').UserInput }, { onSuccess: options?.onSuccess })
            }
          },
          isPending: updateUser.isPending
        } : {
          mutate: (value, options) => {
            if (typeof value === 'object' && value && !('id' in value)) {
              registerUser.mutate(value as import('@/services/users.services').UserInput, { onSuccess: options?.onSuccess })
            }
          },
          isPending: registerUser.isPending
        }) as UserAction}
        type={update ? 'Editar' : 'Crear'}
        setUpdate={setUpdate}
      />
      <ScheduleModal
        user={scheduleUser}
        open={Boolean(scheduleUser)}
        onClose={() => setScheduleUser(null)}
      />

      {/* Filter */}
      <FormFilter
        id="user-filter"
        label="Buscar usuario"
        placeholder="Usuario o nombre completo..."
        value={search}
        onChange={setSearch}
      />

      {/* Table */}
      {isLoading ? (
        <ListSkeleton />
      ) : isError ? (
        <Alert variant="destructive">Error al cargar los usuarios</Alert>
      ) : totalUsers > 0 ? (
        <DataList
          rows={users}
          rowKey={(user) => user._id}
          totalLabel={`Total: ${totalUsers} usuario${totalUsers === 1 ? '' : 's'}`}
          hasNextPage={hasNextPage}
          fetchNextPage={fetchNextPage}
          isFetchingNextPage={isFetchingNextPage}
        >
          <Column<UserRecord> header="Usuario" primary>
            {(user) => <strong>{user.username}</strong>}
          </Column>
          <Column<UserRecord> header="Nombre completo">
            {(user) =>
              user.fullName || <span className="text-muted-foreground">—</span>
            }
          </Column>
          <Column<UserRecord> header="Tipo de cuenta" aside>
            {(user) => <IsAdminBadge user={user} />}
          </Column>
          <Column<UserRecord> header="Acciones" align="center" actions>
            {(user) => (
              <>
                {hasSchedule(user) && (
                  <ActionIconButton
                    action="schedule"
                    label="Ver horario"
                    onClick={() => setScheduleUser(user)}
                  />
                )}
                {hasFullAccess(actorIsAdmin) && (
                  <ActionIconButton
                    action="edit"
                    label="Editar"
                    onClick={() => handleShowEdit(user)}
                  />
                )}
                {hasFullAccess(actorIsAdmin) && (
                  <ActionIconButton
                    action="logout"
                    label="Cerrar sesiones"
                    disabled={revokeSessions.isPending}
                    onClick={() => handleRevoke(user)}
                  />
                )}
                {hasFullAccess(actorIsAdmin) && (
                  <ActionIconButton
                    action="delete"
                    label="Eliminar"
                    onClick={() => handleDelete(user._id)}
                  />
                )}
              </>
            )}
          </Column>
        </DataList>
      ) : (
        <Alert>
          {search
            ? 'No se encontraron usuarios con esa búsqueda'
            : 'No hay usuarios registrados'}
        </Alert>
      )}
    </Card>
  )
}

export default SectionUsers
