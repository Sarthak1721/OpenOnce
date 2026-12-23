import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { getSecretStatus, openSecret } from '../api/client.js';
import Envelope from '../components/Envelope.jsx';
import Heading from '../components/Heading.jsx';
import Page from '../components/Page.jsx';
import { decrypt } from '../lib/crypto.js';

const KEY_PATTERN = /^[\w-]{43}$/;

const UNAVAILABLE = {
  opened: {
    title: 'This secret was already opened',
    advice: 'If it was not you, tell the sender now, so they can change what they shared.',
  },
  cancelled: {
    title: 'The sender cancelled this secret',
    advice: 'Ask them for a new link if you still need it.',
  },
  missing: {
    title: 'This link has expired or does not exist',
    advice: 'Check that you copied the whole link, or ask the sender for a new one.',
  },
  incomplete: {
    title: 'This link is incomplete',
    advice:
      'The part after the # is missing or cut off. Copy the whole link and try again. The secret has not been opened.',
  },
  damaged: {
    title: 'This secret could not be unlocked',
    advice: 'The link was changed on the way, and the secret is now erased. Ask for a new link.',
  },
};

async function findStatus(id) {
  try {
    const { status } = await getSecretStatus(id);
    return status;
  } catch (failure) {
    if (failure.status === 404) return 'missing';
    throw failure;
  }
}

export default function OpenPage() {
  const { id } = useParams();
  const secretKey = useLocation().hash.slice(1);

  // The key prop makes React start again when someone pastes a corrected link in the same tab.
  return <SecretLink key={`${id}#${secretKey}`} id={id} secretKey={secretKey} />;
}

function SecretLink({ id, secretKey }) {
  const complete = KEY_PATTERN.test(secretKey);
  const [status, setStatus] = useState('checking');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    findStatus(id).then(
      (found) => setStatus(found === 'waiting' && !complete ? 'incomplete' : found),
      (failure) => setError(failure.message),
    );
  }, [id, complete]);

  async function reveal() {
    if (opening) return;
    // Opening erases the secret, so first check that this browser is able to unlock it.
    if (!window.isSecureContext) {
      setError('This page is not secure, so the secret has not been opened. Use https:// in the link.');
      return;
    }
    setOpening(true);
    setError('');
    try {
      const locked = await openSecret(id);
      const unlocked = await decrypt({ ...locked, key: secretKey }).catch(() => null);
      setText(unlocked ?? '');
      setStatus(unlocked === null ? 'damaged' : 'revealed');
    } catch (failure) {
      setError(failure.message);
      // 404 or 410: someone else opened it, or it was cancelled or expired in the meantime.
      if (failure.status < 500) findStatus(id).then(setStatus, () => {});
    } finally {
      setOpening(false);
    }
  }

  if (status === 'revealed') return <RevealedSecret text={text} />;

  if (status === 'waiting') {
    return (
      <Page picture={<Envelope state="sealed" />}>
        <title>A secret for you | OpenOnce</title>
        <Heading>Someone sent you a secret</Heading>
        <p>You can open it only once. Be ready to save it before you continue.</p>
        <p className="error" role="alert">{error}</p>
        <button type="button" className="button" onClick={reveal} aria-disabled={opening}>
          {opening ? 'Opening…' : 'Reveal secret'}
        </button>
      </Page>
    );
  }

  if (status === 'checking') {
    return (
      <Page>
        <title>Checking link | OpenOnce</title>
        <p role="status">{error ? '' : 'Checking the link…'}</p>
        <p className="error" role="alert">{error}</p>
        {error && (
          <button type="button" className="button" onClick={() => window.location.reload()}>
            Try again
          </button>
        )}
      </Page>
    );
  }

  const { title, advice } = UNAVAILABLE[status];
  return (
    <Page picture={<Envelope state={status === 'incomplete' ? 'sealed' : 'empty'} />}>
      <title>{`${title} | OpenOnce`}</title>
      <Heading>{title}</Heading>
      <p>{advice}</p>
      <Link to="/" className="button quiet">Send a secret</Link>
    </Page>
  );
}

function RevealedSecret({ text }) {
  const [message, setMessage] = useState('');

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setMessage('Copied');
    } catch {
      setMessage('Select the text and press Ctrl+C to copy');
    }
  }

  const letter = (
    <Envelope state="open" moving>
      <pre className="secret" tabIndex="0" aria-label="Secret text">{text}</pre>
      <button type="button" className="button" onClick={copy}>Copy secret</button>
      <p className="copy-message" role="status">{message}</p>
    </Envelope>
  );

  return (
    <Page picture={letter}>
      <title>Your secret | OpenOnce</title>
      <Heading>Here is your secret</Heading>
      <p>It is now erased from the server. Save it before you close this page.</p>
    </Page>
  );
}
