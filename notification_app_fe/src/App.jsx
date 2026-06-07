import { Routes, Route, Link, useLocation } from 'react-router-dom';
import AllNotifications from './pages/AllNotifications';
import PriorityNotifications from './pages/PriorityNotifications';

function App() {
  const location = useLocation();

  return (
    <div className="app-container">
      <nav className="navbar">
        <div className="navbar-content">
          <h1 className="logo">Affordmed Campus</h1>
          <div className="nav-links">
            <Link 
              to="/" 
              className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}
            >
              All Notifications
            </Link>
            <Link 
              to="/priority" 
              className={`nav-link ${location.pathname === '/priority' ? 'active' : ''}`}
            >
              Priority Inbox
            </Link>
          </div>
        </div>
      </nav>

      <main className="main-content">
        <Routes>
          <Route path="/" element={<AllNotifications />} />
          <Route path="/priority" element={<PriorityNotifications />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
