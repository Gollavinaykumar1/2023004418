const axios = require('axios');

// Configuration - Update these values after registration
const CONFIG = {
  LOG_API_URL: 'http://20.244.56.144/evaluation-service/log',
  AUTH_TOKEN: process.env.AUTH_TOKEN || '',
};

/**
 * Sets the authentication token for the logging middleware.
 * Must be called before any log() calls.
 * @param {string} token - Bearer token obtained from auth API
 */
function setAuthToken(token) {
  CONFIG.AUTH_TOKEN = token;
}

/**
 * Sets the log API URL (if different from default).
 * @param {string} url - Full URL of the log API endpoint
 */
function setLogApiUrl(url) {
  CONFIG.LOG_API_URL = url;
}

/**
 * Allowed values for validation
 */
const VALID_STACKS = ['backend', 'frontend'];

const VALID_LEVELS = ['info', 'warning', 'error', 'fatal', 'debug', 'success'];

const VALID_PACKAGES = {
  backend: ['action', 'controller', 'cors_lib', 'cron_job', 'dotenv', 'express', 'handler', 'repository', 'router', 'service'],
  frontend: ['api', 'component', 'hook', 'page', 'style'],
  shared: ['auth', 'config', 'middleware', 'util'],
};

/**
 * Validates the package value against the allowed values for the given stack.
 * @param {string} stack - The stack (backend or frontend)
 * @param {string} pkg - The package name to validate
 * @returns {boolean} - Whether the package is valid
 */
function isValidPackage(stack, pkg) {
  const stackPackages = VALID_PACKAGES[stack] || [];
  return stackPackages.includes(pkg) || VALID_PACKAGES.shared.includes(pkg);
}

/**
 * Reusable logging function that sends log data to the Affordmed Test Server.
 * Integrates with the evaluation logging API for tracking application events.
 *
 * @param {string} stack - The application stack ('backend' or 'frontend')
 * @param {string} level - Log severity level ('info', 'warning', 'error', 'fatal', 'debug', 'success')
 * @param {string} pkg - The package/module generating the log (e.g., 'handler', 'router', 'component')
 * @param {string} message - Descriptive log message explaining the event or error
 * @returns {Promise<object|null>} - The log response from the server, or null on failure
 *
 * @example
 * // Log a backend error in the handler module
 * await log('backend', 'error', 'handler', 'Failed to parse notification payload: invalid JSON');
 *
 * @example
 * // Log a frontend info event in the component module
 * await log('frontend', 'info', 'component', 'NotificationList rendered with 25 items');
 */
async function log(stack, level, pkg, message) {
  // Validate stack
  if (!VALID_STACKS.includes(stack)) {
    console.error(`[LogMiddleware] Invalid stack: "${stack}". Must be one of: ${VALID_STACKS.join(', ')}`);
    return null;
  }

  // Validate level
  if (!VALID_LEVELS.includes(level)) {
    console.error(`[LogMiddleware] Invalid level: "${level}". Must be one of: ${VALID_LEVELS.join(', ')}`);
    return null;
  }

  // Validate package
  if (!isValidPackage(stack, pkg)) {
    const allValid = [...(VALID_PACKAGES[stack] || []), ...VALID_PACKAGES.shared];
    console.error(`[LogMiddleware] Invalid package: "${pkg}" for stack "${stack}". Must be one of: ${allValid.join(', ')}`);
    return null;
  }

  // Validate message
  if (!message || typeof message !== 'string') {
    console.error('[LogMiddleware] Message must be a non-empty string');
    return null;
  }

  const payload = {
    stack,
    level,
    package: pkg,
    message,
  };

  try {
    const response = await axios.post(CONFIG.LOG_API_URL, payload, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CONFIG.AUTH_TOKEN}`,
      },
      timeout: 5000,
    });

    return response.data;
  } catch (error) {
    // Silently handle logging failures to prevent application disruption
    const errMsg = error.response
      ? `Status ${error.response.status}: ${JSON.stringify(error.response.data)}`
      : error.message;
    console.error(`[LogMiddleware] Failed to send log: ${errMsg}`);
    return null;
  }
}

/**
 * Express middleware that logs incoming HTTP requests.
 * Attach to Express app with: app.use(requestLogger)
 *
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 * @param {function} next - Express next function
 */
function requestLogger(req, res, next) {
  const startTime = Date.now();

  // Log the incoming request
  log('backend', 'info', 'middleware', `Incoming ${req.method} ${req.originalUrl} from ${req.ip}`);

  // Capture response finish to log the result
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warning' : 'info';
    log('backend', level, 'middleware', `${req.method} ${req.originalUrl} completed with status ${res.statusCode} in ${duration}ms`);
  });

  next();
}

module.exports = {
  log,
  setAuthToken,
  setLogApiUrl,
  requestLogger,
  VALID_STACKS,
  VALID_LEVELS,
  VALID_PACKAGES,
};
