import { afterEach, describe, expect, it, vi } from 'vitest'
import CashRegister from '../models/cashRegister.model'
import {
  closeCashRegister,
  deleteCashHistoryRecord,
  getCashHistory,
  openCashRegister
} from './cash.controller'

const response = () => ({
  status: vi.fn().mockReturnThis(),
  json: vi.fn()
})

afterEach(() => vi.restoreAllMocks())

describe('cash register controller', () => {
  it('calculates OpenAmount from counts and stores YompRegisterOpened separately', async () => {
    const emptyQuery = {
      select: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(null)
    }
    const register = {
      _id: 'register-1',
      isOpen: true,
      openingDenominations: { 100: 5 },
      OpenAmount: 500,
      YompRegisterOpened: 0,
      openedBy: 'user-1'
    }
    vi.spyOn(CashRegister, 'findOne').mockReturnValue(emptyQuery as any)
    const create = vi
      .spyOn(CashRegister, 'create')
      .mockResolvedValue(register as any)
    const res = response()

    await openCashRegister(
      {
        userId: 'user-1',
        body: {
          openingDenominations: { 100: '5', 50: '0' },
          YompRegisterOpened: '0'
        }
      },
      res
    )

    expect(CashRegister.findOne).toHaveBeenCalledWith({ isOpen: true })
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        openingDenominations: { 100: 5 },
        OpenAmount: 500,
        YompRegisterOpened: 0,
        isOpen: true,
        openedBy: 'user-1'
      })
    )
    expect(res.status).toHaveBeenCalledWith(201)
  })

  it('does not open a second global register', async () => {
    const existingQuery = {
      select: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue({ _id: 'register-1' })
    }
    vi.spyOn(CashRegister, 'findOne').mockReturnValue(existingQuery as any)
    const create = vi.spyOn(CashRegister, 'create')
    const res = response()

    await openCashRegister(
      {
        userId: 'user-2',
        body: {
          openingDenominations: { 100: 1 },
          YompRegisterOpened: 0
        }
      },
      res
    )

    expect(res.status).toHaveBeenCalledWith(409)
    expect(create).not.toHaveBeenCalled()
  })

  it('rejects unsupported denominations', async () => {
    const create = vi.spyOn(CashRegister, 'create')
    const res = response()

    await openCashRegister(
      {
        userId: 'user-1',
        body: {
          openingDenominations: { 13: 2 },
          YompRegisterOpened: 0
        }
      },
      res
    )

    expect(res.status).toHaveBeenCalledWith(400)
    expect(create).not.toHaveBeenCalled()
  })

  it('requires the opening Yomp amount even when denomination counts are supplied', async () => {
    const create = vi.spyOn(CashRegister, 'create')
    const res = response()

    await openCashRegister(
      {
        userId: 'user-1',
        body: { openingDenominations: { 100: 5 } }
      },
      res
    )

    expect(res.status).toHaveBeenCalledWith(400)
    expect(create).not.toHaveBeenCalled()
  })

  it('calculates ClosedAmount and stores YompRegisterClosed independently', async () => {
    const closed = {
      _id: '507f1f77bcf86cd799439011',
      isOpen: false,
      closingDenominations: { 100: 4 },
      ClosedAmount: 400,
      YompRegisterClosed: 390,
      closedBy: 'user-2'
    }
    const query = {
      populate: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(closed)
    }
    const update = vi
      .spyOn(CashRegister, 'findOneAndUpdate')
      .mockReturnValue(query as any)
    const res = response()

    await closeCashRegister(
      {
        params: { id: closed._id },
        userId: 'user-2',
        body: {
          closingDenominations: { 100: 4 },
          YompRegisterClosed: 390
        }
      },
      res
    )

    expect(update).toHaveBeenCalledWith(
      { _id: closed._id, isOpen: true },
      {
        $set: expect.objectContaining({
          closingDenominations: { 100: 4 },
          YompRegisterClosed: 390,
          ClosedAmount: 400,
          closedBy: 'user-2',
          isOpen: false
        })
      },
      expect.objectContaining({ runValidators: true })
    )
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(closed)
  })

  it('lists only closed registers with pagination and date range', async () => {
    const records = [{ _id: 'register-1', isOpen: false }]
    const query = {
      populate: vi.fn().mockReturnThis(),
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(records)
    }
    vi.spyOn(CashRegister, 'find').mockReturnValue(query as any)
    vi.spyOn(CashRegister, 'countDocuments').mockResolvedValue(41 as any)
    const res = response()

    await getCashHistory(
      {
        query: {
          from: '2026-01-01',
          to: '2026-12-31',
          page: '2',
          limit: '20'
        }
      },
      res
    )

    expect(CashRegister.find).toHaveBeenCalledWith({
      isOpen: false,
      openAt: {
        $gte: new Date('2026-01-01T06:00:00.000Z'),
        $lt: new Date('2027-01-01T06:00:00.000Z')
      }
    })
    expect(query.skip).toHaveBeenCalledWith(20)
    expect(query.limit).toHaveBeenCalledWith(20)
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith({
      data: records,
      page: 2,
      limit: 20,
      total: 41,
      totalPages: 3,
      hasNextPage: true
    })
  })

  it('deletes only a closed register', async () => {
    const id = '507f1f77bcf86cd799439011'
    const deleted = { _id: id, isOpen: false }
    const remove = vi
      .spyOn(CashRegister, 'findOneAndDelete')
      .mockResolvedValue(deleted as any)
    const res = response()

    await deleteCashHistoryRecord({ params: { id } }, res)

    expect(remove).toHaveBeenCalledWith({ _id: id, isOpen: false })
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith({
      message: 'Registro de caja eliminado correctamente'
    })
  })

  it('rejects invalid IDs when deleting a register', async () => {
    const remove = vi.spyOn(CashRegister, 'findOneAndDelete')
    const res = response()

    await deleteCashHistoryRecord({ params: { id: 'invalid' } }, res)

    expect(remove).not.toHaveBeenCalled()
    expect(res.status).toHaveBeenCalledWith(400)
  })

  it('returns not found when the register is open or does not exist', async () => {
    vi.spyOn(CashRegister, 'findOneAndDelete').mockResolvedValue(null as any)
    const res = response()

    await deleteCashHistoryRecord(
      { params: { id: '507f1f77bcf86cd799439011' } },
      res
    )

    expect(res.status).toHaveBeenCalledWith(404)
  })
})
