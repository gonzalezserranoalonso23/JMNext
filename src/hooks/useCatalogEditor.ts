import { useState } from 'react'

interface CatalogItem { [key: string]: unknown }

export const useCatalogEditor = <T = CatalogItem>() => {
  const [modalShow, setModalShow] = useState(false)
  const [item, setItem] = useState<T | null>(null)
  const [editing, setEditing] = useState(false)

  const openCreate = () => {
    setItem(null)
    setEditing(false)
    setModalShow(true)
  }

  const openEdit = (data: T) => {
    setItem(data)
    setEditing(true)
    setModalShow(true)
  }

  const close = () => setModalShow(false)

  const remove = (mutate: (id: string) => void, id: string) => {
    if (window.confirm('Esta seguro que desea borrar?')) mutate(id)
  }

  return {
    modalShow,
    item,
    editing,
    setEditing,
    openCreate,
    openEdit,
    close,
    remove
  }
}
