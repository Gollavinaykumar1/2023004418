import React, { useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { markAsViewed } from '../hooks/useNotifications';

function getTypeColor(type) {
  const t = (type || '').toLowerCase();
  if (t === 'placement') return '#10b981';
  if (t === 'result') return '#3b82f6';
  if (t === 'event') return '#f59e0b';
  return '#8b5cf6';
}

function getTypeIcon(type) {
  const t = (type || '').toLowerCase();
  if (t === 'placement') return '💼';
  if (t === 'result') return '📊';
  if (t === 'event') return '📅';
  return '📌';
}

function formatFullDate(timestamp) {
  if (!timestamp) return 'N/A';
  try {
    const date = new Date(timestamp.replace(' ', 'T'));
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return timestamp;
  }
}

function NotificationDetail() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const notification = location.state?.notification;

  useEffect(() => {
    if (id) {
      markAsViewed(id);
    }
  }, [id]);

  if (!notification) {
    return (
      <div className="page-container">
        <div className="detail-not-found">
          <div className="empty-icon">🔍</div>
          <h2>Notification Not Found</h2>
          <p>This notification could not be loaded. Please go back and try again.</p>
          <button className="back-btn" onClick={() => navigate('/notifications')}>
            ← Back to Notifications
          </button>
        </div>
      </div>
    );
  }

  const typeColor = getTypeColor(notification.type);

  return (
    <div className="page-container">
      <button className="back-btn" onClick={() => navigate(-1)}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
          <polyline points="15,18 9,12 15,6" />
        </svg>
        Back
      </button>

      <div className="detail-card" style={{ '--type-color': typeColor }}>
        <div className="detail-header">
          <span
            className="type-badge type-badge--large"
            style={{
              backgroundColor: `${typeColor}20`,
              color: typeColor,
              borderColor: `${typeColor}40`,
            }}
          >
            <span className="type-icon">{getTypeIcon(notification.type)}</span>
            {(notification.type || 'Unknown').charAt(0).toUpperCase() +
              (notification.type || 'Unknown').slice(1).toLowerCase()}
          </span>
        </div>

        <div className="detail-body">
          <h2 className="detail-message">{notification.message}</h2>

          <div className="detail-meta">
            <div className="meta-item">
              <span className="meta-label">Notification ID</span>
              <span className="meta-value">{notification.id}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Type</span>
              <span className="meta-value" style={{ color: typeColor }}>
                {getTypeIcon(notification.type)}{' '}
                {(notification.type || 'Unknown').charAt(0).toUpperCase() +
                  (notification.type || 'Unknown').slice(1).toLowerCase()}
              </span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Timestamp</span>
              <span className="meta-value">
                {formatFullDate(notification.timestamp)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default NotificationDetail;
