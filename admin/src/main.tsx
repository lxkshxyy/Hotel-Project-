import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, MemoryRouter } from 'react-router-dom'
import App from './App'
import './index.css'

const root = createRoot(document.getElementById('root')!)

if (import.meta.env.VITE_DEMO === '1') {
  // The offline demo file can open inside a sandboxed preview whose address (about:srcdoc) can't be parsed as a URL,
  // so the demo keeps its page in memory. It still starts on a page given after # when the file is opened in a browser.
  const first = (globalThis as { __DEMO_START__?: string }).__DEMO_START__ ?? '/'
  let start = first
  try { start = location.hash.replace(/^#/, '') || first } catch { /* no readable address */ }
  root.render(<StrictMode><MemoryRouter initialEntries={[start]}><App /></MemoryRouter></StrictMode>)
} else {
  root.render(<StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>)
}
