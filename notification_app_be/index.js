const axios = require('axios');
const { log, setAuthToken } = require('logging_middleware');

// Configuration
const API_URL = 'http://4.224.186.213/evaluation-service/notifications';
// The Auth Token should be passed as an environment variable or command line argument
const AUTH_TOKEN = process.env.AUTH_TOKEN;

// Initialize logger
setAuthToken(AUTH_TOKEN);

/**
 * Stage 6: Priority Inbox Algorithm
 * Calculates priority score based on weight and recency.
 * 
 * Weights:
 * Placement = 3
 * Result = 2
 * Event = 1
 * 
 * Recency Factor = 1 / (1 + hours_since_creation)
 * Final Score = Weight * Recency Factor
 */

const WEIGHTS = {
  'placement': 3,
  'result': 2,
  'event': 1
};

function calculateScore(notification) {
  const type = notification.type ? notification.type.toLowerCase() : '';
  const weight = WEIGHTS[type] || 0;
  
  const createdDate = new Date(notification.timestamp);
  const now = new Date();
  
  // Calculate hours since creation
  const hoursOld = Math.max(0, (now - createdDate) / (1000 * 60 * 60));
  
  // As per requirement: Priority should be determined based on combination of weight and recency
  const recencyFactor = 1 / (1 + hoursOld);
  
  return weight * recencyFactor;
}

async function fetchAndSortPriorityNotifications() {
  if (!AUTH_TOKEN) {
    console.error("Please set AUTH_TOKEN environment variable");
    process.exit(1);
  }

  try {
    // Log that we are starting the priority calculation
    await log('backend', 'info', 'service', 'Starting Stage 6 Priority Inbox Calculation');

    console.log("Fetching notifications from API...");
    // Fetch notifications (assuming page 1 for this demonstration)
    const response = await axios.get(API_URL, {
      headers: { 'Authorization': `Bearer ${AUTH_TOKEN}` }
    });

    const notifications = response.data.notifications || [];
    
    if (notifications.length === 0) {
      console.log("No notifications found.");
      return;
    }

    // Assign scores
    const scoredNotifications = notifications.map(notif => ({
      ...notif,
      score: calculateScore(notif)
    }));

    // Sort by score descending
    scoredNotifications.sort((a, b) => b.score - a.score);

    // Get Top 10
    const top10 = scoredNotifications.slice(0, 10);

    console.log("\n--- TOP 10 PRIORITY NOTIFICATIONS ---");
    top10.forEach((n, index) => {
      console.log(`${index + 1}. [${n.type}] (Score: ${n.score.toFixed(3)}) - ${n.message}`);
    });

    // Log success
    await log('backend', 'success', 'service', `Successfully calculated top ${top10.length} priority notifications`);

  } catch (error) {
    console.error("Error:", error.message);
    if (error.response) {
      console.error("API Response:", error.response.data);
    }
    // Log error
    await log('backend', 'error', 'service', `Priority calculation failed: ${error.message}`);
  }
}

// Run the function
fetchAndSortPriorityNotifications();
