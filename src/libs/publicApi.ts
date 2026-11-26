import axios from 'axios'

// Requests that run before a session exists. No Authorization header and no
// expired-token redirect. Used by app status and login.
const publicApi = axios.create({
  // Los servicios ya incluyen el prefijo /api en cada endpoint.
  baseURL: '',
  timeout: 6000
})

export default publicApi
