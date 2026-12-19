import React, { FC, FormEvent, useCallback, useEffect, useState } from 'react'
import cn from 'classnames'
import { AuthError, AuthResult, AuthUser, login, logout, register } from '../../api/authApi'
import { useResendVerification } from '../../auth/useResendVerification'
import styles from './UserModal.module.css'

export interface UserModalProps {
    open: boolean
    user: AuthUser | null
    onLogin: (user: AuthUser) => void
    onLogout: () => void
    onUserChange: (user: AuthUser | null) => void
    onClose: () => void
}

type AuthMode = 'login' | 'register'

const GENERIC_ERROR = 'Не удалось выполнить запрос'

const describeAuthError = ({ statusCode, message }: AuthError): string => {
    switch (statusCode) {
        case null:
            return 'Сервер недоступен'
        case 400:
            return message || GENERIC_ERROR
        case 401:
            return 'Неверный email или пароль'
        case 409:
            return 'Такой email уже зарегистрирован'
        default:
            return GENERIC_ERROR
    }
}

export const UserModal: FC<UserModalProps> = ({ open, user, onLogin, onLogout, onUserChange, onClose }) => {
    const [mode, setMode] = useState<AuthMode>('login')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [passwordRepeat, setPasswordRepeat] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [isPending, setIsPending] = useState(false)
    const resendVerification = useResendVerification(user, onUserChange)

    const resetForm = useCallback(() => {
        setEmail('')
        setPassword('')
        setPasswordRepeat('')
        setError(null)
    }, [])

    const handleModeChange = useCallback((nextMode: AuthMode) => {
        setMode(nextMode)
        resetForm()
    }, [resetForm])

    const handleOverlayClick = useCallback((event: React.MouseEvent) => {
        if (event.target === event.currentTarget) {
            onClose()
        }
    }, [onClose])

    const handleSubmit = useCallback(async (event: FormEvent) => {
        event.preventDefault()
        const trimmedEmail = email.trim()

        if (!trimmedEmail || !password) {
            setError('Введите email и пароль')
            return
        }

        if (mode === 'register' && password !== passwordRepeat) {
            setError('Пароли не совпадают')
            return
        }

        setIsPending(true)
        setError(null)
        const result: AuthResult<AuthUser> = mode === 'register'
            ? await register({ email: trimmedEmail, password, confirmPassword: passwordRepeat })
            : await login({ email: trimmedEmail, password })
        setIsPending(false)

        if (!result.ok) {
            setError(describeAuthError(result))
            return
        }

        onLogin(result.data)
        resetForm()
    }, [email, password, passwordRepeat, mode, onLogin, resetForm])

    const handleLogout = useCallback(async () => {
        setIsPending(true)
        setError(null)
        const result = await logout()
        setIsPending(false)

        if (!result.ok) {
            setError(describeAuthError(result))
            return
        }

        onLogout()
    }, [onLogout])

    useEffect(() => {
        if (!open) {
            return
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose()
            }
        }

        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [open, onClose])

    if (!open) {
        return null
    }

    return (
        <div className={styles.overlay} onClick={handleOverlayClick}>
            <div className={styles.modal}>
                <div className={styles.header}>
                    <h2 className={styles.title}>{user ? 'Профиль' : 'Аккаунт'}</h2>
                    <button type="button" className={styles.closeButton} onClick={onClose}>
                        ×
                    </button>
                </div>

                {user ? (
                    <div className={styles.body}>
                        <div className={styles.field}>
                            <span className={styles.label}>Email</span>
                            <span className={styles.value}>{user.email}</span>
                        </div>
                        <div className={styles.field}>
                            <span className={styles.label}>Почта</span>
                            <span className={styles.value}>
                                {user.isEmailVerified ? 'Подтверждена' : 'Не подтверждена'}
                            </span>
                        </div>
                        {!user.isEmailVerified && (
                            <button
                                type="button"
                                className={styles.submit}
                                disabled={resendVerification.isPending || resendVerification.cooldownSeconds > 0}
                                onClick={() => void resendVerification.resend()}
                            >
                                {resendVerification.cooldownSeconds > 0
                                    ? `Отправить письмо ещё раз (${resendVerification.cooldownSeconds})`
                                    : 'Отправить письмо ещё раз'}
                            </button>
                        )}
                        {resendVerification.message && (
                            <div className={styles.hint}>{resendVerification.message}</div>
                        )}
                        {error && <div className={styles.error}>{error}</div>}
                        <button
                            type="button"
                            className={styles.submit}
                            disabled={isPending}
                            onClick={() => void handleLogout()}
                        >
                            Выйти
                        </button>
                    </div>
                ) : (
                    <form className={styles.body} onSubmit={event => void handleSubmit(event)}>
                        <div className={styles.tabs}>
                            <button
                                type="button"
                                className={cn(styles.tab, mode === 'login' && styles.tabActive)}
                                onClick={() => handleModeChange('login')}
                            >
                                Вход
                            </button>
                            <button
                                type="button"
                                className={cn(styles.tab, mode === 'register' && styles.tabActive)}
                                onClick={() => handleModeChange('register')}
                            >
                                Регистрация
                            </button>
                        </div>

                        <label className={styles.field}>
                            <span className={styles.label}>Email</span>
                            <input
                                className={styles.input}
                                type="email"
                                value={email}
                                autoComplete="email"
                                autoFocus
                                onChange={event => setEmail(event.target.value)}
                            />
                        </label>
                        <label className={styles.field}>
                            <span className={styles.label}>Пароль</span>
                            <input
                                className={styles.input}
                                type="password"
                                value={password}
                                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                                onChange={event => setPassword(event.target.value)}
                            />
                        </label>
                        {mode === 'register' && (
                            <label className={styles.field}>
                                <span className={styles.label}>Повтор пароля</span>
                                <input
                                    className={styles.input}
                                    type="password"
                                    value={passwordRepeat}
                                    autoComplete="new-password"
                                    onChange={event => setPasswordRepeat(event.target.value)}
                                />
                            </label>
                        )}

                        {error && <div className={styles.error}>{error}</div>}

                        <button type="submit" className={styles.submit} disabled={isPending}>
                            {mode === 'login' ? 'Войти' : 'Зарегистрироваться'}
                        </button>
                    </form>
                )}
            </div>
        </div>
    )
}
