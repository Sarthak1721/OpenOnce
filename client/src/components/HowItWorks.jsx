import { SOURCE_CODE } from '../lib/links.js';
import Envelope from './Envelope.jsx';

const STEPS = [
  {
    envelope: 'open',
    title: 'Paste the secret',
    text: 'Your browser locks it before anything is sent.',
  },
  {
    envelope: 'sealed',
    title: 'Send the link',
    text: 'Use any chat or email. The link holds the only key.',
  },
  {
    envelope: 'empty',
    title: 'They open it once',
    text: 'The text is erased at that moment, and you can see when it happened.',
  },
];

export default function HowItWorks() {
  return (
    <div className="about">
      <section>
        <h2>How it works</h2>
        <ol className="steps">
          {STEPS.map(({ envelope, title, text }) => (
            <li key={title}>
              <Envelope state={envelope} small />
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="fit">
        <div>
          <h2>Use it for</h2>
          <ul>
            <li>A database password for a new teammate</li>
            <li>An API key for a client</li>
            <li>A server login for a contractor</li>
          </ul>
        </div>
        <div>
          <h2>Use a password manager for</h2>
          <ul>
            <li>Passwords that a whole team shares</li>
            <li>Anything you need to look up again</li>
          </ul>
        </div>
        <div>
          <h2>Check it yourself</h2>
          <p>
            The code is public. <a href={SOURCE_CODE}>Read it on GitHub</a> to see how a secret is
            locked, and run the tests.
          </p>
        </div>
      </section>
    </div>
  );
}
