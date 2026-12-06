import { html, LitElement, nothing, type PropertyValues } from 'lit';
import { dataverseContactLookupStyles } from './dataverse-contact-lookup.styles.js';

type Contact = {
  fullName: string | null;
  email: string | null;
  telephone: string | null;
};

type LookupStatus = 'idle' | 'loading' | 'found' | 'not-found' | 'error';

export class DataverseContactLookup extends LitElement {
  static properties = {
    environmentUrl: { attribute: false },
    keyColumn: { attribute: false },
    keyValue: { attribute: false },
    getAccessToken: { attribute: false },
    status: { state: true },
    contact: { state: true },
    errorMessage: { state: true },
  };

  static styles = dataverseContactLookupStyles;

  declare environmentUrl: string;
  declare keyColumn: string;
  declare keyValue: string;
  declare getAccessToken: (() => Promise<string>) | undefined;
  private declare status: LookupStatus;
  private declare contact: Contact | null;
  private declare errorMessage: string | null;
  private requestId = 0;
  private abortController: AbortController | undefined;

  constructor() {
    super();
    this.environmentUrl = '';
    this.keyColumn = '';
    this.keyValue = '';
    this.getAccessToken = undefined;
    this.status = 'idle';
    this.contact = null;
    this.errorMessage = null;
  }

  protected updated(changed: PropertyValues<this>): void {
    if (changed.has('keyValue') || changed.has('keyColumn') || changed.has('environmentUrl')) {
      this.startLookup();
    }
  }

  connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) this.startLookup();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.requestId++;
    this.abortController?.abort();
  }

  private startLookup(): void {
    this.abortController?.abort();
    const requestId = ++this.requestId;
    this.contact = null;
    this.errorMessage = null;
    if (!this.keyValue) {
      this.status = 'idle';
    } else {
      this.abortController = new AbortController();
      void this.lookup(requestId, this.abortController.signal);
    }
  }

  private async lookup(requestId: number, signal: AbortSignal): Promise<void> {
    this.status = 'loading';
    try {
      const url = createLookupUrl(this.environmentUrl, this.keyColumn, this.keyValue);
      if (!this.getAccessToken) throw new Error('The host must provide a Dataverse access token provider.');
      const token = await this.getAccessToken();
      if (requestId !== this.requestId) return;
      const headers = {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
        'OData-MaxVersion': '4.0',
        'OData-Version': '4.0',
      };
      const response = await fetch(url.href, { headers, signal });
      if (requestId !== this.requestId) return;
      if (!response.ok) {
        const details = await response.text();
        throw new Error(`Dataverse contact lookup failed (${response.status})${details ? `: ${details}` : '.'}`);
      }
      const result: unknown = await response.json();
      if (requestId !== this.requestId) return;
      this.contact = readContact(result);
      this.status = this.contact ? 'found' : 'not-found';
    } catch (error) {
      if (requestId !== this.requestId) return;
      this.status = 'error';
      this.errorMessage = error instanceof Error ? error.message : 'An unexpected Dataverse error occurred.';
    }
  }

  protected render() {
    return html`
      <section aria-labelledby="contact-lookup-heading">
        <h2 id="contact-lookup-heading">Dataverse contact lookup</h2>
        ${this.status === 'idle' ? html`<p>Enter a contact key to search.</p>` : nothing}
        ${this.status === 'loading' ? html`<p role="status">Searching for contact...</p>` : nothing}
        ${this.status === 'not-found' ? html`<p role="status">contact not found</p>` : nothing}
        ${this.status === 'error' ? html`<p class="error" role="alert">${this.errorMessage}</p>` : nothing}
        ${this.status === 'found' && this.contact ? html`
          <dl>
            <dt>Full name</dt><dd>${this.contact.fullName ?? 'Not provided'}</dd>
            <dt>Email address</dt><dd>${this.contact.email ?? 'Not provided'}</dd>
            <dt>Telephone</dt><dd>${this.contact.telephone ?? 'Not provided'}</dd>
          </dl>
        ` : nothing}
      </section>
    `;
  }
}

function createLookupUrl(environmentUrl: string, keyColumn: string, keyValue: string): URL {
  let origin: URL;
  try {
    origin = new URL(environmentUrl);
  } catch {
    throw new Error('The host must provide a valid HTTPS Dataverse environment URL.');
  }
  if (origin.protocol !== 'https:' || origin.username || origin.password || origin.pathname !== '/' || origin.search || origin.hash) {
    throw new Error('The Dataverse environment URL must be an HTTPS origin without a path, query, or credentials.');
  }
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(keyColumn)) {
    throw new Error('The host must provide a valid contact alternate-key column name.');
  }
  const url = new URL('/api/data/v9.2/contacts', origin);
  url.searchParams.set('$select', 'fullname,emailaddress1,telephone1');
  url.searchParams.set('$filter', `${keyColumn} eq '${keyValue.replace(/'/g, "''")}'`);
  url.searchParams.set('$top', '2');
  return url;
}

function readContact(result: unknown): Contact | null {
  if (typeof result !== 'object' || result === null || !('value' in result) || !Array.isArray(result.value)) {
    throw new Error('Dataverse returned an invalid contact lookup response.');
  }
  if (result.value.length === 0) return null;
  if (result.value.length !== 1) throw new Error('Dataverse returned more than one contact for this key.');
  const contact: unknown = result.value[0];
  if (typeof contact !== 'object' || contact === null || Array.isArray(contact)) {
    throw new Error('Dataverse returned an invalid contact.');
  }
  const record = contact as Record<string, unknown>;
  return {
    fullName: readOptionalString(record.fullname),
    email: readOptionalString(record.emailaddress1),
    telephone: readOptionalString(record.telephone1),
  };
}

function readOptionalString(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') throw new Error('Dataverse returned an invalid contact field.');
  return value;
}

customElements.define('dataverse-contact-lookup', DataverseContactLookup);

declare global {
  interface HTMLElementTagNameMap {
    'dataverse-contact-lookup': DataverseContactLookup;
  }
}
