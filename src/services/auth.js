// Login del médico contra el backend (POST /v1/auth/login).
// La cuenta del médico es fija y la crea el backend al arrancar.
// Solo el médico entra a esta web: el backend ya no tiene otros roles (D39).
import { ApiError, request, setToken } from './api.js'

// La sesión se guarda en sessionStorage: sobrevive a recargar la página,
// pero se borra al cerrar la pestaña.
const SESSION_KEY = 'wawa_sesion'

export async function login(usuario, contrasena) {
  const data = await request('/v1/auth/login', {
    method: 'POST',
    body: { usuario: usuario.trim(), contrasena },
  })
  if (data.rol !== 'medico') {
    throw new ApiError(403, 'sin_permiso', 'Esta web es solo para el médico.')
  }
  const doctor = { nombre: usuario.trim() }
  setToken(data.access_token)
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ token: data.access_token, doctor }))
  return doctor
}

// Recupera la sesión guardada si el token sigue vigente; si no, la borra.
export function restoreSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY))
    if (saved?.token && saved.doctor && !isExpired(saved.token)) {
      setToken(saved.token)
      return saved.doctor
    }
  } catch {
    // Sesión corrupta: se descarta.
  }
  sessionStorage.removeItem(SESSION_KEY)
  return null
}

export function logout() {
  setToken(null)
  sessionStorage.removeItem(SESSION_KEY)
}

// Lee el campo exp del JWT (segundos). Sin exp legible, se toma como vencido.
function isExpired(token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const { exp } = JSON.parse(atob(payload))
    return typeof exp !== 'number' || exp * 1000 <= Date.now()
  } catch {
    return true
  }
}
