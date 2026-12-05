import assert from 'node:assert/strict';
import test from 'node:test';
import { Window } from 'happy-dom';

const window = new Window({ url: 'http://localhost:5173/' });
for (const name of ['document', 'customElements', 'HTMLElement', 'Document', 'CSSStyleSheet', 'ShadowRoot']) {
  globalThis[name] = window[name];
}
globalThis.window = window;
await import('../dist/index.js');

async function waitFor(element, predicate) {
  for (let attempt = 0; attempt < 100; attempt++) {
    await element.updateComplete;
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  assert.fail('Timed out waiting for the component');
}

function createChat() {
  const element = document.createElement('workiq-chat');
  element.accountId = 'test-user';
  element.getAccessToken = async () => 'test-token';
  document.body.append(element);
  return element;
}

test('creates a chat and sends a prompt using the host token provider', async (t) => {
  const previousFetch = globalThis.fetch;
  const requests = [];
  window.localStorage.clear();
  globalThis.fetch = async (url, options) => {
    requests.push({ url, options });
    if (requests.length === 1) return Response.json({ id: 'chat/123' });
    return Response.json({
      messages: [
        { id: '1', text: 'Hello' },
        { id: '2', text: '**Hello back**', references: {
          valid: { targetLink: 'https://example.com/doc', isCitedInResponse: true },
          unsafe: { targetLink: 'javascript:alert(1)', isCitedInResponse: true },
        } },
      ],
    });
  };
  t.after(() => {
    globalThis.fetch = previousFetch;
    document.body.replaceChildren();
    window.localStorage.clear();
  });

  const element = createChat();
  await element.updateComplete;
  element.shadowRoot.querySelector('button').click();
  await waitFor(element, () => element.shadowRoot.querySelector('textarea'));
  assert.equal(window.localStorage.getItem('workiq.conversation.test-user'), 'chat/123');
  assert.equal(requests[0].options.headers.Authorization, 'Bearer test-token');
  assert.equal(requests[0].options.body, '{}');

  const textarea = element.shadowRoot.querySelector('textarea');
  textarea.value = 'Hello';
  textarea.dispatchEvent(new window.Event('input', { bubbles: true }));
  await element.updateComplete;
  element.shadowRoot.querySelector('form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
  await waitFor(element, () => element.shadowRoot.querySelector('.text strong'));

  assert.equal(requests[1].url, 'https://workiq.svc.cloud.microsoft/rest/beta/conversations/chat%2F123/chat');
  assert.equal(requests[1].options.headers.Authorization, 'Bearer test-token');
  const payload = JSON.parse(requests[1].options.body);
  assert.equal(payload.message.text, 'Hello');
  assert.ok(payload.locationHint.timeZone);
  assert.equal(element.shadowRoot.querySelector('.text strong').textContent, 'Hello back');
  const links = element.shadowRoot.querySelectorAll('.sources a');
  assert.equal(links.length, 1);
  assert.equal(links[0].getAttribute('href'), 'https://example.com/doc');
});

test('shows an error and restores the prompt after a failed send', async (t) => {
  const previousFetch = globalThis.fetch;
  window.localStorage.setItem('workiq.conversation.test-user', 'saved-chat');
  globalThis.fetch = async () => new Response('Unavailable', { status: 503 });
  t.after(() => {
    globalThis.fetch = previousFetch;
    document.body.replaceChildren();
    window.localStorage.clear();
  });

  const element = createChat();
  await element.updateComplete;
  const textarea = element.shadowRoot.querySelector('textarea');
  textarea.value = 'Please retry';
  textarea.dispatchEvent(new window.Event('input', { bubbles: true }));
  await element.updateComplete;
  element.shadowRoot.querySelector('form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
  await waitFor(element, () => element.shadowRoot.querySelector('[role=alert]'));

  assert.match(element.shadowRoot.querySelector('[role=alert]').textContent, /503.*Unavailable/);
  assert.equal(element.shadowRoot.querySelector('textarea').value, 'Please retry');
});
