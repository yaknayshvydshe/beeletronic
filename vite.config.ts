import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': here('./src') },
  },
  build: {
    target: 'es2022',
    cssCodeSplit: true,
    rollupOptions: {
      input: {
        root: here('./index.html'),
        pt: here('./pt/index.html'),
        es: here('./es/index.html'),
        building: here('./building/index.html'),
      },
      output: {
        manualChunks: { three: ['three'] },
      },
    },
  },
})
