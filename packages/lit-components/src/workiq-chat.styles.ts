import { css } from 'lit';

export const workIqChatStyles = css`
  :host { display: block; color: #e2e8f0; font: 14px/1.5 system-ui, sans-serif; }
  section { margin-top: 1.5rem; padding: 1rem; border: 1px solid #475569; border-radius: 1rem; background: #0f172a; }
  h2 { margin: 0; font-size: 1rem; }
  p { margin: 0.5rem 0; }
  .active { color: #6ee7b7; }
  .id { overflow-wrap: anywhere; font-family: monospace; }
  .conversation { margin-top: 1rem; max-height: min(32rem, 60vh); overflow-y: auto; overscroll-behavior: contain; border: 1px solid #334155; border-radius: 1rem; padding: 0.75rem; background: #020617; }
  .empty { color: #94a3b8; text-align: center; padding: 2rem 0; }
  .message { display: flex; margin: 0.75rem 0; }
  .message.user { justify-content: flex-end; }
  .bubble { max-width: 90%; padding: 0.75rem 1rem; border-radius: 1rem; background: #334155; overflow-wrap: anywhere; }
  .user .bubble { background: #373e73; }
  .role, .time, .status { color: #cbd5e1; font-size: 0.75rem; }
  .role { font-weight: 600; text-transform: uppercase; }
  .time { text-align: right; }
  .status { text-align: right; }
  .sources { border-top: 1px solid #64748b; margin-top: 0.75rem; padding-top: 0.5rem; }
  a { color: #c7d2fe; }
  textarea { box-sizing: border-box; display: block; width: 100%; min-height: 7rem; margin-top: 0.5rem; padding: 0.75rem; resize: vertical; font: inherit; }
  button { margin-top: 0.75rem; padding: 0.7rem 1rem; border: 0; border-radius: 0.5rem; background: #a5b4fc; color: #0f172a; font: inherit; font-weight: 600; cursor: pointer; }
  button:disabled { opacity: 0.6; cursor: not-allowed; }
  .error { color: #fda4af; overflow-wrap: anywhere; }
  .text p { white-space: pre-wrap; }
`;
