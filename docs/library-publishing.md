# Publishing the component library

This guide covers testing and publishing `@lit-components-poc/components` to
the local Verdaccio registry. Run the commands from the repository root unless
otherwise noted.

## Prerequisites

- Node.js 22 and npm.
- A running [local Verdaccio registry and account](verdaccio-setup.md), with
  credentials stored in the ignored `.verdaccio.npmrc.local` file.
- For live checks, the configured [playground](playground-setup.md), delegated
  permissions and a test contact.

## 1. Test locally

Install dependencies and run the library checks:

```bash
npm ci --prefix packages/lit-components
npm run typecheck --prefix packages/lit-components
npm test --prefix packages/lit-components
npm run build --prefix packages/lit-components
```

The automated tests use mocked API responses. To exercise the components
against the real APIs before publishing:

```bash
npm ci --prefix playground
npm run lint --prefix playground
npm test --prefix playground
npm run build --prefix playground
npm run dev --prefix playground
```

Open `http://localhost:5173/`, sign in, and verify chat creation and messaging.
Search for an existing contact and a non-existent key. Use appropriate test
data: Work IQ calls can incur charges. Stop the playground with Ctrl+C.
The playground imports library source, so this check does **not** verify the
published package.

## 2. Choose a version

Check the current library version and the version already published:

```bash
node -p "require('./packages/lit-components/package.json').version"
npm view @lit-components-poc/components version \
  --registry http://127.0.0.1:4873/
```

The `npm view` command reports a not-found error if the package has never
been published to this registry. For the first publication, use the version
in the manifest if it is not already present. For later publications, choose
a new [semantic version](https://semver.org/): typically a patch for fixes, a
minor for backward-compatible features, or a major for breaking changes.
Do not overwrite or remove an existing version to reuse its number.

For example, to increment the patch version:

```bash
cd packages/lit-components
npm version patch --no-git-tag-version
cd ../..
```

Use `minor` or `major` instead of `patch` when appropriate. This updates the
package manifest and lockfile without creating a Git commit or tag. Review and
commit those changes with the release. Consumer apps must select or update to
the new version; publishing does not update an existing installation.

## 3. Inspect the package

```bash
npm pack --dry-run ./packages/lit-components
```

The `prepack` script builds the library. Check that the output includes the
built JavaScript and declarations for both components, the manifest and the
license. The dry run does not publish or write a tarball.

## 4. Publish and verify

Make sure Verdaccio is running and the local account is signed in, then:

```bash
npm publish ./packages/lit-components --registry http://127.0.0.1:4873/ \
  --userconfig "$PWD/.verdaccio.npmrc.local"
npm view @lit-components-poc/components version dist.tarball --json \
  --registry http://127.0.0.1:4873/
```

The `prepack` script builds again during publication. Confirm that the reported
version is the intended one and the tarball URL points to `127.0.0.1:4873`.
You can also open [Verdaccio](http://127.0.0.1:4873/) and search for the
package. The manifest's `publishConfig` targets the local registry, and the
command also specifies it explicitly.

Use the [separate demo](demo-setup.md) to install and verify the published
package. When publishing a new version, update the demo's dependency and
lockfile explicitly as described in that guide.
