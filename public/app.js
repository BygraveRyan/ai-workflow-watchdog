/* ==========================================================================
   Watchdog — Frontend Application
   Polling engine, log renderer, chart, runbook accordion, simulate button
   ========================================================================== */

(function () {
  'use strict';

  // -----------------------------------------------------------------------
  // State
  // -----------------------------------------------------------------------
  let allLogs = [];
  let lastFetchTimestamp = null;
  let pollTimer = null;

  // -----------------------------------------------------------------------
  // DOM References
  // -----------------------------------------------------------------------
  const $ = (sel) => document.querySelector(sel);
  const dom = {
    // Health card
    healthDot:       $('#health-dot'),
    healthLabel:     $('#health-status-label'),
    healthUptime:    $('#health-uptime'),
    healthSubtitle:  $('#health-subtitle'),
    metaTotalErrors: $('#meta-total-errors'),
    metaLastIncident:$('#meta-last-incident'),
    metaMake:        $('#meta-source-make'),
    metaN8n:         $('#meta-source-n8n'),

    // Header
    headerDot:       $('#header-status-dot'),
    headerBadge:     $('#header-status-badge'),
    headerText:      $('#header-status-text'),

    // Log list
    logList:         $('#log-list'),

    // Chart
    chartSvg:        $('#health-chart'),
    chartTooltip:    $('#chart-tooltip'),

    // Simulate button
    btnSimulate:     $('#btn-simulate'),
  };

  // -----------------------------------------------------------------------
  // Time formatting
  // -----------------------------------------------------------------------
  function timeAgo(isoString) {
    const seconds = Math.floor((Date.now() - new Date(isoString).getTime()) / 1000);
    if (seconds < 5)     return 'just now';
    if (seconds < 60)    return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60)    return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24)      return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  }

  function shortDate(isoString) {
    const d = new Date(isoString);
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  }

  // -----------------------------------------------------------------------
  // Severity helpers
  // -----------------------------------------------------------------------
  function severityClass(severity) {
    if (severity === 'critical') return 'critical';
    if (severity === 'warning') return 'warning';
    return 'info';
  }

  function severityBlocks(severity) {
    if (severity === 'critical') return 5;
    if (severity === 'warning') return 3;
    return 1;
  }

  // -----------------------------------------------------------------------
  // Log Renderer
  // -----------------------------------------------------------------------
  function createLogEntry(log) {
    const el = document.createElement('div');
    el.className = 'log-entry';
    el.tabIndex = 0;
    el.setAttribute('aria-label', `${log.source} ${log.status} ${log.message}`);

    const sev = severityClass(log.severity);
    const blocks = severityBlocks(log.severity);

    let severityBarHTML = '';
    for (let i = 0; i < 5; i++) {
      const active = i < blocks ? `active ${sev}` : '';
      severityBarHTML += `<span class="severity-bar__block ${active}"></span>`;
    }

    el.innerHTML = `
      <span class="log-entry__source">${log.source}</span>
      <span class="log-entry__status ${sev}">${log.status}</span>
      <span class="log-entry__message" title="${log.message}">${log.message}</span>
      <span class="log-entry__time">${timeAgo(log.timestamp)}</span>
    `;

    return el;
  }

  function renderLogList(logs) {
    dom.logList.innerHTML = '';
    const visible = logs.slice(0, 50); // cap at 50 visible
    visible.forEach(log => {
      dom.logList.appendChild(createLogEntry(log));
    });

    if (visible.length === 0) {
      dom.logList.innerHTML = `
        <div class="empty-state">
          <span class="empty-state__icon">📡</span>
          <span>No errors recorded — all systems operational</span>
        </div>
      `;
    }
  }

  function prependNewLogs(newLogs) {
    // Insert at top with animation
    newLogs.forEach(log => {
      const el = createLogEntry(log);
      dom.logList.prepend(el);
    });

    // Cap visible entries
    while (dom.logList.children.length > 50) {
      dom.logList.removeChild(dom.logList.lastChild);
    }
  }

  // -----------------------------------------------------------------------
  // Health Card Updater
  // -----------------------------------------------------------------------
  function updateHealthCard(stats) {
    // Uptime
    dom.healthUptime.textContent = `${stats.uptime}%`;

    // Status label + dot
    const status = stats.status; // 'healthy' | 'warning' | 'incident'

    // Health dot
    dom.healthDot.className = 'status-dot';
    dom.headerDot.className = 'status-dot';
    if (status === 'incident') {
      dom.healthDot.classList.add('incident');
      dom.headerDot.classList.add('incident');
    } else if (status === 'warning') {
      dom.healthDot.classList.add('warning');
      dom.headerDot.classList.add('warning');
    }

    // Label
    const labels = { healthy: 'Healthy', warning: 'Degraded', incident: 'Incident' };
    dom.healthLabel.textContent = labels[status] || 'Healthy';
    dom.healthLabel.className = 'health__status-label';
    if (status !== 'healthy') dom.healthLabel.classList.add(status);

    // Subtitle
    const subtitles = {
      healthy: 'Uptime · All Systems Operational',
      warning: 'Uptime · Performance Degraded',
      incident: 'Uptime · Active Incident Detected',
    };
    dom.healthSubtitle.textContent = subtitles[status] || subtitles.healthy;

    // Header badge
    dom.headerBadge.className = 'header__status-badge';
    if (status !== 'healthy') dom.headerBadge.classList.add(status);
    const headerTexts = {
      healthy: 'All Systems Operational',
      warning: 'Performance Degraded',
      incident: 'Active Incident',
    };
    dom.headerText.textContent = headerTexts[status] || headerTexts.healthy;

    // Meta stats
    dom.metaTotalErrors.textContent = stats.totalErrors;
    dom.metaLastIncident.textContent = stats.lastIncident
      ? timeAgo(stats.lastIncident)
      : '—';
    dom.metaMake.textContent = stats.errorsBySource.make || 0;
    dom.metaN8n.textContent = stats.errorsBySource.n8n || 0;
  }

  // -----------------------------------------------------------------------
  // Chart Renderer — Inline SVG bar chart
  // -----------------------------------------------------------------------
  function renderChart(logs) {
    const svg = dom.chartSvg;
    const container = document.getElementById('chart-container');
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 180;

    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.innerHTML = '';

    // Bucket logs into 14 days
    const now = new Date();
    const days = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      d.setHours(0, 0, 0, 0);
      days.push({
        date: d,
        label: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
        shortLabel: d.toLocaleDateString('en-GB', { day: 'numeric' }),
        critical: 0,
        warning: 0,
        info: 0,
        total: 0,
      });
    }

    logs.forEach(log => {
      const logDate = new Date(log.timestamp);
      logDate.setHours(0, 0, 0, 0);
      const dayEntry = days.find(d => d.date.getTime() === logDate.getTime());
      if (dayEntry) {
        dayEntry[log.severity] = (dayEntry[log.severity] || 0) + 1;
        dayEntry.total++;
      }
    });

    const maxTotal = Math.max(...days.map(d => d.total), 1);

    // Chart dimensions
    const padLeft = 32;
    const padRight = 16;
    const padTop = 12;
    const padBottom = 28;
    const chartW = width - padLeft - padRight;
    const chartH = height - padTop - padBottom;
    const barWidth = Math.max(8, (chartW / 14) - 8);
    const gap = (chartW - barWidth * 14) / 13;

    // Grid lines
    for (let i = 0; i <= 4; i++) {
      const y = padTop + (chartH / 4) * i;
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', padLeft);
      line.setAttribute('y1', y);
      line.setAttribute('x2', width - padRight);
      line.setAttribute('y2', y);
      line.setAttribute('class', 'chart-grid-line');
      svg.appendChild(line);
    }

    // Bars
    days.forEach((day, i) => {
      const x = padLeft + i * (barWidth + gap);
      const totalHeight = (day.total / maxTotal) * chartH;

      // Stacked: critical on top, then warning, then info
      let yOffset = padTop + chartH - totalHeight;
      const segments = [
        { count: day.info, color: '#6366f1' },
        { count: day.warning, color: '#f59e0b' },
        { count: day.critical, color: '#f43f5e' },
      ];

      const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      group.setAttribute('class', 'chart-bar');

      segments.forEach(seg => {
        if (seg.count === 0) return;
        const segH = (seg.count / maxTotal) * chartH;
        const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        rect.setAttribute('x', x);
        rect.setAttribute('y', yOffset);
        rect.setAttribute('width', barWidth);
        rect.setAttribute('height', segH);
        rect.setAttribute('rx', 3);
        rect.setAttribute('fill', seg.color);
        yOffset += segH;
        group.appendChild(rect);
      });

      // Empty day — show a faint placeholder bar
      if (day.total === 0) {
        const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        rect.setAttribute('x', x);
        rect.setAttribute('y', padTop + chartH - 2);
        rect.setAttribute('width', barWidth);
        rect.setAttribute('height', 2);
        rect.setAttribute('rx', 1);
        rect.setAttribute('fill', '#27272a');
        group.appendChild(rect);
      }

      // Hover area (invisible rect for tooltip)
      const hitArea = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      hitArea.setAttribute('x', x - 2);
      hitArea.setAttribute('y', padTop);
      hitArea.setAttribute('width', barWidth + 4);
      hitArea.setAttribute('height', chartH);
      hitArea.setAttribute('fill', 'transparent');
      hitArea.setAttribute('cursor', 'pointer');

      hitArea.addEventListener('mouseenter', (e) => {
        dom.chartTooltip.innerHTML = `<strong>${day.label}</strong><br>${day.total} error${day.total !== 1 ? 's' : ''}`;
        dom.chartTooltip.classList.add('visible');
      });
      hitArea.addEventListener('mousemove', (e) => {
        const containerRect = container.getBoundingClientRect();
        dom.chartTooltip.style.left = `${e.clientX - containerRect.left + 12}px`;
        dom.chartTooltip.style.top = `${e.clientY - containerRect.top - 32}px`;
      });
      hitArea.addEventListener('mouseleave', () => {
        dom.chartTooltip.classList.remove('visible');
      });

      group.appendChild(hitArea);
      svg.appendChild(group);

      // X-axis label
      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('x', x + barWidth / 2);
      text.setAttribute('y', height - 6);
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('class', 'chart-label');
      text.textContent = day.shortLabel;
      svg.appendChild(text);
    });
  }

  // -----------------------------------------------------------------------
  // Runbook Accordion
  // -----------------------------------------------------------------------
  function initRunbooks() {
    const triggers = document.querySelectorAll('.runbook-trigger');
    triggers.forEach(trigger => {
      trigger.addEventListener('click', () => toggleRunbook(trigger));
      trigger.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleRunbook(trigger);
        }
      });
    });
  }

  function toggleRunbook(trigger) {
    const item = trigger.closest('.runbook-item');
    const isOpen = item.classList.contains('open');

    // Close all others
    document.querySelectorAll('.runbook-item.open').forEach(el => {
      el.classList.remove('open');
      el.querySelector('.runbook-trigger').setAttribute('aria-expanded', 'false');
    });

    // Toggle current
    if (!isOpen) {
      item.classList.add('open');
      trigger.setAttribute('aria-expanded', 'true');
    }
  }

  // -----------------------------------------------------------------------
  // Polling Engine
  // -----------------------------------------------------------------------
  async function fetchLogs(isInitial) {
    try {
      let url = '/api/logs';
      if (!isInitial && lastFetchTimestamp) {
        url += `?since=${encodeURIComponent(lastFetchTimestamp)}`;
      }

      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      if (isInitial) {
        // Full render on first load
        allLogs = data.logs;
        renderLogList(allLogs);
        renderChart(allLogs);
      } else if (data.logs.length > 0) {
        // Delta update — prepend new entries
        allLogs = [...data.logs, ...allLogs].slice(0, 500);
        prependNewLogs(data.logs);
        renderChart(allLogs);
      }

      updateHealthCard(data.stats);

      // Track newest timestamp for delta polling
      if (data.logs.length > 0) {
        lastFetchTimestamp = data.logs[0].timestamp;
      }
    } catch (err) {
      console.error('[Watchdog] Fetch failed:', err.message);
    }
  }

  function startPolling(intervalMs) {
    fetchLogs(true); // initial full fetch
    pollTimer = setInterval(() => fetchLogs(false), intervalMs);
  }

  // -----------------------------------------------------------------------
  // Simulate Button
  // -----------------------------------------------------------------------
  function initSimulate() {
    dom.btnSimulate.addEventListener('click', async () => {
      dom.btnSimulate.disabled = true;

      try {
        const res = await fetch('/api/simulate', { method: 'POST' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        // Optimistic UI — inject immediately
        if (data.simulated && data.simulated.length > 0) {
          allLogs = [...data.simulated, ...allLogs].slice(0, 500);
          prependNewLogs(data.simulated);
          renderChart(allLogs);

          // Re-fetch stats to update health card
          const statsRes = await fetch('/api/logs?since=' + encodeURIComponent(new Date().toISOString()));
          const statsData = await statsRes.json();
          updateHealthCard(statsData.stats);

          // Update timestamp for polling
          lastFetchTimestamp = data.simulated[0].timestamp;
        }

        // Flash animation
        dom.btnSimulate.classList.add('flash');
        setTimeout(() => dom.btnSimulate.classList.remove('flash'), 400);
      } catch (err) {
        console.error('[Watchdog] Simulate failed:', err.message);
      } finally {
        dom.btnSimulate.disabled = false;
      }
    });
  }

  // -----------------------------------------------------------------------
  // Update time-ago labels periodically
  // -----------------------------------------------------------------------
  function refreshTimeLabels() {
    const entries = dom.logList.querySelectorAll('.log-entry');
    entries.forEach((entry, i) => {
      if (allLogs[i]) {
        const timeEl = entry.querySelector('.log-entry__time');
        if (timeEl) timeEl.textContent = timeAgo(allLogs[i].timestamp);
      }
    });
  }

  // -----------------------------------------------------------------------
  // Responsive chart redraw
  // -----------------------------------------------------------------------
  function initResizeObserver() {
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      if (allLogs.length > 0) renderChart(allLogs);
    });
    observer.observe(document.getElementById('chart-container'));
  }

  // -----------------------------------------------------------------------
  // Init
  // -----------------------------------------------------------------------
  document.addEventListener('DOMContentLoaded', () => {
    startPolling(3000);
    initRunbooks();
    initSimulate();
    initResizeObserver();

    // Refresh time labels every 30s
    setInterval(refreshTimeLabels, 30000);
  });

})();
