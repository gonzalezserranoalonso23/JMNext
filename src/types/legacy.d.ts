declare global {
  interface Error {
    status?: number
    statusCode?: number
    type?: string
    code?: string | number
    location?: string
    publicMessage?: string
  }
}

export {}
