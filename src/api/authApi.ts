export interface AuthUser {
    id: string
    email: string
}

export interface AuthError {
    statusCode: number | null
    message: string
}

export type AuthResult<T> = { ok: true; data: T } | ({ ok: false } & AuthError)

interface Credentials {
    email: string
    password: string
}

interface RegisterPayload extends Credentials {
    confirmPassword: string
}

const NETWORK_ERROR_MESSAGE = 'Network error'

const request = async <T>(path: string, init?: RequestInit): Promise<AuthResult<T>> => {
    try {
        const response = await fetch(`${import.meta.env.VITE_API_URL}${path}`, {
            ...init,
            credentials: 'include',
            headers: init?.body ? { 'Content-Type': 'application/json' } : undefined,
        })
        const body = await response.json()

        if (!response.ok) {
            const message = Array.isArray(body.message) ? body.message.join(', ') : String(body.message ?? '')
            return { ok: false, statusCode: response.status, message }
        }

        return { ok: true, data: body }
    } catch {
        return { ok: false, statusCode: null, message: NETWORK_ERROR_MESSAGE }
    }
}

const post = <T>(path: string, payload?: object) =>
    request<T>(path, { method: 'POST', body: payload && JSON.stringify(payload) })

export const register = (payload: RegisterPayload) => post<AuthUser>('/auth/register', payload)

export const login = (payload: Credentials) => post<AuthUser>('/auth/login', payload)

export const logout = () => post<{ message: string }>('/auth/logout')

export const me = () => request<AuthUser>('/auth/me')
