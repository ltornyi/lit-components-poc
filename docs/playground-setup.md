# Local playground setup

The playground is a separate React and TypeScript app that imports the library
entry point directly from `packages/lit-components/src`. It does not install
the package from Verdaccio or use the library's `dist` output.

## Prerequisites

- Node.js 22 and npm; see the [library setup](lit-library-setup.md).
- Dependencies installed for both the library and playground.

From the repository root:

```bash
cd packages/lit-components
npm ci
cd ../../playground
npm ci
npm run dev
```

Open [http://localhost:5173/](http://localhost:5173/). Vite loads the library
source directly, so library changes can be developed without publishing.
The server requires port 5173 and fails if it is occupied rather than silently
switching ports; this keeps the origin aligned with the Entra SPA redirect URI.
Stop it with Ctrl+C.

To check the playground without starting the development server:

```bash
cd playground
npm run lint
npm run build
```

The library entry point is currently empty. The page is a placeholder until
authentication and the Work IQ and Dataverse components are added. It does not
yet sign in or make API calls.
