import axios from 'axios';

const API_BASE_URL = 'http://20.244.56.144/evaluation-service';
// Fallback to empty string if env is not set yet
const getAuthToken = () => import.meta.env.VITE_AUTH_TOKEN || localStorage.getItem('AUTH_TOKEN') || '';

export const fetchNotifications = async (page = 1, type = null) => {
  try {
    const params = new URLSearchParams();
    if (page) params.append('page', page);
    if (type && type !== 'All') params.append('notification_type', type);

    const token = getAuthToken();
    if (!token) {
        throw new Error('Authentication token is missing. Please register to obtain it.');
    }

    const response = await axios.get(`${API_BASE_URL}/notifications`, {
      params,
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    return response.data.notifications || [];
  } catch (error) {
    console.error("Error fetching notifications:", error);
    throw error;
  }
};
