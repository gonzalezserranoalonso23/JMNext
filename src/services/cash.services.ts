import axios from '@/libs/axios'

export const getCurrentCashRegister = async () =>
  (await axios.get('/api/cash/current')).data

export const getCashHistory = async ({ from = '', to = '' } = {}) =>
  (await axios.get('/api/cash/history', { params: { from, to } })).data

export const openCashRegister = async (openingDenominations) =>
  (await axios.post('/api/cash/open', { openingDenominations })).data

export const closeCashRegister = async ({ id, ...body }) =>
  (await axios.post(`/api/cash/close/${id}`, body)).data

export const addCashMovement = async (body) =>
  (await axios.post('/api/cash/movements', body)).data
