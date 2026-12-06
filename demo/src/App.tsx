import { InteractionStatus } from '@azure/msal-browser'
import { useMsal } from '@azure/msal-react'
import { useState, type FormEvent } from 'react'
import type { DataverseContactLookup, WorkIqChat } from '@lit-components-poc/components'
import { acquireResourceToken, type DemoConfig } from './auth.ts'
import './App.css'

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'workiq-chat': import('react').DetailedHTMLProps<import('react').HTMLAttributes<WorkIqChat>, WorkIqChat> & {
        accountId: string
        getAccessToken: () => Promise<string>
      }
      'dataverse-contact-lookup': import('react').DetailedHTMLProps<import('react').HTMLAttributes<DataverseContactLookup>, DataverseContactLookup> & {
        environmentUrl: string
        keyColumn: string
        keyValue: string
        getAccessToken: () => Promise<string>
      }
    }
  }
}

function App({ config }: { config: DemoConfig }) {
  const { instance, inProgress } = useMsal()
  const account = instance.getActiveAccount()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(action: () => Promise<void>) {
    setBusy(true)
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

  const disabled = busy || inProgress !== InteractionStatus.None

  return (
    <main>
      <h1>Lit components demo</h1>
      <p>This app uses the component library installed from local Verdaccio.</p>
      {account ? (
        <section aria-label="Authentication">
          <p>Signed in as {account.username}.</p>
          <button disabled={disabled} onClick={() => void run(signOut)}>Sign out</button>
        </section>
      ) : (
        <section aria-label="Authentication">
          <p>Sign in to use the components.</p>
          <button disabled={disabled} onClick={() => void run(signIn)}>Sign in</button>
        </section>
      )}
      {inProgress !== InteractionStatus.None && <p role="status">Initializing or authenticating...</p>}
      {error && <p role="alert">{error}</p>}
      {account && (
        <>
          <workiq-chat
            key={`chat:${account.homeAccountId}`}
            accountId={account.homeAccountId}
            getAccessToken={() => acquireResourceToken(instance, account, 'workiq', config.dataverseOrigin)}
          />
          <ContactSearch
            key={`contact:${account.homeAccountId}`}
            config={config}
            getAccessToken={() => acquireResourceToken(instance, account, 'dataverse', config.dataverseOrigin)}
          />
        </>
      )}
    </main>
  )
}

function ContactSearch({ config, getAccessToken }: { config: DemoConfig; getAccessToken: () => Promise<string> }) {
  const [draft, setDraft] = useState('')
  const [search, setSearch] = useState({ value: '', sequence: 0 })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (draft.length > 0) setSearch((previous) => ({ value: draft, sequence: previous.sequence + 1 }))
  }

  return (
    <section className="contact-search" aria-label="Search for a contact">
      <form onSubmit={submit}>
        <label htmlFor="contact-key">Contact key</label>
        <input id="contact-key" value={draft} onChange={(event) => setDraft(event.target.value)} />
        <button type="submit" disabled={draft.length === 0}>Search</button>
      </form>
      <dataverse-contact-lookup
        key={search.sequence}
        environmentUrl={config.dataverseOrigin}
        keyColumn={config.contactKeyColumn}
        keyValue={search.value}
        getAccessToken={getAccessToken}
      />
    </section>
  )
}

export default App
