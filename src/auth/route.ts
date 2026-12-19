export function isVerifyEmailRoute(pathname: string): boolean {
    return pathname.replace(/\/$/, '').endsWith('/verify-email')
}
