import React from 'react';

const NotificationCard = ({ notification, onClick }) => {
  const { id, type, message, timestamp, isViewed } = notification;

  // Format timestamp (basic formatting)
  const formattedTime = new Date(timestamp).toLocaleString();

  // Determine badge class
  const badgeClass = type ? type.toLowerCase() : 'event';

  return (
    <div 
      className="notification-card" 
      onClick={() => onClick(id)}
    >
      {!isViewed && <div className="unread-indicator"></div>}
      
      <div className="card-header">
        <span className={`badge ${badgeClass}`}>{type || 'Unknown'}</span>
        <span className="timestamp">{formattedTime}</span>
      </div>
      
      <div className="message">
        {message}
      </div>

      {notification.score !== undefined && (
        <div className="priority-score">
          Priority Score: {notification.score.toFixed(2)}
        </div>
      )}
    </div>
  );
};

export default NotificationCard;
