# lit-components-poc

A proof of concept for a Lit component library with a Work IQ chat and a
Dataverse contact lookup, consumed by a separate demo app through a local
Verdaccio registry. The host manages authentication using one Entra app
registration and separate access tokens for the two APIs.

## Setup overview

1. [Configure the Entra app registration](docs/entra-app-registration.md),
   delegated permissions, consent, and Dataverse access.
2. Build the Lit component library.
3. Publish the library to a local Verdaccio registry and install it in the demo.
4. Configure host authentication and verify both components end to end.

The library and demo are planned; their setup instructions will be added as
they are implemented.
