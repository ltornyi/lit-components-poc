import { html, LitElement, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { workIqChatStyles } from './workiq-chat.styles.js';

const conversationsUrl = 'https://workiq.svc.cloud.microsoft/rest/beta/conversations';

type ChatReference = {
  key: string;
  targetLink: string;
  isCitedInResponse: boolean;
};

type ChatMessage = {
  id: string;
  text: string;
  createdDateTime: string | null;
  references: ChatReference[];
};

export class WorkIqChat extends LitElement {
  static properties = {
    accountId: { attribute: false },
    getAccessToken: { attribute: false },
    isLoading: { state: true },
    isCreating: { state: true },
    isSending: { state: true },
    conversationId: { state: true },
    prompt: { state: true },
    messages: { state: true },
    pendingPrompt: { state: true },
    errorMessage: { state: true },
  };

  declare accountId: string;
  declare getAccessToken: (() => Promise<string>) | undefined;
  private declare isLoading: boolean;
  private declare isCreating: boolean;
  private declare isSending: boolean;
  private declare conversationId: string | null;
  private declare prompt: string;
  private declare messages: ChatMessage[];
  private declare pendingPrompt: string | null;
  private declare errorMessage: string | null;
  private shouldFollowLatest = true;

  static styles = workIqChatStyles;

  constructor() {
    super();
    this.accountId = '';
    this.getAccessToken = undefined;
    this.isLoading = true;
    this.isCreating = false;
    this.isSending = false;
    this.conversationId = null;
    this.prompt = '';
    this.messages = [];
    this.pendingPrompt = null;
    this.errorMessage = null;
  }

  protected willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('accountId') && this.accountId) {
      this.isLoading = true;
      this.conversationId = null;
      this.prompt = '';
      this.messages = [];
      this.pendingPrompt = null;
      this.shouldFollowLatest = true;
      this.errorMessage = null;
      try {
        this.conversationId = window.localStorage.getItem(this.storageKey);
      } catch (error) {
        this.errorMessage = `Couldn't read the saved Work IQ chat: ${getErrorMessage(error)}`;
      } finally {
        this.isLoading = false;
      }
    }
  }

  protected updated(changed: PropertyValues): void {
    if ((changed.has('messages') || changed.has('pendingPrompt') || changed.has('isSending')) && this.shouldFollowLatest) {
      const container = this.renderRoot.querySelector<HTMLElement>('.conversation');
      if (container) container.scrollTop = container.scrollHeight;
    }
  }

  private get storageKey(): string {
    return `workiq.conversation.${this.accountId}`;
  }

  private async token(): Promise<string> {
    if (!this.getAccessToken) throw new Error('The host must provide a Work IQ access token provider.');
    return this.getAccessToken();
  }

  private async createChat(): Promise<void> {
    this.isCreating = true;
    this.errorMessage = null;
    try {
      const accessToken = await this.token();
      const response = await fetch(conversationsUrl, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: '{}',
      });
      if (!response.ok) {
        const details = await response.text();
        throw new Error(`Work IQ couldn't create a chat (${response.status})${details ? `: ${details}` : '.'}`);
      }
      const conversation = await readConversation(response);
      this.conversationId = conversation.id;
      try {
        window.localStorage.setItem(this.storageKey, conversation.id);
      } catch (error) {
        this.errorMessage = `The chat was created, but couldn't be saved in this browser: ${getErrorMessage(error)}`;
      }
    } catch (error) {
      this.errorMessage = getErrorMessage(error);
    } finally {
      this.isCreating = false;
    }
  }

  private async sendPrompt(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    const message = this.prompt.trim();
    if (!this.conversationId || !message || this.isSending) return;
    this.shouldFollowLatest = true;
    this.isSending = true;
    this.pendingPrompt = message;
    this.prompt = '';
    this.errorMessage = null;
    try {
      const accessToken = await this.token();
      const response = await fetch(`${conversationsUrl}/${encodeURIComponent(this.conversationId)}/chat`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: { text: message },
          locationHint: { timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' },
        }),
      });
      if (!response.ok) {
        const details = await response.text();
        throw new Error(`Work IQ couldn't send the message (${response.status})${details ? `: ${details}` : '.'}`);
      }
      const conversation = await readChatConversation(response);
      this.messages = conversation.messages;
      this.pendingPrompt = null;
    } catch (error) {
      this.prompt = message;
      this.pendingPrompt = null;
      this.errorMessage = getErrorMessage(error);
    } finally {
      this.isSending = false;
    }
  }

  private onScroll(event: Event): void {
    const container = event.currentTarget as HTMLElement;
    this.shouldFollowLatest = container.scrollHeight - container.scrollTop - container.clientHeight < 80;
  }

  protected render() {
    if (!this.accountId) {
      return html`<p role="alert">The host must provide an account ID.</p>`;
    }
    return html`
      <section aria-labelledby="workiq-chat-heading">
        <h2 id="workiq-chat-heading">Work IQ chat</h2>
        ${this.isLoading
          ? html`<p role="status">Checking for a saved chat...</p>`
          : this.conversationId
            ? this.renderConversation()
            : html`
                <p>You don't have a saved Work IQ chat yet. Create one to get started.</p>
                <button type="button" ?disabled=${this.isCreating} @click=${this.createChat}>
                  ${this.isCreating ? 'Creating chat...' : 'Create a Work IQ chat'}
                </button>
              `}
        ${this.errorMessage ? html`<p class="error" role="alert">${this.errorMessage}</p>` : nothing}
      </section>
    `;
  }

  private renderConversation() {
    return html`
      <p class="active">Active chat</p>
      <p>Conversation ID</p>
      <p class="id">${this.conversationId}</p>
      <div class="conversation" aria-label="Conversation" aria-live="polite" aria-busy=${this.isSending} @scroll=${this.onScroll}>
        ${this.messages.length === 0 && this.pendingPrompt === null
          ? html`<p class="empty">Ask a question to start this conversation.</p>`
          : this.messages.map((message, index) => renderBubble(message, index % 2 === 0 ? 'user' : 'assistant'))}
        ${this.pendingPrompt !== null
          ? html`
              ${renderBubble({ id: 'pending-user-message', text: this.pendingPrompt, createdDateTime: null, references: [] }, 'user')}
              <p class="status" role="status">Work IQ is responding...</p>
            `
          : nothing}
      </div>
      <form @submit=${this.sendPrompt}>
        <label for="workiq-prompt">Ask Work IQ</label>
        <textarea id="workiq-prompt" placeholder="Ask a question about your work..." .value=${this.prompt}
          ?disabled=${this.isSending} @input=${(event: Event) => { this.prompt = (event.target as HTMLTextAreaElement).value; }}></textarea>
        <button type="submit" ?disabled=${this.isSending || this.prompt.trim().length === 0}>
          ${this.isSending ? 'Sending...' : 'Send prompt'}
        </button>
      </form>
    `;
  }
}

