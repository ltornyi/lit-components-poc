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
  assert.fail('Timed out waiting for the lookup');
}

function createLookup(keyValue) {
  const element = document.createElement('dataverse-contact-lookup');
  element.environmentUrl = 'https://example.crm.dynamics.com';
  element.keyColumn = 'example_externalid';
  element.keyValue = keyValue;
  element.getAccessToken = async () => 'dataverse-token';
  document.body.append(element);
  return element;
}

test('finds a contact using the escaped alternate-key value', async (t) => {
  const previousFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, options) => {
    requests.push({ url: new URL(url), options });
    return Response.json({ value: [{
      fullname: 'Example Person',
      emailaddress1: 'person@example.com',
      telephone1: '555-0100',
    }] });
  };
  t.after(() => { globalThis.fetch = previousFetch; document.body.replaceChildren(); });

  const element = createLookup("A'B&/C");
  await waitFor(element, () => element.shadowRoot.querySelector('dl'));
  assert.equal(requests[0].url.origin, 'https://example.crm.dynamics.com');
  assert.equal(requests[0].url.pathname, '/api/data/v9.2/contacts');
  assert.equal(requests[0].url.searchParams.get('$filter'), "example_externalid eq 'A''B&/C'");
  assert.equal(requests[0].url.searchParams.get('$select'), 'fullname,emailaddress1,telephone1');
  assert.equal(requests.length, 1);
  assert.equal(requests[0].options.headers.Authorization, 'Bearer dataverse-token');
  assert.deepEqual([...element.shadowRoot.querySelectorAll('dd')].map((node) => node.textContent), [
    'Example Person', 'person@example.com', '555-0100',
  ]);
});

test('shows missing contact fields as not provided', async (t) => {
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json({ value: [{ fullname: 'Example Person', telephone1: null }] });
  t.after(() => { globalThis.fetch = previousFetch; document.body.replaceChildren(); });

  const element = createLookup('missing-fields');
  await waitFor(element, () => element.shadowRoot.querySelector('dl'));
  assert.deepEqual([...element.shadowRoot.querySelectorAll('dd')].map((node) => node.textContent), [
    'Example Person', 'Not provided', 'Not provided',
  ]);
});

test('shows contact not found for an empty result', async (t) => {
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json({ value: [] });
  t.after(() => { globalThis.fetch = previousFetch; document.body.replaceChildren(); });

  const element = createLookup('missing');
  await waitFor(element, () => element.shadowRoot.querySelector('[role=status]')?.textContent === 'contact not found');
  assert.equal(element.shadowRoot.querySelector('dl'), null);
});

test('reports API errors instead of treating them as missing contacts', async (t) => {
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('Access denied', { status: 403 });
  t.after(() => { globalThis.fetch = previousFetch; document.body.replaceChildren(); });

  const element = createLookup('blocked');
  await waitFor(element, () => element.shadowRoot.querySelector('[role=alert]'));
  assert.match(element.shadowRoot.querySelector('[role=alert]').textContent, /403.*Access denied/);
});

test('ignores a previous lookup response when the key changes', async (t) => {
  const previousFetch = globalThis.fetch;
  let resolveFirst;
  let firstStarted = false;
  globalThis.fetch = async (url) => {
    if (new URL(url).searchParams.get('$filter').includes("'first'")) {
      firstStarted = true;
      return new Promise((resolve) => { resolveFirst = resolve; });
    }
    return Response.json({ value: [{ fullname: 'Second' }] });
  };
  t.after(() => { globalThis.fetch = previousFetch; document.body.replaceChildren(); });

  const element = createLookup('first');
  await waitFor(element, () => firstStarted);
  element.keyValue = 'second';
  await waitFor(element, () => element.shadowRoot.querySelector('dd')?.textContent === 'Second');
  resolveFirst(Response.json({ value: [{ fullname: 'First' }] }));
  await new Promise((resolve) => setTimeout(resolve, 10));
  await element.updateComplete;
  assert.equal(element.shadowRoot.querySelector('dd').textContent, 'Second');
});
