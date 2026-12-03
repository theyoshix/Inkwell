import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

// Tauri expects a fixed dev port and must not have its own output cleared.
export default defineConfig({
  plugins: [react()],
  // The app's version, for crash reports (src/app-env.d.ts declares it).
  define: { __APP_VERSION__: JSON.stringify(version) },
  resolve: {
    alias: [
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
      // Raw Hunspell files: `@dictionaries/fr/index.aff` is dictionary-fr's. The packages'
      // "exports" only expose a Node loader, so the folder is aliased to import the files directly.
      { find: /^@dictionaries\/([a-z-]+)\//, replacement: `${fileURLToPath(new URL('./node_modules', import.meta.url))}/dictionary-$1/` },
    ],
  },
  // Hunspell's WebAssembly loader finds hunspell.wasm next to itself, so it's served as is, not pre-bundled.
  optimizeDeps: { exclude: ['hunspell-wasm'] },
  // ES module workers: the spell worker loads Hunspell with a dynamic import.
  worker: { format: 'es' },
  clearScreen: false,
  server: { port: 5173, strictPort: true },
  envPrefix: ['VITE_', 'TAURI_ENV_'],
  build: { target: 'chrome120' },
})
