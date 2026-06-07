const axios = require('axios');
const CONFIG = {
  LOG_API_URL: 'http://4.224.186.213/evaluation-service/log',
  AUTH_TOKEN: process.env.AUTH_TOKEN || '',
};
function setAuthToken(token) {
  CONFIG.AUTH_TOKEN = token;
}
function setLogApiUrl(url) {
  CONFIG.LOG_API_URL = url;
}
const VALID_STACKS = ['backend', 'frontend'];
const VALID_LEVELS = ['info', 'warning', 'error', 'fatal', 'debug', 'success'];
const VALID_PACKAGES = {
  backend: ['action', 'controller', 'cors_lib', 'cron_job', 'dotenv', 'express', 'handler', 'repository', 'router', 'service'],
  frontend: ['api', 'component', 'hook', 'page', 'style'],
  shared: ['auth', 'config', 'middleware', 'util'],
};
function isValidPackage(stack, pkg) {
  const stackPackages = VALID_PACKAGES[stack] || [];
  return stackPackages.includes(pkg) || VALID_PACKAGES.shared.includes(pkg);
}
async function log(stack, level, pkg, message) {
  if (!VALID_STACKS.includes(stack)) {
    console.error(`[LogMiddleware] Invalid stack: "${stack}". Must be one of: ${VALID_STACKS.join(', ')}`);
    return null;
  }
  if (!VALID_LEVELS.includes(level)) {
    console.error(`[LogMiddleware] Invalid level: "${level}". Must be one of: ${VALID_LEVELS.join(', ')}`);
    return null;
  }
  if (!isValidPackage(stack, pkg)) {
    const allValid = [...(VALID_PACKAGES[stack] || []), ...VALID_PACKAGES.shared];
    console.error(`[LogMiddleware] Invalid package: "${pkg}" for stack "${stack}". Must be one of: ${allValid.join(', ')}`);
    return null;
  }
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
    const errMsg = error.response
      ? `Status ${error.response.status}: ${JSON.stringify(error.response.data)}`
      : error.message;
    console.error(`[LogMiddleware] Failed to send log: ${errMsg}`);
    return null;
  }
}
function requestLogger(req, res, next) {
  const startTime = Date.now();
  log('backend', 'info', 'middleware', `Incoming ${req.method} ${req.originalUrl} from ${req.ip}`);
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
