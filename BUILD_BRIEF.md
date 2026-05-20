---
title: Watchdog — Build Brief & Visual Overview
project: AI-Workflow-Watchdog
status: approved-to-build
design_system: Anti-Gravity 2.0
captured: 2026-05-20
tags: [watchdog, build-brief, anti-gravity, webhook-monitor, upwork, linkedin]
---

# Watchdog — Build Brief

> Companion to `Watchdog_System.md`. This is the execution picture — what it looks like, what you build, and how it converts to money.

---

## What You're Building

A premium real-time webhook health monitor dashboard that any agency using Make/n8n/Zapier can paste a single URL into — and immediately see all their errors, incidents, and remediation steps in one place.

---

## UI Layout (Anti-Gravity 2.0)

Full-screen dark SPA — deep carbon `#09090b` background, zinc cards, pulsing green/red/amber status signals. Four bento grid panels:

```
┌─────────────────┬───────────────────────────────┐
│  99.98% Uptime  │  Live Error Log Stream         │
│  ● HEALTHY      │  Make.com  401  2m ago  ████   │
│  (pulsing glow) │  n8n       429  5m ago  ██     │
│                 │  Zapier    500  1h ago  █       │
├─────────────────┴───────────────────────────────┤
│  14-Day Error / Latency Chart (SVG inline)       │
│  ████░░████████░░░░░████░░░░░░░░░░░░░░░░░░░░░   │
├──────────────────────────────────────────────────┤
│  Remediation Hub                                 │
│  ▶ OAuth Token Mismatch — run refresh script     │
│  ▶ Rate Limit Exceeded — exponential backoff     │
│  ▶ Payload Schema Error — JSON fix snippet       │
└──────────────────────────────────────────────────┘
```

**Design tokens:**
- Background: `#09090b`
- Cards: `#18181b` with `1px solid #27272a`
- Healthy: `#10b981` (pulsing emerald glow)
- Incident: `#f43f5e` (rose red flash)
- Warning: `#f59e0b` (amber)
- Headings: Space Grotesk
- Body: Inter

**Micro-interactions:**
- Cards lift `-4px` on hover with glowing border reveal
- Errors animate in with fade + slide
- Status changes pulse in incident colour

---

## Tech Stack

| Layer | Choice | Reason |
|---|---|---|
| Frontend | Vanilla HTML/CSS/JS | No framework overhead, pure performance, deployable anywhere |
| Backend | Node.js + Express | Lightweight, 3 endpoints only |
| Deploy | Vercel (free tier) | Live in minutes, shareable URL immediately |
| Data | In-memory + flat JSON | No database complexity for V1 |

**Three endpoints:**
- `POST /api/webhook` — receives error events from Make/n8n/Zapier
- `GET /api/logs` — feeds the live dashboard
- `POST /api/simulate` — fires mock error flow for demos

---

## Assets Produced

| Asset | Commercial Value |
|---|---|
| Live GitHub repo | Portfolio proof, public credibility |
| Deployed Vercel URL | Demo link for cold outreach + Loom recording |
| 3-min Loom walkthrough | "Here's your agency's failover board pre-loaded with mock errors" |
| LinkedIn build log (3 posts) | Authority content that sells the service |
| Upwork gig listing | "AI Workflow Health Audit + Watchdog setup — £500" |

---

## Path to First Money

| Day | Action |
|---|---|
| 1–2 | Build → deploy → record Loom |
| 2 | Post LinkedIn build log thread |
| 3 | Message 5 warm contacts using Make/n8n with the demo link |
| 3 | List Upwork gig: "AI Workflow Health Audit + Watchdog setup" |
| Week 2–3 | First paid audit or retainer |

---

## Why This Build

One build opens three channels simultaneously:
1. **Portfolio** — premium GitHub project with live demo
2. **Outreach** — Loom asset converts cold messages into booked calls
3. **Upwork** — first listed service in the automation agency lane

The Antigravity 2.0 design system is the differentiator — it makes this look like a £50K SaaS product, not a freelancer's side project.

---

*Build Brief | Watchdog v1 | V.A.N.T.i.S. 2026-05-20*
