# Lit library setup

The library is in `packages/lit-components`. It is an ES module package built
with TypeScript and includes Lit as a runtime dependency. It currently exports
the [Work IQ chat](workiq-chat.md) and
[Dataverse contact lookup](dataverse-contact-lookup.md) components.

## Prerequisites

- Node.js 22 and npm. The setup was verified with Node.js 22.

For example, if Node.js 22 is installed with Homebrew but is not on your PATH,
use it for the current shell:

```bash
export PATH="$(brew --prefix node@22)/bin:$PATH"
node --version
```

## Install and build

From the repository root:

```bash
cd packages/lit-components
npm ci
npm run typecheck
npm test
npm run build
```

TypeScript writes JavaScript and declarations to `dist/`. The package exports
`dist/index.js` and `dist/index.d.ts`; it does not bundle Lit.

## Check the package

```bash
npm pack --dry-run
```

This builds the library and lists the files that would be published, without
publishing or creating a tarball. The package should contain the built entry
point, its declaration, the package manifest, and the license. See the
[publishing guide](library-publishing.md) for versioning and Verdaccio
publication. The separate demo app will be covered in a later step.
