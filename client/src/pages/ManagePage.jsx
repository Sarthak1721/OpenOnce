import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { cancelSecret, getManagedSecret } from '../api/client.js';
import Envelope from '../components/Envelope.jsx';
import Heading from '../components/Heading.jsx';
import Page from '../components/Page.jsx';
import { formatDate } from '../lib/formatDate.js';

const TITLES = {
  waiting: 'Not opened yet',
  opened: 'Your secret was opened',
  cancelled: 'You cancelled this secret',
};

// The token sits after the # so that it never appears in a server's access log.
export default function ManagePage() {
  const token = useLocation().hash.slice(1);
  return <ManagedSecret key={token} token={token} />;
}

function ManagedSecret({ token }) {
  const [secret, setSecret] = useState(null);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);

  const [checks, setChecks] = useState(0);

  useEffect(() => {
    let outdated = false;
    getManagedSecret(token)
      .then((result) => {
        if (!outdated) setSecret({ ...result, checkedAt: Date.now() });
      })
      .catch((failure) => {
        if (outdated) return;
        if (failure.status === 404) setMissing(true);
        else setError(failure.message);
      });

    // React runs this before the next check, so a slow old reply cannot replace a newer one.
    return () => {
      outdated = true;
    };
  }, [token, checks]);

  function checkAgain() {
    setError('');
    setChecks((count) => count + 1);
  }

  async function cancel() {
    setConfirming(false);
    setError('');
    try {
      await cancelSecret(token);
    } catch (failure) {
      setError(failure.message);
    }
    setChecks((count) => count + 1);
  }

  if (missing) {
    return (
      <Page picture={<Envelope state="empty" />}>
        <title>Link expired | OpenOnce</title>
        <Heading>This link has expired or does not exist</Heading>
        <p>Expired secrets are deleted, so there is nothing left to manage.</p>
        <Link to="/" className="button">Send a secret</Link>
      </Page>
    );
  }

  if (!secret) {
    return (
      <Page>
        <title>Checking secret | OpenOnce</title>
        <p role="status">{error ? '' : 'Checking the secret…'}</p>
        <p className="error" role="alert">{error}</p>
        {error && <button type="button" className="button" onClick={checkAgain}>Try again</button>}
      </Page>
    );
  }

  const waiting = secret.status === 'waiting';
  return (
    <Page picture={<Envelope state={waiting ? 'sealed' : 'empty'} />}>
      <title>{`${TITLES[secret.status]} | OpenOnce`}</title>
      <Heading key={secret.status}>{TITLES[secret.status]}</Heading>
      <dl className="facts">
        <div><dt>Created</dt><dd>{formatDate(secret.createdAt)}</dd></div>
        {secret.openedAt && <div><dt>Opened</dt><dd>{formatDate(secret.openedAt)}</dd></div>}
        {waiting && <div><dt>Expires</dt><dd>{formatDate(secret.expiresAt)}</dd></div>}
      </dl>
      {waiting && (
        <p className="hint" role="status">
          Last checked at {new Date(secret.checkedAt).toLocaleTimeString()}
        </p>
      )}
      {!waiting && <p>The text is erased from the server.</p>}
      <p className="error" role="alert">{error}</p>

      {waiting && !confirming && (
        <div className="actions">
          <button type="button" className="button quiet" onClick={checkAgain}>Check again</button>
          <button type="button" className="text-button" onClick={() => setConfirming(true)}>
            Cancel this secret
          </button>
        </div>
      )}
      {waiting && confirming && (
        <div role="group" aria-labelledby="confirm-text">
          <p id="confirm-text">The text will be erased and the link will stop working.</p>
          <div className="actions">
            <button type="button" className="button danger" onClick={cancel} autoFocus>
              Yes, cancel it
            </button>
            <button type="button" className="button quiet" onClick={() => setConfirming(false)}>
              Keep it
            </button>
          </div>
        </div>
      )}
      {!waiting && <Link to="/" className="button quiet">Send another secret</Link>}
    </Page>
  );
}
