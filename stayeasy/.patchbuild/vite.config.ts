import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { resolve } from 'path'
export default defineConfig({
  root: __dirname,
  plugins: [react({ jsxRuntime: 'automatic' }), tailwindcss()],
  resolve: { alias: [
    { find: /^react\/jsx-runtime$/, replacement: resolve(__dirname, 'jsx-shim.js') },
    { find: /^react\/jsx-dev-runtime$/, replacement: resolve(__dirname, 'jsx-shim.js') },
    { find: /^react$/, replacement: resolve(__dirname, 'react-shim.js') },
  ] },
  build: { outDir: resolve(__dirname, 'out'), emptyOutDir: true, minify: true, cssCodeSplit: false,
    lib: { entry: resolve(__dirname, 'Franchise.tsx'), formats: ['es'], fileName: () => 'Franchise.js' },
    rollupOptions: { external: [/site-B7rrNg6P\.js$/] } },
})
