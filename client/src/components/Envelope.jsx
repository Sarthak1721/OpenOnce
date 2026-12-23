// The envelope shows what happened to the secret: "open" has a letter inside, "sealed" is
// closed, and "empty" has been used. The drawing itself is in index.css.
export default function Envelope({ state, outside, small = false, moving = false, children }) {
  const classes = ['envelope', state, small && 'small', moving && 'moving'];

  return (
    <div className={classes.filter(Boolean).join(' ')}>
      {state === 'open' && <div className="letter">{children}</div>}
      {state === 'sealed' && <span className="seal" aria-hidden="true">1</span>}
      {outside}
    </div>
  );
}
