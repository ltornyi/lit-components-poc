# lit-components-poc

A proof of concept for a Lit component library with a Work IQ chat and a
Dataverse contact lookup, consumed by a separate demo app through a local
Verdaccio registry. The host manages authentication using one Entra app
registration and separate access tokens for the two APIs.

## Setup overview

1. [Configure the Entra app registration](docs/entra-app-registration.md),
   delegated permissions, consent, and Dataverse access.
2. [Set up the Lit component library](docs/lit-library-setup.md).
3. [Run the local React and TypeScript playground](docs/playground-setup.md)
   using library source.
4. Configure playground MSAL authentication and acquire separate API tokens.
5. Test the components against the real APIs: [Work IQ chat](docs/workiq-chat.md)
   and [Dataverse contact lookup](docs/dataverse-contact-lookup.md).
6. [Set up local Verdaccio](docs/verdaccio-setup.md) and
   [publish the library](docs/library-publishing.md), then install it in a
   separate demo app.
7. Verify the published package against both APIs and document the workflow.

The playground supports sign-in and both components; the separate demo app will
be added in a later step.
