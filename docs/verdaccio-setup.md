# Local Verdaccio registry

The local registry runs in Docker Compose and listens only on
`http://127.0.0.1:4873`. Its named Docker volume stores packages, registry
tokens and account data across container restarts. The PoC package scope is
local to Verdaccio; other packages can be fetched through the npmjs uplink.
Publishing requires a Verdaccio account.

## 1. Check Docker

Install Docker with the Compose plugin and start the Docker daemon. Verify
both are available:

```bash
docker version
docker compose version
```

`docker version` should show both client and server versions. If it cannot
connect to the daemon, start Docker Desktop or your Docker daemon.

## 2. Review the configuration

From the repository root, validate the Compose configuration:

```bash
docker compose config --quiet
```

The repository's `compose.yaml` specifies the official
`verdaccio/verdaccio:6.10.3` image, maps port 4873 to loopback only, mounts
`verdaccio/config.yaml` read-only, and creates a named volume for registry
storage. The Verdaccio configuration keeps `@lit-components-poc/*` local and
uses the npmjs uplink for other packages.

## 3. Start the registry

Run this from the repository root:

```bash
docker compose up -d --wait --wait-timeout 120
```

On the first run, Compose automatically pulls the specified image if it is
not already present, creates a Compose network and the named storage volume,
and starts the container. `--wait` waits for the configured health check; no
separate image-pull command is required.

## 4. Verify the registry

```bash
docker compose ps
curl --fail http://127.0.0.1:4873/-/ping
npm ping --registry http://127.0.0.1:4873/
```

The container should be running and healthy, and both ping commands should
succeed. If startup fails, inspect the logs:

```bash
docker compose logs verdaccio
```

## 5. Create a local registry account

With npm 10 or 11, run these commands from the repository root in an
interactive terminal:

```bash
touch .verdaccio.npmrc.local
chmod 600 .verdaccio.npmrc.local
npm adduser --registry http://127.0.0.1:4873/ --auth-type=legacy \
  --userconfig "$PWD/.verdaccio.npmrc.local"
npm login --registry http://127.0.0.1:4873/ --auth-type=legacy \
  --userconfig "$PWD/.verdaccio.npmrc.local"
npm whoami --registry http://127.0.0.1:4873/ \
  --userconfig "$PWD/.verdaccio.npmrc.local"
```

Choose a username and a password used only for this local registry, and enter
them at the prompts. `npm whoami` should print the username. For an existing
registry account, skip `npm adduser` and use `npm login`. npm 12 no longer
supports `npm adduser`.

The local npm configuration contains an authentication token. It is ignored
by Git; do not share or commit it. The commands target Verdaccio explicitly
and do not change the default npm registry.

## 6. Publish the library

Follow the [library publishing guide](library-publishing.md) to test, version,
publish and verify the package.

## Stop the registry

```bash
docker compose down
```

This removes the container and Compose network but keeps the named storage
volume. Do not remove the volume unless you intend to delete its stored data.

This is a local development registry, not a production deployment. It uses
HTTP on loopback; do not expose it to a network or reuse important passwords.
Installing the library in the separate demo app will be covered next.
