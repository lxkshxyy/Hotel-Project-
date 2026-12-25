import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// The admin panel runs on port 5176 so it can sit next to StayEasy (5173), InnDesk (5174) and TripDesk.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5176, strictPort: true },
  preview: { port: 5176, strictPort: true },
})
