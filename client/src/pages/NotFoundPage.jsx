import { Link } from 'react-router';
import Envelope from '../components/Envelope.jsx';
import Page from '../components/Page.jsx';

export default function NotFoundPage() {
  return (
    <Page picture={<Envelope state="empty" />}>
      <title>Page not found | OpenOnce</title>
      <h1>There is no page here</h1>
      <p>Check that you copied the whole link.</p>
      <Link to="/" className="button">Send a secret</Link>
    </Page>
  );
}
