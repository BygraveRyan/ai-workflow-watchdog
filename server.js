const express = require('express');
const path = require('path');
const crypto = require('crypto');
const { generateEntry, generateSeedLogs } = require('./data/seed');

const app = express();
const PORT = process.env.PORT || 3000;

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// CORS — permissive for local dev, tighten for production
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// ---------------------------------------------------------------------------
// In-memory log store — pre-populated with seed data
// ---------------------------------------------------------------------------
const MAX_LOGS = 500;
let logs = generateSeedLogs(20);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Compute dashboard stats from current logs. */
function computeStats(logSet) {
  const now = Date.now();
  const fourteenDays = 14 * 24 * 60 * 60 * 1000;
  const recentLogs = logSet.filter(l => now - new Date(l.timestamp).getTime() < fourteenDays);

  // Uptime: assume 1440 "checks" per day (one per minute) over 14 days = 20160 slots.
  // Each critical error "costs" 1 slot of downtime.
  const totalSlots = 14 * 1440;
  const criticalCount = recentLogs.filter(l => l.severity === 'critical').length;
  const uptime = Math.max(0, ((totalSlots - criticalCount) / totalSlots) * 100);

  // Errors by source
  const errorsBySource = { make: 0, n8n: 0, zapier: 0 };
  recentLogs.forEach(l => {
    if (errorsBySource[l.source] !== undefined) errorsBySource[l.source]++;
  });

  // Errors by status code
  const errorsByStatus = {};
  recentLogs.forEach(l => {
    errorsByStatus[l.status] = (errorsByStatus[l.status] || 0) + 1;
  });

  // Determine overall status
  const recentCritical = recentLogs.filter(l => {
    return l.severity === 'critical' && (now - new Date(l.timestamp).getTime()) < 60 * 60 * 1000;
  }).length;

  let status = 'healthy';
  if (recentCritical >= 3) status = 'incident';
  else if (recentCritical >= 1) status = 'warning';

  return {
    uptime: parseFloat(uptime.toFixed(2)),
    status,
    totalErrors: recentLogs.length,
    criticalCount,
    errorsBySource,
    errorsByStatus,
    lastIncident: recentLogs.length > 0 ? recentLogs[0].timestamp : null,
  };
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

/**
 * POST /api/webhook
 * Receives error events from Make/n8n/Zapier error handlers.
 */
app.post('/api/webhook', (req, res) => {
  const { source, status, message, severity, latencyMs } = req.body;

  if (!source || !status || !message) {
    return res.status(400).json({
      error: 'Missing required fields: source, status, message',
    });
  }

  const entry = {
    id: crypto.randomUUID(),
    source: String(source).toLowerCase(),
    status: Number(status),
    message: String(message),
    severity: severity || 'warning',
    timestamp: new Date().toISOString(),
    latencyMs: latencyMs || null,
  };

  logs.unshift(entry);
  if (logs.length > MAX_LOGS) logs = logs.slice(0, MAX_LOGS);

  res.status(201).json({ received: true, id: entry.id });
});

/**
 * GET /api/logs
 * Returns logs and computed stats for the dashboard.
 * Optional: ?since=ISO timestamp for delta fetching.
 */
app.get('/api/logs', (req, res) => {
  const { since } = req.query;
  let filteredLogs = logs;

  if (since) {
    const sinceDate = new Date(since).getTime();
    if (!isNaN(sinceDate)) {
      filteredLogs = logs.filter(l => new Date(l.timestamp).getTime() > sinceDate);
    }
  }

  res.json({
    logs: filteredLogs,
    stats: computeStats(logs), // stats always computed from full set
  });
});

/**
 * POST /api/simulate
 * Generates 1–3 random error events for demo purposes.
 */
app.post('/api/simulate', (req, res) => {
  const count = 1 + Math.floor(Math.random() * 3); // 1–3 events
  const newEntries = [];

  for (let i = 0; i < count; i++) {
    const entry = generateEntry();
    logs.unshift(entry);
    newEntries.push(entry);
  }

  if (logs.length > MAX_LOGS) logs = logs.slice(0, MAX_LOGS);

  res.status(201).json({ simulated: newEntries });
});

// ---------------------------------------------------------------------------
// Fallback — serve SPA
// ---------------------------------------------------------------------------
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------
app.listen(PORT, () => {
  console.log(`⚡ Watchdog server running → http://localhost:${PORT}`);
  console.log(`   ${logs.length} seed logs loaded`);
});

module.exports = app;
