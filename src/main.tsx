import React from 'react'
import ReactDOM from 'react-dom/client'
import { mountIsolatedDebugPanel } from 'vite-dev-profiler/react'
import 'vite-dev-profiler/react/style.css'
import App from './App'
import { ComponentsCatalogPage } from './showcase/ComponentsCatalogPage'
import { isShowcaseRoute } from './showcase/route'
import { VerifyEmailPage } from './auth/VerifyEmailPage'
import { isVerifyEmailRoute } from './auth/route'
import { profiler } from './profiler'
import './index.css'
import 'bbuutoonnss/style.css'
import { projectsBootstrapLog } from './projects/projectsBootstrapLog'

console.log('[cchhees] main.tsx — загрузка приложения')
projectsBootstrapLog.moduleLoaded()

if (import.meta.env.DEV) {
    mountIsolatedDebugPanel({ profiler })
}

const resolveRoot = (pathname: string) => {
    if (isVerifyEmailRoute(pathname)) {
        return VerifyEmailPage
    }

    return isShowcaseRoute(pathname) ? ComponentsCatalogPage : App
}

const Root = resolveRoot(window.location.pathname)

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
    <React.StrictMode>
        <Root />
    </React.StrictMode>,
)
