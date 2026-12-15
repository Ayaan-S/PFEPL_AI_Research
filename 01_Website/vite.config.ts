import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' lets the built site open from any folder or static host
export default defineConfig({ plugins: [react()], base: './', server: { port: 5183 }, preview: { allowedHosts: true } })
