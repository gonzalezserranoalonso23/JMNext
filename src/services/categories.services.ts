import axios from '@/libs/axios'

export interface CategoryRecord {
  _id: string
  categories: string
}

export const getCategories = async () => {
  const { data } = await axios.get<CategoryRecord[]>('/api/categories')
  return data
}
