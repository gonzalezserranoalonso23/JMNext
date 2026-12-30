import { toast as reactToast } from 'react-hot-toast'

const toast = {
  error: (message: string): undefined => {
    reactToast.error(message)
    return undefined
  }
}

interface ValidationValues { [key: string]: unknown }
const text = (value: unknown): string => typeof value === 'string' ? value : ''
export const verifyLogin = (values: { username: string; password: string }) => {
  const username = text(values.username)
  const password = text(values.password)
  if (!username) return toast.error('El usuario es requerido')
  if (username.length < 4)
    return toast.error('El usuario debe contener al menos 4 caracteres')
  if (username.includes(' '))
    return toast.error('El usuario no debe incluir espacios')
  if (!password) return toast.error('El password es requerido')
  if (password.length < 8)
    return toast.error('El password debe contener al menos 8 caracteres')
  if (password.includes(' '))
    return toast.error('El password no debe incluir espacios')
}

export const validateSupplier = (values: ValidationValues) => {
  const name = text(values.suppliersName)
  if (!name)
    return toast.error('El nombre del proveedor es requerido')
  if (name.length < 4)
    return toast.error(
      'El nombre del proveedor debe contener al menos 4 caracteres'
    )
}

export const validateProduct = (values: ValidationValues) => {
  const productName = text(values.productName)
  const productDescription = text(values.productDescription)
  if (!productName)
    return toast.error('El nombre del producto es requerido')
  if (productName.length < 4)
    return toast.error(
      'El nombre del producto debe contener al menos 4 caracteres'
    )
  if (!productDescription)
    return toast.error('La descripción del producto es requerida')
  if (!values.purchasePrice)
    return toast.error('El precio de compra del producto es requerido')
  if (Number(values.purchasePrice) < 0)
    return toast.error('El precio de compra no puede ser negativo')
  if (!values.productPrice)
    return toast.error('El precio de venta del producto es requerido')
  if (Number(values.productPrice) < 0)
    return toast.error('El precio de venta no puede ser negativo')
  if (
    values.productStock === '' ||
    values.productStock === null ||
    values.productStock === undefined
  )
    return toast.error('El stock del producto es requerido')
  if (Number(values.productStock) < 0)
    return toast.error('El stock del producto no puede ser negativo')
  if (
    values.minimumProductStock === '' ||
    values.minimumProductStock === null ||
    values.minimumProductStock === undefined
  )
    return toast.error('El stock mínimo del producto es requerido')
  if (Number(values.minimumProductStock) < 0)
    return toast.error('El stock mínimo no puede ser negativo')
  if (!values.supplier)
    return toast.error('El proveedor del producto es requerido')
  if (!values.category)
    return toast.error('La categoría del producto es requerida')
}
