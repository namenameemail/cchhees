import { useCallback, useEffect, useState } from 'react'
import { AuthUser, me, resendVerification } from '../api/authApi'

const RESEND_COOLDOWN_SECONDS = 60
const BAD_REQUEST = 400
const UNAUTHORIZED = 401

export const useResendVerification = (
    user: AuthUser | null,
    onUserChange: (user: AuthUser | null) => void,
) => {
    const [isPending, setIsPending] = useState(false)
    const [cooldownSeconds, setCooldownSeconds] = useState(0)
    const [message, setMessage] = useState<string | null>(null)
    const userEmail = user?.email

    useEffect(() => {
        if (cooldownSeconds <= 0) {
            return
        }

        const timer = setTimeout(() => setCooldownSeconds(seconds => seconds - 1), 1000)
        return () => clearTimeout(timer)
    }, [cooldownSeconds])

    const resend = useCallback(async () => {
        setIsPending(true)
        setMessage(null)
        const result = await resendVerification()
        setIsPending(false)

        if (result.ok) {
            setMessage(`Письмо отправлено на ${userEmail}`)
            setCooldownSeconds(RESEND_COOLDOWN_SECONDS)
            return
        }

        if (result.statusCode === UNAUTHORIZED) {
            onUserChange(null)
            return
        }

        if (result.statusCode === BAD_REQUEST) {
            const refreshed = await me()
            onUserChange(refreshed.ok ? refreshed.data : null)
            return
        }

        setMessage('Сервер недоступен')
    }, [userEmail, onUserChange])

    return { resend, isPending, cooldownSeconds, message }
}
