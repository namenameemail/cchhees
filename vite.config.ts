import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv, searchForWorkspaceRoot, type Alias } from 'vite'
import react from '@vitejs/plugin-react'
import { profilingSavePlugin, viteDevProfilerSourceAliases } from 'vite-dev-profiler/vite'

const projectRoot = path.dirname(fileURLToPath(import.meta.url))
const srcRoot = path.resolve(projectRoot, 'src')

const localBbuutoonnss = (dir: string): Alias[] => [
    { find: /^bbuutoonnss$/, replacement: path.join(dir, 'src/index.tsx') },
    { find: /^bbuutoonnss\/style\.css$/, replacement: path.join(dir, 'src/export.css') },
]

const localProfiler = (dir: string): Alias[] =>
    Object.entries(viteDevProfilerSourceAliases(dir)).map(([find, replacement]) => ({
        find,
        replacement,
    }))

const serveEnv = (command: string, mode: string) =>
    command === 'serve' ? loadEnv(mode, projectRoot, '') : {}

export default defineConfig(({ command, mode }) => {
    const env = serveEnv(command, mode)
    const bbuutoonnssDir = env.BBUUTOONNSS_SRC ? path.resolve(projectRoot, env.BBUUTOONNSS_SRC) : undefined
    const profilerDir = env.PROFILER_SRC
        ? path.resolve(projectRoot, env.PROFILER_SRC)
        : undefined

    return {
        base: './',
        plugins: [
            react(),
            profilingSavePlugin(),
        ],
        resolve: {
            dedupe: ['react', 'react-dom'],
            alias: [
                { find: '@', replacement: srcRoot },
                ...(profilerDir ? localProfiler(profilerDir) : []),
                ...(bbuutoonnssDir ? localBbuutoonnss(bbuutoonnssDir) : []),
            ],
        },
        server: {
            fs: {
                allow: [
                    searchForWorkspaceRoot(projectRoot),
                    ...(profilerDir ? [profilerDir] : []),
                    ...(bbuutoonnssDir ? [bbuutoonnssDir] : []),
                ],
            },
        },
        optimizeDeps: profilerDir
            ? { exclude: ['vite-dev-profiler'] }
            : undefined,
        define: mode === 'production' ? {
            'import.meta.env.DEV': JSON.stringify(false),
            'import.meta.env.PROD': JSON.stringify(true),
        } : undefined,
    }
})
