import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { apiMiddleware } from './dev/apiMiddleware'

export default defineConfig({ plugins: [react(), tailwindcss(), apiMiddleware()] })
