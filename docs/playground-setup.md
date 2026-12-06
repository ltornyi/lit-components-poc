# Local playground setup

The playground is a separate React and TypeScript app that imports the library
entry point directly from `packages/lit-components/src`. It does not install
the package from Verdaccio or use the library's `dist` output.

## Prerequisites

- Node.js 22 and npm; see the [library setup](lit-library-setup.md).
- Dependencies installed for both the library and playground.
- An [Entra app registration](entra-app-registration.md) with the SPA
  redirect URI `http://localhost:5173/redirect.html`, delegated permissions,
  and a user with access.

## Configure and run

From the repository root, install both packages and create local configuration:

```bash
cd packages/lit-components
npm ci
cd ../../playground
npm ci
cp .env.example .env.local
```

In `playground/.env.local`, set `VITE_ENTRA_CLIENT_ID`,
`VITE_ENTRA_TENANT_ID`, `VITE_DATAVERSE_URL`, and `VITE_DATAVERSE_CONTACT_KEY`
to the app client ID, tenant ID, HTTPS Dataverse environment origin, and
contact alternate-key column logical name respectively. For example, the
environment URL has the form `https://<organization>.crm.dynamics.com` with
no API path. Do not put secrets or access tokens in this file: Vite exposes
`VITE_` variables to the browser. The local file is ignored by Git.

Start the app from `playground`:

```bash
npm run dev
```

Open [http://localhost:5173/](http://localhost:5173/). Vite loads the library
source directly, so library changes can be developed without publishing.
The server requires port 5173 and fails if it is occupied rather than silently
switching ports; this keeps the origin aligned with the Entra SPA redirect URI.
Stop it with Ctrl+C.

Choose **Sign in**, complete the Microsoft sign-in popup, and use **Check Work
IQ token** and **Check Dataverse token** to request tokens independently. Each
check shows success or an error without displaying the token. These checks
verify token acquisition only, not API access. Popups must be allowed, and
the requested permissions must be consented as described in the registration
guide. MSAL caches authentication state in browser session storage; sign out
when finished. Sign-out also returns to the redirect bridge, so the popup can
close without loading the playground. The host acquires tokens silently first
and requests interactive authentication when required.

After signing in, use the [Work IQ chat](workiq-chat.md) to create a
conversation and send a prompt. These are real API calls and may incur
usage-based charges.

Use **Contact key** and **Search** to test the
[Dataverse contact lookup](dataverse-contact-lookup.md) with an existing key
and a non-existent key. The Dataverse calls use the signed-in user's access.

To check the playground without starting the development server:

```bash
cd playground
npm run lint
npm test
npm run build
```
