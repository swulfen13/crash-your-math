import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { apiMiddleware } from './dev/apiMiddleware'
import { ocrFiles } from './dev/ocrFiles'
import { offline } from './dev/offline'

export default defineConfig({ plugins: [react(), tailwindcss(), apiMiddleware(), ocrFiles(), offline()] })
