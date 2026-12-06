import {
  BrowserCacheLocation,
  InteractionRequiredAuthError,
  PublicClientApplication,
  type AccountInfo,
  type IPublicClientApplication,
} from '@azure/msal-browser'

export type Resource = 'workiq' | 'dataverse'

export function readConfig() {
  const clientId = import.meta.env.VITE_ENTRA_CLIENT_ID?.trim()
  const tenantId = import.meta.env.VITE_ENTRA_TENANT_ID?.trim()
  const dataverseUrl = import.meta.env.VITE_DATAVERSE_URL?.trim()

  if (!clientId || !tenantId || !dataverseUrl) {
    throw new Error(
      'Set VITE_ENTRA_CLIENT_ID, VITE_ENTRA_TENANT_ID, and VITE_DATAVERSE_URL in playground/.env.local.',
    )
  }

  let url: URL
  try {
    url = new URL(dataverseUrl)
  } catch {
    throw new Error('VITE_DATAVERSE_URL must be a valid HTTPS environment URL.')
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('VITE_DATAVERSE_URL must be an HTTPS origin without a path, query, or credentials.')
  }

  return {
    clientId,
    tenantId,
    dataverseOrigin: url.origin,
    contactKeyColumn: import.meta.env.VITE_DATAVERSE_CONTACT_KEY?.trim() ?? '',
  }
}

export type PlaygroundConfig = ReturnType<typeof readConfig>

export function createMsalInstance(config: PlaygroundConfig) {
  const redirectUri = `${window.location.origin}/redirect.html`
  return new PublicClientApplication({
    auth: {
      clientId: config.clientId,
      authority: `https://login.microsoftonline.com/${config.tenantId}`,
      redirectUri,
      postLogoutRedirectUri: redirectUri,
    },
    cache: { cacheLocation: BrowserCacheLocation.SessionStorage },
  })
}

export async function acquireResourceToken(
  instance: Pick<IPublicClientApplication, 'acquireTokenSilent' | 'acquireTokenPopup'>,
  account: AccountInfo,
  resource: Resource,
  dataverseOrigin: string,
): Promise<string> {
  const request = {
    account,
    scopes: [
      resource === 'workiq'
        ? 'api://workiq.svc.cloud.microsoft/WorkIQAgent.Ask'
        : `${dataverseOrigin}/user_impersonation`,
    ],
  }
  try {
    return (await instance.acquireTokenSilent(request)).accessToken
  } catch (error) {
    if (!(error instanceof InteractionRequiredAuthError)) throw error
    return (await instance.acquireTokenPopup(request)).accessToken
  }
}
