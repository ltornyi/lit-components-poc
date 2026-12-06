# Registry-installed demo

The demo is a separate React app that installs `@lit-components-poc/components`
from local Verdaccio. Unlike the [playground](playground-setup.md), it does not
import the library's source.

## Prerequisites

- Node.js 22 and npm.
- A running [Verdaccio registry](verdaccio-setup.md) with the version in
  `demo/package-lock.json` already [published](library-publishing.md).
- The [Entra app registration](entra-app-registration.md), permissions,
  Dataverse access, and SPA redirect URI
  `http://localhost:5173/redirect.html`.

## Install and configure

From the repository root:

```bash
npm ci --prefix demo
cp demo/.env.example demo/.env.local
```

Set the four values in `demo/.env.local`: the Entra client ID and tenant ID,
the HTTPS Dataverse environment origin, and the contact alternate-key column
logical name. These are the same values used by the playground. For example,
the Dataverse URL has the form `https://<organization>.crm.dynamics.com`,
with no API path. The file is ignored by Git. Vite exposes `VITE_` values to
the browser, so do not put secrets or access tokens in it.

## How registry routing works

The demo's `package.json` declares the component library as a normal npm
dependency, with a version range rather than a local file path:

```json
"@lit-components-poc/components": "^0.1.0"
```

The routing is configured separately in `demo/.npmrc`:

```ini
@lit-components-poc:registry=http://127.0.0.1:4873/
```

This sends **all packages in the `@lit-components-poc` scope**, including the
component library, to local Verdaccio. Other scopes and unscoped packages use
the default npm registry, normally `https://registry.npmjs.org/` unless npm
configuration overrides it. Thus the demo installs the published library,
not the local source, while dependencies such as React and MSAL come from the
default registry.

The lockfile records the exact installed versions and resolved tarball URLs;
`npm ci` uses the lockfile. To check the component version and its locked URL:

```bash
npm ls --prefix demo @lit-components-poc/components
node -e "const p = require('./demo/package-lock.json').packages['node_modules/@lit-components-poc/components']; console.log(p.version, p.resolved)"
```

The URL should point to `http://127.0.0.1:4873/`.

## Run and verify

```bash
npm run lint --prefix demo
npm test --prefix demo
npm run build --prefix demo
npm run dev --prefix demo
```

Open [http://localhost:5173/](http://localhost:5173/). The playground and demo
both require port 5173 for the registered redirect URI; stop one before
starting the other. Allow popups and sign in. The host requests separate Work
IQ and Dataverse tokens silently, with a popup if interaction is required.

1. Create a Work IQ chat and send a prompt. These are real API calls and may
   incur usage-based charges.
2. Search with an existing contact key and verify the full name, email and
   telephone number.
3. Search with a nonexistent key and verify **Contact not found**.
4. Sign out and stop the development server with Ctrl+C.

Use appropriate test data and do not share access tokens.

## Update the published dependency

After publishing a new version, install that version explicitly, replacing
`0.1.1` below with the version you published:

```bash
npm install --prefix demo @lit-components-poc/components@0.1.1
npm ls --prefix demo @lit-components-poc/components
npm test --prefix demo
npm run build --prefix demo
```

Review the changed manifest and lockfile, then repeat the live checks above.
Publishing a new library version does not update the demo automatically.
