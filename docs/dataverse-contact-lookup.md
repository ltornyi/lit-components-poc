# Dataverse contact lookup

The `dataverse-contact-lookup` Lit element accepts a contact's text
alternate-key value as a JavaScript property. It looks up the contact in
Dataverse and displays its full name, primary email address (`emailaddress1`)
and primary telephone number (`telephone1`). An empty result displays
`contact not found`; errors are shown separately. Missing contact fields are
shown as `Not provided`.

The host provides the Dataverse environment origin, the logical name of the
contact column, the key value, and an asynchronous Dataverse access-token
provider. The column must be part of an active, single-column alternate key.
The host handles authentication and provides a token for the Dataverse
environment. For example:

```js
import '@lit-components-poc/components';

const lookup = document.createElement('dataverse-contact-lookup');
lookup.environmentUrl = 'https://<organization>.crm.dynamics.com';
lookup.keyColumn = '<contact-alternate-key-column>';
lookup.getAccessToken = () => getDataverseAccessToken(account);
lookup.keyValue = '<contact-key-value>';
document.body.append(lookup);
```

`account` and `getDataverseAccessToken` are provided by the host. Changing
`keyValue` starts a new lookup; an empty value clears the result. The host can
provide an input field or other UI to set the property. The playground includes
a field and Search button.

The component queries the Dataverse Web API with an exact OData filter on the
key column. This supports text values containing characters that Dataverse
does not support in alternate-key URL paths. The signed-in user needs
permission to read the contact.
