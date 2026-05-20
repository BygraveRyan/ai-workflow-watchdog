# Watchdog — AI Workflow Health Monitor

> Real-time webhook health monitor and incident dashboard for agencies running Make.com, n8n, and Zapier automation stacks.

**Stack**: Node.js + Express · Vanilla HTML/CSS/JS · Vercel  
**Design system**: Anti-Gravity 2.0 (Linear/Vercel aesthetic)  
**Status**: Pre-build — spec complete, ready for implementation

---

## What It Does

Agencies paste a single webhook URL into their Make.com/n8n error handlers. Watchdog receives the events, displays live error logs, visualises 14-day health trends, and surfaces remediation runbooks — all in a premium dark-mode dashboard.

**Three endpoints:**
- `POST /api/webhook` — receives error events from Make/n8n/Zapier
- `GET /api/logs` — feeds the live dashboard
- `POST /api/simulate` — fires mock error flow for demos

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

## Design Specification (AntiGravity 5-Dimension Framework)

### Dimension 1 — Pattern & Layout
```
Pattern: Analytics Dashboard → Bento Grid + Actionable Insights
Focus: Data density with clarity, scannable metrics
Layout: Modular card system, hierarchical information, real-time updates
```

### Dimension 2 — Style & Aesthetic
```
Style: Linear/Vercel Aesthetic
Keywords: Dark mode, subtle borders (1px), high contrast, minimalist, developer-centric
Use case: Developer tools, SaaS platforms, technical products ✓
```

### Dimension 3 — Color & Theme
```css
/* Anti-Gravity 2.0 Tokens */
--bg:             #09090b;   /* deep carbon-black */
--surface:        #18181b;   /* card-zinc */
--border:         #27272a;   /* 1px borders */
--text:           #fafafa;
--text-muted:     #a1a1aa;

/* Status signals */
--healthy:        #10b981;   /* emerald — pulsing glow */
--incident:       #f43f5e;   /* rose — warning flash */
--warning:        #f59e0b;   /* amber */

/* Technical: Dark Mode Excellence — 15:1 contrast ratio for text */
```

### Dimension 4 — Typography
```
Headings: Space Grotesk     → technical authority
Body:     Inter             → precision and clarity
Mono:     JetBrains Mono    → code snippets in Remediation Hub
```

### Dimension 5 — Animations & Interactions
```css
/* Card hover — Lift + Glow border */
transform: translateY(-4px);
box-shadow: 0 0 20px rgba(16, 185, 129, 0.15); /* emerald glow */
transition: all 200ms cubic-bezier(0.4, 0, 0.2, 1);

/* Error log entries — fade + slide in */
opacity: 0 → 1;
transform: translateX(-8px) → translateX(0);
duration: 300ms ease-out;

/* Status health card — pulse on incident */
animation: pulse 2s infinite;
/* colour changes to --incident (#f43f5e) on alert */

/* Beams & Glows on featured cards (Linear-style) */
background: linear-gradient(90deg, transparent, #10b981, transparent);
animation: beam 2s infinite;
```

---

## Anti-Patterns to Avoid
- No animations longer than 300ms for interactions
- No hover-only states (log stream must be keyboard accessible)
- No layout shifts on new log entry (reserve row height)
- No pure black `#000` — use `#09090b` to avoid harshness

---

## File Structure (Target)

```
watchdog/
├── server.js           # Express server, 3 endpoints
├── public/
│   ├── index.html      # Dashboard SPA
│   ├── style.css       # Anti-Gravity 2.0 design tokens + layout
│   └── app.js          # Live log polling, chart rendering, runbook accordion
├── data/
│   └── logs.json       # In-memory incident store (V1)
├── package.json
├── vercel.json
└── README.md
```

---

## Commercial Context

This dashboard is the primary sales asset for the **AI Workflow Handover Sprint** service (£2,000–£4,000 per sprint + £500/mo retainer). The Loom demo of Watchdog catching a simulated OAuth failure is the cold outreach hook.

**Path to first money:**
1. Build → deploy to Vercel → record 3-min Loom
2. Post LinkedIn build log thread
3. Message 5 warm contacts using Make/n8n with the demo link
4. List Upwork gig: "AI Workflow Health Audit + Watchdog setup"

---

*Watchdog V1 | Anti-Gravity 2.0 | Built by Ryan Bygrave*
