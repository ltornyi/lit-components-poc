# Work IQ chat

The `workiq-chat` Lit element creates a Work IQ conversation and sends prompts
to the Work IQ beta API. The host manages authentication and provides a stable
account ID and an asynchronous Work IQ access-token provider as JavaScript
properties; the component does not sign in or acquire tokens itself.

After importing the package, a host can configure the element as follows:

```js
import '@lit-components-poc/components';

const chat = document.createElement('workiq-chat');
chat.accountId = account.homeAccountId;
chat.getAccessToken = () => getWorkIqAccessToken(account);
document.body.append(chat);
```

`account` and `getWorkIqAccessToken` are provided by the host. The token must
be for the Work IQ resource with the `WorkIQAgent.Ask` delegated permission.
The playground obtains it through MSAL using the signed-in account.

The component saves the conversation ID in browser local storage using the
account ID. It does not restore messages on reload or provide a way to replace
a saved conversation. It assumes
messages alternate between user and assistant and restores the prompt after
send errors, even when the outcome may be uncertain.

To try it, follow [playground setup](playground-setup.md), sign in, create a
chat, and send a prompt. Work IQ calls can incur usage-based charges. Run the
library's `npm test` for component tests with mocked API responses.
