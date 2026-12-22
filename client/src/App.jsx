import { Link, Route, Routes } from 'react-router';
import CreatePage from './pages/CreatePage.jsx';
import ManagePage from './pages/ManagePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import OpenPage from './pages/OpenPage.jsx';

export default function App() {
  return (
    <>
      <header className="site-header">
        <Link to="/" className="wordmark">OpenOnce</Link>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<CreatePage />} />
          <Route path="/s/:id" element={<OpenPage />} />
          <Route path="/m/:token" element={<ManagePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </>
  );
}
