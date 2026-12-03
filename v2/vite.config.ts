import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'

// Tauri expects a fixed dev port and must not have its own output cleared.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // Raw Hunspell files. The package's "exports" only expose a Node loader, so
      // alias the folder to import `index.aff?url` / `index.dic?url` directly.
      '@dictionaries/en': fileURLToPath(new URL('./node_modules/dictionary-en', import.meta.url)),
      '@dictionaries/en-gb': fileURLToPath(new URL('./node_modules/dictionary-en-gb', import.meta.url)),
    },
  },
  clearScreen: false,
  server: { port: 5173, strictPort: true },
  envPrefix: ['VITE_', 'TAURI_ENV_'],
  build: { target: 'chrome120' },
})
