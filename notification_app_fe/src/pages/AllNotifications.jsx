import React from 'react';
import { useNotifications } from '../hooks/useNotifications';
import NotificationCard from '../components/NotificationCard';

const AllNotifications = () => {
  const { 
    notifications, 
    loading, 
    error, 
    page, 
    setPage, 
    type, 
    setType,
    markAsViewed
  } = useNotifications(1, 'All');

  const filterTypes = ['All', 'Placement', 'Result', 'Event'];

  if (error) {
    return (
      <div className="empty-state">
        <div style={{color: '#ef4444', marginBottom: '1rem'}}>⚠️ Error</div>
        <p>{error}</p>
        <p style={{marginTop: '1rem', fontSize: '0.875rem'}}>Did you forget to set the AUTH_TOKEN?</p>
      </div>
    );
  }

  return (
    <div>
      <header className="page-header">
        <h2 className="page-title">All Notifications</h2>
        <p className="page-subtitle">Stay updated with campus events, results, and placements.</p>
      </header>

      <div className="filters">
        {filterTypes.map(t => (
          <button
            key={t}
            className={`filter-btn ${type === t ? 'active' : ''}`}
            onClick={() => { setType(t); setPage(1); }}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading notifications...</p>
        </div>
      ) : notifications.length === 0 ? (
        <div className="empty-state">
          <p>No notifications found.</p>
        </div>
      ) : (
        <>
          <div className="notification-list">
            {notifications.map(notif => (
              <NotificationCard 
                key={notif.id} 
                notification={notif} 
                onClick={markAsViewed}
              />
            ))}
          </div>

          <div className="pagination">
            <button 
              className="btn-page" 
              disabled={page === 1}
              onClick={() => setPage(p => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <span className="page-info">Page {page}</span>
            <button 
              className="btn-page"
              onClick={() => setPage(p => p + 1)}
              disabled={notifications.length < 10} // Assuming 10 is page size
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default AllNotifications;
