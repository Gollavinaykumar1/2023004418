import React from 'react';

const FILTER_OPTIONS = [
  { label: 'All', value: '', icon: '📋' },
  { label: 'Event', value: 'Event', icon: '📅' },
  { label: 'Result', value: 'Result', icon: '📊' },
  { label: 'Placement', value: 'Placement', icon: '💼' },
];

function NotificationFilter({ activeType, onTypeChange }) {
  return (
    <div className="filter-container">
      <div className="filter-label">Filter by type</div>
      <div className="filter-buttons">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            className={`filter-btn ${activeType === opt.value ? 'filter-btn--active' : ''}`}
            onClick={() => onTypeChange(opt.value)}
            data-type={opt.value.toLowerCase() || 'all'}
          >
            <span className="filter-icon">{opt.icon}</span>
            <span>{opt.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default NotificationFilter;
