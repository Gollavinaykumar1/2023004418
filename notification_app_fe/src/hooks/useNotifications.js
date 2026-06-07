import { useState, useEffect, useCallback } from 'react';
import { fetchNotifications } from '../api/notificationApi';

export const useNotifications = (initialPage = 1, initialType = 'All') => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [page, setPage] = useState(initialPage);
  const [type, setType] = useState(initialType);
  const [viewedIds, setViewedIds] = useState(() => {
    try {
      const stored = localStorage.getItem('viewedNotifications');
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  });

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchNotifications(page, type);
      // Attach isViewed status based on localStorage
      const enrichedData = data.map(notif => ({
        ...notif,
        isViewed: viewedIds.includes(notif.id)
      }));
      setNotifications(enrichedData);
    } catch (err) {
      setError(err.message || 'Failed to fetch notifications');
    } finally {
      setLoading(false);
    }
  }, [page, type, viewedIds]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markAsViewed = (id) => {
    if (!viewedIds.includes(id)) {
      const updated = [...viewedIds, id];
      setViewedIds(updated);
      localStorage.setItem('viewedNotifications', JSON.stringify(updated));
      
      // Update local state to reflect change immediately
      setNotifications(prev => prev.map(n => 
        n.id === id ? { ...n, isViewed: true } : n
      ));
    }
  };

  return {
    notifications,
    loading,
    error,
    page,
    setPage,
    type,
    setType,
    markAsViewed,
    refresh: loadNotifications
  };
};
