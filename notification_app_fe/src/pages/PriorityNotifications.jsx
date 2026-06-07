import React, { useMemo } from 'react';
import { useNotifications } from '../hooks/useNotifications';
import NotificationCard from '../components/NotificationCard';

const PriorityNotifications = () => {
  // Fetch a larger set to sort and find top priorities
  // Ideally, this filtering should happen on the backend, 
  // but we implement the algorithm here per requirements
  const { 
    notifications, 
    loading, 
    error,
    markAsViewed
  } = useNotifications(1, 'All'); // Might need multiple pages if data is large

  const priorityNotifications = useMemo(() => {
    if (!notifications.length) return [];

    const getWeight = (type) => {
      const t = type ? type.toLowerCase() : '';
      if (t === 'placement') return 3;
      if (t === 'result') return 2;
      if (t === 'event') return 1;
      return 0;
    };

    const scored = notifications.map(notif => {
      const weight = getWeight(notif.type);
      const createdDate = new Date(notif.timestamp);
      const now = new Date();
      const hoursSinceCreation = Math.max(0, (now - createdDate) / (1000 * 60 * 60));
      
      const recencyFactor = 1 / (1 + (hoursSinceCreation / 24));
      const score = weight * recencyFactor;

      return { ...notif, score };
    });

    // Sort descending by score
    scored.sort((a, b) => b.score - a.score);

    // Return top 10
    return scored.slice(0, 10);
  }, [notifications]);

  if (error) {
    return (
      <div className="empty-state">
        <div style={{color: '#ef4444', marginBottom: '1rem'}}>⚠️ Error</div>
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div>
      <header className="page-header">
        <h2 className="page-title">Priority Inbox</h2>
        <p className="page-subtitle">Your top 10 most important notifications (Placement > Result > Event).</p>
      </header>

      {loading ? (
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Calculating priorities...</p>
        </div>
      ) : priorityNotifications.length === 0 ? (
        <div className="empty-state">
          <p>No high-priority notifications found.</p>
        </div>
      ) : (
        <div className="notification-list">
          {priorityNotifications.map(notif => (
            <NotificationCard 
              key={notif.id} 
              notification={notif} 
              onClick={markAsViewed}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default PriorityNotifications;
