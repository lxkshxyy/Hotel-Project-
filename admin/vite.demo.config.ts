import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Builds the offline demo (one JS file, so scripts/make-demo.py can put it inside one HTML page).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: { 'import.meta.env.VITE_DEMO': JSON.stringify('1') },
  base: './',
  build: { outDir: 'demo-dist', emptyOutDir: true, rolldownOptions: { output: { codeSplitting: false } } },
})
