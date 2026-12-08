import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resolveWorkplacePosition } from './attendance.service'

describe('workplace attendance validation', () => {
  beforeEach(() => {
    vi.stubEnv('WORKPLACE_LATITUDE', '25.6866')
    vi.stubEnv('WORKPLACE_LONGITUDE', '-100.3161')
    vi.stubEnv('WORKPLACE_RADIUS_METERS', '150')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it.each(['entrada', 'salida'])('permite registrar la %s dentro del área', (action) => {
    expect(
      resolveWorkplacePosition(
        { latitude: 25.6866, longitude: -100.3161 },
        action
      )
    ).toEqual({ latitude: 25.6866, longitude: -100.3161 })
  })

  it.each(['entrada', 'salida'])('rechaza registrar la %s fuera del área', (action) => {
    expect(() =>
      resolveWorkplacePosition(
        { latitude: 25.69, longitude: -100.3161 },
        action
      )
    ).toThrow(`Tienes que estar en el lugar de trabajo para registrar la ${action}`)
  })

  it('requiere ubicación para registrar asistencia', () => {
    expect(() =>
      resolveWorkplacePosition({ latitude: null, longitude: null }, 'entrada')
    ).toThrow('Se necesita tu ubicación para registrar la entrada')
  })
})
