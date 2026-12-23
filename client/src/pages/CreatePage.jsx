import { useState } from 'react';
import { createSecret } from '../api/client.js';
import CopyField from '../components/CopyField.jsx';
import Envelope from '../components/Envelope.jsx';
import Heading from '../components/Heading.jsx';
import HowItWorks from '../components/HowItWorks.jsx';
import LockedPreview from '../components/LockedPreview.jsx';
import LockedText from '../components/LockedText.jsx';
import Page from '../components/Page.jsx';
import SizeHint from '../components/SizeHint.jsx';
import { encrypt } from '../lib/crypto.js';
import { formatDate } from '../lib/formatDate.js';

const MAX_BYTES = 10 * 1024;
const EXPIRY_OPTIONS = [
  { value: 'hour', label: '1 hour' },
  { value: 'day', label: '1 day' },
  { value: 'week', label: '1 week' },
];

const sizeOf = (text) => new TextEncoder().encode(text).length;

export default function CreatePage() {
  const [text, setText] = useState('');
  const [expiresIn, setExpiresIn] = useState('day');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;
    if (!text.trim()) return setError('Type or paste a secret first.');
    if (sizeOf(text) > MAX_BYTES) {
      return setError('This secret is too long. The limit is 10 KB of text.');
    }
    if (!window.isSecureContext) {
      return setError('This page is not secure, so it cannot lock your secret. Open it with https://.');
    }

    setSaving(true);
    setError('');
    try {
      const { ciphertext, iv, key } = await encrypt(text);
      const { id, manageToken, expiresAt } = await createSecret({ ciphertext, iv, expiresIn });
      setCreated({
        shareUrl: `${window.location.origin}/s/${id}#${key}`,
        manageUrl: `${window.location.origin}/m#${manageToken}`,
        expiresAt,
        ciphertext,
      });
      setText('');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setSaving(false);
    }
  }

  if (created) return <CreatedLinks {...created} onReset={() => setCreated(null)} />;

  const form = (
    <form onSubmit={handleSubmit} noValidate>
      <label htmlFor="secret">Your secret</label>
      <textarea
        id="secret"
        rows="4"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setError('');
        }}
        placeholder="A password, an API key or a short note"
        autoComplete="off"
        spellCheck="false"
        aria-invalid={Boolean(error)}
        aria-describedby="form-error size-hint"
      />
      <SizeHint used={sizeOf(text)} limit={MAX_BYTES} />

      <fieldset>
        <legend>Link expires after</legend>
        <div className="choices">
          {EXPIRY_OPTIONS.map(({ value, label }) => (
            <label key={value} className="choice">
              <input
                type="radio"
                name="expiresIn"
                value={value}
                checked={expiresIn === value}
                onChange={() => setExpiresIn(value)}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <p className="error" id="form-error" role="alert">{error}</p>
      <button className="button" aria-disabled={saving}>
        {saving ? 'Creating link…' : 'Create link'}
      </button>
    </form>
  );

  const letter = (
    <Envelope state="open" outside={<LockedPreview text={text} />}>
      {form}
    </Envelope>
  );

  return (
    <>
      <title>OpenOnce: share a password through a link that opens once</title>
      <Page picture={letter}>
        <h1>Send a password in an envelope, not a chat</h1>
        <p>
          Passwords and API keys sent by chat stay in the chat. OpenOnce seals them in a link that
          opens once and then erases itself.
        </p>
      </Page>
      <HowItWorks />
    </>
  );
}

function CreatedLinks({ shareUrl, manageUrl, expiresAt, ciphertext, onReset }) {
  const picture = (
    <Envelope state="sealed" outside={<LockedText ciphertext={ciphertext} />} moving />
  );

  return (
    <Page picture={picture}>
      <title>Your link is ready | OpenOnce</title>
      <Heading>Your link is ready</Heading>
      <p>
        It opens once and expires on {formatDate(expiresAt)}. Copy it now, because it cannot be
        shown again.
      </p>
      <CopyField
        primary
        label="Link to send"
        hint="Whoever opens this first sees the secret."
        value={shareUrl}
      />
      <CopyField
        label="Your private link"
        hint="Keep this one. It shows whether the secret was opened and lets you cancel it."
        value={manageUrl}
      />
      <button type="button" className="text-button" onClick={onReset}>Send another secret</button>
    </Page>
  );
}
