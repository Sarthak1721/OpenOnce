import { Link } from 'react-router';

export default function NotFoundPage() {
  return (
    <section className="sheet">
      <title>Page not found | OpenOnce</title>
      <h1>There is no page here</h1>
      <p>Check that you copied the whole link.</p>
      <Link to="/" className="button">Send a secret</Link>
    </section>
  );
}