function renderBubble(message: ChatMessage, role: 'user' | 'assistant') {
  const citedReferences = message.references.filter((reference) => reference.isCitedInResponse);
  return html`
    <article class="message ${role}">
      <div class="bubble">
        <p class="role">${role === 'user' ? 'You' : 'Work IQ'}</p>
        <div class="text">${renderMessageText(message.text)}</div>
        ${citedReferences.length > 0
          ? html`<div class="sources"><p>Sources</p><ul>${citedReferences.map((reference) => html`
              <li><a href=${reference.targetLink} rel="noreferrer" target="_blank">${getReferenceLabel(reference.targetLink, reference.key)}</a></li>
            `)}</ul></div>`
          : nothing}
        ${message.createdDateTime ? html`<p class="time">${formatMessageTime(message.createdDateTime)}</p>` : nothing}
      </div>
    </article>
  `;
}

function renderMessageText(text: string): TemplateResult[] {
  return text.split(/\n{2,}/).map((block) => {
    const lines = block.split('\n');
    const heading = lines[0]?.match(/^(#{1,6})\s+(.+)$/);
    if (heading && lines.length === 1) return html`<h4>${renderInlineMarkdown(heading[2]!)}</h4>`;
    if (lines.every((line) => /^[-*]\s+/.test(line))) {
      return html`<ul>${lines.map((line) => html`<li>${renderInlineMarkdown(line.replace(/^[-*]\s+/, ''))}</li>`)}</ul>`;
    }
    return html`<p>${lines.map((line, index) => html`${renderInlineMarkdown(line)}${index < lines.length - 1 ? html`<br />` : nothing}`)}</p>`;
  });
}

function renderInlineMarkdown(text: string): (string | TemplateResult)[] {
  const pattern = /(\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|\*\*([^*]+)\*\*|`([^`]+)`)/g;
  const parts: (string | TemplateResult)[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(pattern)) {
    const index = match.index;
    if (index > lastIndex) parts.push(text.slice(lastIndex, index));
    if (match[2] && match[3]) parts.push(html`<a href=${match[3]} rel="noreferrer" target="_blank">${match[2]}</a>`);
    else if (match[4]) parts.push(html`<strong>${match[4]}</strong>`);
    else if (match[5]) parts.push(html`<code>${match[5]}</code>`);
    lastIndex = index + match[0].length;
  }
  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return parts;
}

async function readConversation(response: Response): Promise<{ id: string }> {
  const result: unknown = await response.json();
  if (typeof result !== 'object' || result === null || !('id' in result) || typeof result.id !== 'string' || !result.id.trim()) {
    throw new Error('Work IQ returned a response without a conversation ID.');
  }
  return { id: result.id };
}

async function readChatConversation(response: Response): Promise<{ messages: ChatMessage[] }> {
  const result: unknown = await response.json();
  if (typeof result !== 'object' || result === null || !('messages' in result) || !Array.isArray(result.messages)) {
    throw new Error('Work IQ returned a response without a message list.');
  }
  return {
    messages: result.messages.map((message: unknown, index: number) => {
      if (typeof message !== 'object' || message === null || !('text' in message) || typeof message.text !== 'string') {
        throw new Error(`Work IQ returned an invalid message at position ${index + 1}.`);
      }
      const record = message as Record<string, unknown>;
      return {
        id: typeof record.id === 'string' && record.id.length > 0 ? record.id : `message-${index}`,
        text: message.text,
        createdDateTime: typeof record.createdDateTime === 'string' ? record.createdDateTime : null,
        references: readReferences(record.references),
      };
    }),
  };
}

function readReferences(value: unknown): ChatReference[] {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return [];
  return Object.entries(value).flatMap(([key, reference]) => {
    if (typeof reference !== 'object' || reference === null || !('targetLink' in reference) || typeof reference.targetLink !== 'string' || !isSafeHttpUrl(reference.targetLink)) return [];
    return [{
      key,
      targetLink: reference.targetLink,
      isCitedInResponse: 'isCitedInResponse' in reference && reference.isCitedInResponse === true,
    }];
  });
}

function isSafeHttpUrl(value: string): boolean {
  try {
    const protocol = new URL(value).protocol;
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

function getReferenceLabel(targetLink: string, fallback: string): string {
  try {
    const url = new URL(targetLink);
    return url.searchParams.get('q') ?? url.hostname ?? fallback;
  } catch {
    return fallback;
  }
}

function formatMessageTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'An unexpected error occurred.';
}

customElements.define('workiq-chat', WorkIqChat);

declare global {
  interface HTMLElementTagNameMap {
    'workiq-chat': WorkIqChat;
  }
}
