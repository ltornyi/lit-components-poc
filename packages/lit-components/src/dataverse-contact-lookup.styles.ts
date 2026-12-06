import { css } from 'lit';

export const dataverseContactLookupStyles = css`
  :host { display: block; font: 14px/1.5 system-ui, sans-serif; color: #202124; }
  section { margin-top: 1.5rem; padding: 1rem; border: 1px solid #cbd5e1; border-radius: 1rem; background: #fff; }
  h2 { margin: 0; font-size: 1rem; }
  dl { display: grid; grid-template-columns: max-content 1fr; gap: 0.5rem 1rem; }
  dt { font-weight: 600; }
  dd { margin: 0; overflow-wrap: anywhere; }
  .error { color: #a00000; }
`;
