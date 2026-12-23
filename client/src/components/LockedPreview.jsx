import { useEffect, useState } from 'react';
import { encrypt } from '../lib/crypto.js';
import LockedText from './LockedText.jsx';

const PREVIEW_LENGTH = 100;

// Locks the text again on every change, so people can watch their secret become unreadable.
export default function LockedPreview({ text }) {
  const [ciphertext, setCiphertext] = useState('');

  useEffect(() => {
    let outdated = false;
    encrypt(text.slice(0, PREVIEW_LENGTH)).then(
      (locked) => {
        if (!outdated) setCiphertext(locked.ciphertext);
      },
      // Without HTTPS the browser cannot encrypt, so there is nothing to show.
      () => {},
    );
    return () => {
      outdated = true;
    };
  }, [text]);

  return <LockedText ciphertext={text && ciphertext} />;
}
