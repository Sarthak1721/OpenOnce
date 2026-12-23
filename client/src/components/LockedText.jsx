// The window in the envelope. It shows the only version of a secret that our server gets.
export default function LockedText({ ciphertext }) {
  return (
    <div className="window">
      <p>{ciphertext ? 'All our server sees:' : 'Start typing to see what our server gets.'}</p>
      {/* The window fits two lines, and random letters are only noise in a screen reader. */}
      <code aria-hidden="true">{ciphertext.slice(0, 200)}</code>
    </div>
  );
}
