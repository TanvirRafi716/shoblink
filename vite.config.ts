import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'shoblink-html-title',
      transformIndexHtml(html) {
        return html
          .replace('<!-- figma:lang -->', 'en')
          .replace('<!-- figma:title -->', 'Shob Link — One link for everything you make')
          .replace('<!-- figma:head-start -->', '')
          .replace('<!-- figma:head-end -->', '')
          .replace('<!-- figma:body-start -->', '')
          .replace('<!-- figma:body-end -->', '')
      },
    },
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
})
