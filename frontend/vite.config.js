import { defineConfig } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(
    import.meta.url))

// https://vite.dev/config/
export default defineConfig({
    plugins: [
        react(),
        babel({ presets: [reactCompilerPreset()] })
    ],
    // Silence the Rolldown [PLUGIN_TIMINGS] build warning. The React Compiler
    // runs through Babel (@rolldown/plugin-babel), which is inherently slower
    // than Rolldown's native transforms — the timing notice is informational
    // only and the build succeeds regardless, so we turn the check off.
    build: {
        rollupOptions: {
            checks: {
                pluginTimings: false,
            },
        },
    },
    // Treat audio files as importable static assets (WhatsApp notification tone).
    assetsInclude: ['**/*.mpeg', '**/*.mp3', '**/*.wav', '**/*.ogg'],
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),
        },
    },
    server: {
        port: 5173,
        host: '0.0.0.0',
        strictPort: false,
        allowedHosts: ['saturate-chaperone-unblock.ngrok-free.dev'],
        proxy: {
            '/api': {
                target: 'http://localhost:3010',
                changeOrigin: true,
            },
            '/media': {
                target: 'http://localhost:3010',
                changeOrigin: true,
            },
            '/meta-media': {
                target: 'http://localhost:3010',
                changeOrigin: true,
            },
        },
    },
    preview: {
        port: 5173,
        host: '0.0.0.0',
    },
})