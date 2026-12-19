import { useCallback, useEffect, useState } from 'react'
import { AuthResult, AuthUser, me } from '../api/authApi'

const UNAUTHORIZED = 401

export const useCurrentUser = () => {
    const [user, setUser] = useState<AuthUser | null>(null)
    const [isReady, setIsReady] = useState(false)

    const applyResult = useCallback((result: AuthResult<AuthUser>) => {
        if (result.ok) {
            setUser(result.data)
        } else if (result.statusCode === UNAUTHORIZED) {
            setUser(null)
        }

        setIsReady(true)
    }, [])

    useEffect(() => {
        void me().then(applyResult)
    }, [applyResult])

    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                void me().then(applyResult)
            }
        }

        document.addEventListener('visibilitychange', handleVisibilityChange)
        return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
    }, [applyResult])

    return { user, isReady, setUser }
}
