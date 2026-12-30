import { toast } from 'react-hot-toast'

const readPosition = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Este dispositivo no puede compartir la ubicación'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        }),
      () =>
        reject(
          new Error(
            'Activa la ubicación para registrar la entrada en el trabajo'
          )
        ),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    )
  })

const punchAtWork = (mutate: (payload: { latitude: number; longitude: number }) => void, extra: Partial<{ latitude: number; longitude: number }>) => {
  readPosition().then(
    (position) => {
      const coords = position as { latitude: number; longitude: number }
      mutate({ latitude: coords.latitude, longitude: coords.longitude })
    },
    (error) => toast.error(error.message)
  )
}

interface PunchMutation { mutate: (payload: { latitude: number; longitude: number }) => void }
export const confirmPunch = ({
  open,
  checkIn,
  checkOut
}: { open: boolean; checkIn: PunchMutation; checkOut: PunchMutation }) => {
  if (open) {
    if (!window.confirm('¿Registrar tu salida?')) return
    punchAtWork(checkOut.mutate, {})
    return
  }
  if (!window.confirm('¿Registrar tu entrada?')) return
  punchAtWork(checkIn.mutate, {})
}
