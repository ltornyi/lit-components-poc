import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MsalProvider } from '@azure/msal-react'
import '../../packages/lit-components/src/index.ts'
import './index.css'
import App from './App.tsx'
import { createMsalInstance, readConfig } from './auth.ts'

const root = createRoot(document.getElementById('root')!)

try {
  const config = readConfig()
  const instance = createMsalInstance(config)
  root.render(
    <StrictMode>
      <MsalProvider instance={instance}>
        <App config={config} />
      </MsalProvider>
    </StrictMode>,
  )
} catch (error) {
  root.render(
    <main role="alert">
      <h1>Playground configuration error</h1>
      <p>{error instanceof Error ? error.message : 'An unexpected error occurred.'}</p>
    </main>,
  )
}
