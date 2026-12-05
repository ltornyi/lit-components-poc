import { broadcastResponseToMainFrame } from '@azure/msal-browser/redirect-bridge'

broadcastResponseToMainFrame().catch((error: unknown) => {
  console.error('Unable to complete the authentication redirect:', error)
  document.body.textContent = 'Authentication failed. Close this window and try again.'
})
