# Entra app registration

The demo is intended to use a single-tenant Microsoft Entra app registration
as a single-page application (SPA). The host will manage authentication; the
component library will not contain a client secret.

The steps below create the registration, configure delegated API permissions,
and describe how to grant consent and verify Dataverse access.

## Prerequisites

- [Azure CLI](https://learn.microsoft.com/cli/azure/install-azure-cli) installed.
- A Microsoft Entra tenant and an account permitted to register applications
  and read app registrations in that tenant.

## 1. Sign in

Replace `<tenant-id>` with the ID of the tenant where the application should
be registered:

```bash
az login --tenant <tenant-id> --scope https://graph.microsoft.com//.default
az account show --query '{tenantId:tenantId}' -o json
```

Confirm that the displayed tenant ID is the intended tenant. Complete any
interactive authentication or multifactor authentication prompts. If Microsoft
Graph later reports that authentication has expired, repeat the sign-in.

## 2. Check for an existing registration

```bash
az ad app list --display-name 'Lit Components PoC' \
  --query '[].{displayName:displayName,appId:appId}' -o json
```

If a suitable registration already exists, inspect it before proceeding rather
than creating a duplicate. Application display names are not unique.

## 3. Create the SPA registration

The following command creates a single-tenant registration with the local
playground's redirect bridge URI. It uses Microsoft Graph because the Azure CLI app
creation command does not expose the SPA redirect URI setting directly.

```bash
az rest --method post \
  --url https://graph.microsoft.com/v1.0/applications \
  --headers Content-Type=application/json \
  --body '{"displayName":"Lit Components PoC","signInAudience":"AzureADMyOrg","spa":{"redirectUris":["http://localhost:5173/redirect.html"]}}' \
  --query '{displayName:displayName,appId:appId,signInAudience:signInAudience,spa:spa,requiredResourceAccess:requiredResourceAccess}' \
  -o json
```

Save the returned `appId` (the application/client ID) for the playground
configuration. If another host uses a different redirect URI, add its exact
URI to the registration's SPA platform configuration.

## 4. Verify the registration

Replace `<client-id>` with the returned `appId`:

```bash
az ad app show --id <client-id> \
  --query '{displayName:displayName,appId:appId,signInAudience:signInAudience,spa:spa,requiredResourceAccess:requiredResourceAccess}' \
  -o json
```

Check that `signInAudience` is `AzureADMyOrg`, the SPA redirect URIs include
`http://localhost:5173/redirect.html`, and
`requiredResourceAccess` is empty before adding the permissions below. If you
created the registration before the bridge URI was added, add
`http://localhost:5173/redirect.html` under **Authentication** > **Single-page
application** in the Azure portal, preserving any existing redirect URIs.
The playground uses `/redirect.html` for both sign-in and sign-out. An
existing root URI (`http://localhost:5173/`) is not required by the current
playground; remove it only if no other application or flow uses it.

## 5. Add delegated API permissions

The tenant must have Work IQ enabled; see
[Enable your tenant for Work IQ](https://learn.microsoft.com/en-us/microsoft-365/copilot/extensibility/work-iq/enable-work-iq).
The Work IQ and Dataverse service principals must be present in the tenant.

Replace `<client-id>` with the registration's application/client ID. The API
and permission IDs below identify Microsoft APIs, not a particular tenant.
These commands add the delegated permissions without granting consent:

```bash
APP_ID="<client-id>"

# Work IQ: WorkIQAgent.Ask
az ad app permission add --id "$APP_ID" \
  --api fdcc1f02-fc51-4226-8753-f668596af7f7 \
  --api-permissions 0b1715fd-f4bf-4c63-b16d-5be31f9847c2=Scope

# Dataverse: user_impersonation
az ad app permission add --id "$APP_ID" \
  --api 00000007-0000-0000-c000-000000000000 \
  --api-permissions 78ce3f0f-a1ce-49c2-8cde-64b5c0896db4=Scope
```

Verify the registration:

```bash
az ad app show --id "$APP_ID" \
  --query '{appId:appId,requiredResourceAccess:requiredResourceAccess}' -o json
```

The result should contain each API ID above with its corresponding permission
ID and `type` set to `Scope`. This verifies the requested permissions, not
consent. Work IQ's `WorkIQAgent.Ask` requires administrator consent; Dataverse
consent is subject to tenant policy. The signed-in user also needs appropriate
Dataverse access. Configure and verify consent separately before attempting
live API calls.

## 6. Grant and verify consent

**WorkIQAgent.Ask** requires administrator consent. **Dataverse
user_impersonation** can be consented to by the user if the tenant's
[user consent policy](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-user-consent)
allows it; otherwise, administrator consent is required. Apps that require
user assignment also require administrator consent.

The Azure portal's **Grant admin consent** action grants tenant-wide consent
for the requested permissions, potentially including both permissions:

1. Sign in to the [Azure portal](https://portal.azure.com/) with an account
   authorized to grant tenant-wide administrator consent.
2. Open **Microsoft Entra ID** > **App registrations**, and select the app
   registration created above.
3. Under **API permissions**, confirm that **WorkIQAgent.Ask** and
   **Dataverse user_impersonation** are listed as delegated permissions.
4. Select **Grant admin consent**, review all requested permissions, and
   confirm only if tenant-wide consent for those permissions is appropriate.
   This grants consent on behalf of the tenant, not just the test user.
5. Check the **Status** column to confirm consent was granted.

If tenant-wide consent for Dataverse is not appropriate, ask an administrator
to grant consent specifically for Work IQ rather than using the all-permissions
action above. The test user can then consent to Dataverse when prompted, if
tenant policy permits. Verify that consent is effective for each resource
before using the corresponding component.

## 7. Verify Dataverse access

1. In the [Power Platform admin center](https://admin.powerplatform.microsoft.com/),
   select the Dataverse environment.
2. Under **Settings** > **Users + permissions** > **Users**, check that the
   test user is enabled and review their assigned security roles.
3. Confirm that the roles grant read access to contacts at a scope that
   includes the test record. Record ownership, sharing, and business-unit
   scope can affect access.

Consent allows the app to act on behalf of the user; it does not give the user
additional Dataverse record privileges.
