# Watchdog — AI Workflow Health Monitor

> Real-time webhook health monitor and incident dashboard for teams running Make.com, n8n, and Zapier automation stacks.

**Stack**: Node.js + Express · Vanilla HTML/CSS/JS · Vercel  
**Design system**: Anti-Gravity 2.0 (Linear/Vercel aesthetic)  
**Live demo**: [ai-workflow-watchdog.vercel.app](https://ai-workflow-watchdog.vercel.app)

---

## What It Does

Paste a single webhook URL into your Make.com, n8n, or Zapier error handlers. Watchdog receives the events, displays live error logs, visualises 14-day health trends, and surfaces remediation runbooks — all in a premium dark-mode dashboard.

**Three endpoints:**
- `POST /api/webhook` — receives error events from Make/n8n/Zapier
- `GET /api/logs` — feeds the live dashboard with real-time stats
- `POST /api/simulate` — fires a mock error flow for demos

---

## Dashboard Layout

```
┌─────────────────┬───────────────────────────────┐
│  99.98% Uptime  │  Live Error Log Stream         │
│  ● HEALTHY      │  Make.com  401  2m ago  ████   │
│  (pulsing glow) │  n8n       429  5m ago  ██     │
│                 │  Zapier    500  1h ago  █       │
├─────────────────┴───────────────────────────────┤
│  14-Day Error / Latency Chart (inline SVG)       │
├──────────────────────────────────────────────────┤
│  Remediation Hub                                 │
│  ▶ OAuth Token Mismatch — run refresh script     │
│  ▶ Rate Limit Exceeded — exponential backoff     │
│  ▶ Payload Schema Error — JSON fix snippet       │
└──────────────────────────────────────────────────┘
```

---

## Design System

Built with the **Anti-Gravity 2.0** design framework — a Linear/Vercel-inspired dark aesthetic optimised for data-dense developer tooling.

### Palette

```css
--bg:          #09090b;   /* deep carbon-black    */
--surface:     #18181b;   /* card-zinc            */
--border:      #27272a;   /* 1px subtle borders   */
--text:        #fafafa;   /* 15:1 contrast ratio  */
--healthy:     #10b981;   /* emerald pulsing glow */
--incident:    #f43f5e;   /* rose warning flash   */
--warning:     #f59e0b;   /* amber                */
```

### Typography
- **Headings:** Space Grotesk — technical authority
- **Body:** Inter — precision and clarity
- **Code:** JetBrains Mono — remediation snippets

### Micro-interactions
- Card hover lift (`-4px`) with glowing border reveal
- Error log entries fade + slide in (`300ms ease-out`)
- Status dot pulses and shifts colour on incident state change
- Linear-style beam sweep on featured card borders

---

## Getting Started

```bash
# Clone the repo
git clone https://github.com/BygraveRyan/ai-workflow-watchdog.git
cd ai-workflow-watchdog

# Install dependencies
npm install

# Start the dev server
npm run dev
# → http://localhost:3000
```

Click the **⚡ Simulate Incident** button to inject mock errors and watch them stream in live.

---

## Sending Real Webhook Events

Point your automation platform's error handler at the webhook endpoint:

```bash
curl -X POST https://ai-workflow-watchdog.vercel.app/api/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "source": "make",
    "status": 401,
    "message": "OAuth token expired for Google Sheets module",
    "severity": "critical"
  }'
```

The dashboard will pick up the event on its next polling cycle (~3 seconds).

---

## Project Structure

```
watchdog/
├── server.js           # Express server, 3 API routes
├── public/
│   ├── index.html      # Dashboard SPA
│   ├── style.css       # Anti-Gravity 2.0 design tokens + layout
│   └── app.js          # Polling engine, chart rendering, runbook accordion
├── data/
│   └── seed.js         # Realistic demo data generator
├── package.json
├── vercel.json         # Vercel deployment routing
└── README.md
```

---

## Tech Decisions

| Decision | Choice | Rationale |
|---|---|---|
| No framework | Vanilla HTML/CSS/JS | Zero build step, pure performance, deploys anywhere |
| No chart library | Inline SVG | Keeps bundle at zero — the chart is 14 stacked bars |
| In-memory store | Array (capped at 500) | No database complexity for V1; seed data on startup means the dashboard is never empty |
| Polling (3s) | `setInterval` | Works on Vercel serverless; visually indistinguishable from real-time at this scale |

---

## License

MIT

---

*Built by [Ryan Bygrave](https://github.com/BygraveRyan) · Anti-Gravity 2.0*
