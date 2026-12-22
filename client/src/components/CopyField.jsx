import { useId, useRef, useState } from 'react';

export default function CopyField({ label, hint, value, primary = false }) {
  const id = useId();
  const input = useRef(null);
  const [message, setMessage] = useState('');

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setMessage('Copied');
    } catch {
      input.current.select();
      setMessage('Press Ctrl+C to copy');
    }
  }

  return (
    <div className="copy-field">
      <label htmlFor={id}>{label}</label>
      <p className="hint" id={`${id}-hint`}>{hint}</p>
      <div className="copy-row">
        <input
          ref={input}
          id={id}
          value={value}
          readOnly
          aria-describedby={`${id}-hint`}
          onFocus={(event) => event.target.select()}
        />
        <button type="button" className={primary ? 'button' : 'button quiet'} onClick={copy}>
          Copy link
        </button>
      </div>
      <p className="copy-message" role="status">{message}</p>
    </div>
  );
}
