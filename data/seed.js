const crypto = require('crypto');

const SOURCES = ['make', 'n8n', 'zapier'];

const ERROR_TEMPLATES = [
  { status: 401, message: 'OAuth token expired for Google Sheets module', severity: 'critical' },
  { status: 401, message: 'API key revoked — Slack integration', severity: 'critical' },
  { status: 403, message: 'Insufficient permissions on HubSpot CRM scope', severity: 'critical' },
  { status: 429, message: 'Rate limit exceeded — Notion API (100 req/min)', severity: 'warning' },
  { status: 429, message: 'Stripe webhook throttled — retry after 30s', severity: 'warning' },
  { status: 429, message: 'OpenAI API rate limit — tier 1 cap reached', severity: 'warning' },
  { status: 500, message: 'Internal server error in data transformation step', severity: 'critical' },
  { status: 500, message: 'Unhandled exception in custom code module', severity: 'critical' },
  { status: 502, message: 'Bad gateway — upstream Airtable API unreachable', severity: 'critical' },
  { status: 503, message: 'Service unavailable — Salesforce maintenance window', severity: 'warning' },
  { status: 400, message: 'Payload schema mismatch — missing required field "email"', severity: 'warning' },
  { status: 400, message: 'Invalid JSON body in webhook payload', severity: 'warning' },
  { status: 408, message: 'Request timeout — Gmail API did not respond within 30s', severity: 'info' },
  { status: 504, message: 'Gateway timeout — database query exceeded 60s limit', severity: 'critical' },
  { status: 422, message: 'Unprocessable entity — duplicate record in CRM sync', severity: 'info' },
];

/**
 * Generate a single random log entry.
 * @param {Date} [timestamp] — optional fixed timestamp
 * @returns {object} log entry
 */
function generateEntry(timestamp) {
  const template = ERROR_TEMPLATES[Math.floor(Math.random() * ERROR_TEMPLATES.length)];
  const source = SOURCES[Math.floor(Math.random() * SOURCES.length)];

  return {
    id: crypto.randomUUID(),
    source,
    status: template.status,
    message: template.message,
    severity: template.severity,
    timestamp: (timestamp || new Date()).toISOString(),
    latencyMs: Math.floor(200 + Math.random() * 7800), // 200–8000ms
  };
}

/**
 * Generate a batch of seed logs spread across the last 14 days.
 * @param {number} [count=20] — number of entries to generate
 * @returns {object[]} array of log entries, newest first
 */
function generateSeedLogs(count = 20) {
  const now = Date.now();
  const fourteenDays = 14 * 24 * 60 * 60 * 1000;
  const logs = [];

  for (let i = 0; i < count; i++) {
    // Distribute timestamps across the 14-day window, weighted towards recent
    const ageRatio = Math.pow(Math.random(), 1.5); // bias toward recent
    const ts = new Date(now - ageRatio * fourteenDays);
    logs.push(generateEntry(ts));
  }

  // Sort newest first
  logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  return logs;
}

module.exports = { generateEntry, generateSeedLogs, ERROR_TEMPLATES, SOURCES };
