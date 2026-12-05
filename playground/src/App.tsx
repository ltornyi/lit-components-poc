import { InteractionStatus } from '@azure/msal-browser'
import { useMsal } from '@azure/msal-react'
import { useState } from 'react'
import type { WorkIqChat } from '../../packages/lit-components/src/index.ts'
import { acquireResourceToken, type PlaygroundConfig, type Resource } from './auth.ts'
import './App.css'

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'workiq-chat': import('react').DetailedHTMLProps<import('react').HTMLAttributes<WorkIqChat>, WorkIqChat> & {
        accountId: string
        getAccessToken: () => Promise<string>
      }
    }
  }
}

function App({ config }: { config: PlaygroundConfig }) {
  const { instance, inProgress } = useMsal()
  const account = instance.getActiveAccount()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setMessage(null)
    setError(null)
    try {
      await action()
    } catch (error) {
      setError(error instanceof Error ? error.message : 'An unexpected authentication error occurred.')
    } finally {
      setBusy(false)
    }
  }

  async function signIn() {
    const result = await instance.loginPopup({ scopes: ['openid', 'profile'] })
    instance.setActiveAccount(result.account)
  }

  async function signOut() {
    if (!account) throw new Error('No active account to sign out.')
    await instance.logoutPopup({ account })
    instance.setActiveAccount(null)
  }

  async function checkToken(resource: Resource) {
    if (!account) throw new Error('Sign in before acquiring a token.')
    await acquireResourceToken(instance, account, resource, config.dataverseOrigin)
    setMessage(`${resource === 'workiq' ? 'Work IQ' : 'Dataverse'} token acquired successfully.`)
  }

  const disabled = busy || inProgress !== InteractionStatus.None

  return (
    <main>
      <h1>Lit components playground</h1>
      <p>This app imports the component library directly from local source.</p>
      {account ? (
        <section aria-label="Authentication">
          <p>Signed in as {account.username}.</p>
          <div className="actions">
            <button disabled={disabled} onClick={() => void run(() => checkToken('workiq'))}>
              Check Work IQ token
            </button>
            <button disabled={disabled} onClick={() => void run(() => checkToken('dataverse'))}>
              Check Dataverse token
            </button>
            <button disabled={disabled} onClick={() => void run(signOut)}>Sign out</button>
          </div>
        </section>
      ) : (
        <section aria-label="Authentication">
          <p>Sign in to acquire tokens for each API.</p>
          <button disabled={disabled} onClick={() => void run(signIn)}>Sign in</button>
        </section>
      )}
      {inProgress !== InteractionStatus.None && <p role="status">Initializing or authenticating...</p>}
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
      {account && (
        <workiq-chat
          key={account.homeAccountId}
          accountId={account.homeAccountId}
          getAccessToken={() => acquireResourceToken(instance, account, 'workiq', config.dataverseOrigin)}
        />
      )}
      <p>The Dataverse component will be added in the next step.</p>
    </main>
  )
}

export default App
