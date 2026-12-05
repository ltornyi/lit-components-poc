import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../../packages/lit-components/src/index.ts'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
