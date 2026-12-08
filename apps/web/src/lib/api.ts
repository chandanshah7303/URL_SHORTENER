export const API_ROOT = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/$/, '')
export const API_ORIGIN = API_ROOT.replace(/\/api\/v1$/, '')
export const SHORT_URL_ORIGIN = (import.meta.env.VITE_SHORT_URL_BASE || API_ORIGIN).replace(/\/$/, '')

export type ApiResponse<T> = {
  success: boolean
  message?: string
  data: T
}

export type User = {
  id: string
  name: string
  email: string
}

export type ShortUrl = {
  _id: string
  originalUrl: string
  shortCode: string
  title?: string
  isActive: boolean
  clickCount?: number
  createdAt: string
}

export async function apiRequest<T>(path: string, options: RequestInit = {}, token?: string): Promise<ApiResponse<T>> {
  const response = await fetch(`${API_ROOT}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })
  const payload = await response.json().catch(() => ({})) as ApiResponse<T>
  if (!response.ok) throw new Error(payload.message || 'Something went wrong. Please try again.')
  return payload
}
