export const taskUserId = (value: string | { _id?: string } | null | undefined) => {
  if (!value) return ''
  if (typeof value === 'object') return String(value._id || '')
  return String(value)
}
