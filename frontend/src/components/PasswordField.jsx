import { useId, useState } from 'react';

export default function PasswordField({ label, required = true, className = '', ...inputProps }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const action = `${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`;
  return <div className={`nd-password-field ${className}`}>
    <label htmlFor={id}>{label}{required ? ' *' : ''}</label>
    <div className="nd-password-control">
      <input {...inputProps} id={id} required={required} type={visible ? 'text' : 'password'} />
      <button type="button" className="nd-password-toggle" aria-label={action} title={action}
        aria-controls={id} onClick={() => setVisible(value => !value)} disabled={inputProps.disabled}>
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          {visible ? <><path d="M3 3l18 18M10.6 10.7a2 2 0 0 0 2.7 2.7M9.8 5.2A11.5 11.5 0 0 1 12 5c5 0 8.5 4.1 10 7a15 15 0 0 1-3.1 4.1M6.2 6.2A15 15 0 0 0 2 12c1.5 2.9 5 7 10 7a10.7 10.7 0 0 0 3.7-.7" /></> : <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>}
        </svg>
      </button>
    </div>
  </div>;
}
