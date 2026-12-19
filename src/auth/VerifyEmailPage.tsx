import React, { FC, useEffect, useRef, useState } from 'react'
import { verifyEmail } from '../api/authApi'
import styles from './VerifyEmailPage.module.css'

type VerificationStatus = 'loading' | 'success' | 'invalid' | 'unavailable'

const VERIFY_EMAIL_PATH = '/verify-email'

const readToken = () => new URLSearchParams(window.location.search).get('token')

const MESSAGES: Record<Exclude<VerificationStatus, 'loading'>, { title: string; hint?: string }> = {
    success: { title: 'Почта подтверждена' },
    invalid: {
        title: 'Ссылка недействительна или устарела',
        hint: 'Запросите письмо снова в окне аккаунта в редакторе.',
    },
    unavailable: { title: 'Сервер недоступен' },
}

export const VerifyEmailPage: FC = () => {
    const [status, setStatus] = useState<VerificationStatus>(() => (readToken() ? 'loading' : 'invalid'))
    const isRequestSent = useRef(false)

    useEffect(() => {
        const token = readToken()

        if (!token || isRequestSent.current) {
            return
        }

        isRequestSent.current = true
        void verifyEmail(token).then(result => {
            if (result.ok) {
                window.history.replaceState(null, '', VERIFY_EMAIL_PATH)
                setStatus('success')
                return
            }

            setStatus(result.statusCode === null ? 'unavailable' : 'invalid')
        })
    }, [])

    const message = status === 'loading' ? null : MESSAGES[status]

    return (
        <div className={styles.page}>
            <div className={styles.panel}>
                {message ? (
                    <>
                        <h1 className={styles.title}>{message.title}</h1>
                        {message.hint && <p className={styles.hint}>{message.hint}</p>}
                    </>
                ) : (
                    <h1 className={styles.title}>Подтверждаем почту...</h1>
                )}
                <a className={styles.link} href="/">Перейти в редактор</a>
            </div>
        </div>
    )
}
