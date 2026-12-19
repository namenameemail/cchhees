import { describe, expect, it } from 'vitest'
import { isVerifyEmailRoute } from './route'

describe('isVerifyEmailRoute', () => {
    it('matches /verify-email', () => {
        expect(isVerifyEmailRoute('/verify-email')).toBe(true)
    })

    it('matches trailing slash', () => {
        expect(isVerifyEmailRoute('/verify-email/')).toBe(true)
    })

    it('does not match app root', () => {
        expect(isVerifyEmailRoute('/')).toBe(false)
    })
})
