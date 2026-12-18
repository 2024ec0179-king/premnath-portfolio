# Premnath N — Portfolio Website

A fullstack portfolio with a **Node.js + Express** backend, **SQLite** database (via the built-in `node:sqlite`), and a **nodemailer** email integration that forwards contact form messages directly to your Gmail inbox.

Live at → [premnath-portfolio-site.vercel.app](https://premnath-portfolio-site.vercel.app/)

---

## Tech Stack

| Layer    | Technology                              |
|----------|-----------------------------------------|
| Frontend | Vanilla HTML · responsive CSS · JS      |
| Backend  | Node.js 22+ · Express 4                 |
| Database | SQLite via `node:sqlite` (built-in)     |
| Email    | nodemailer (SMTP — Gmail / Resend)      |
| Deploy   | Vercel (vercel.json)                    |

---

## Local Development

### 1. Prerequisites
- **Node.js 22 or newer** — [download here](https://nodejs.org/)
- A Gmail account (for email notifications)

### 2. Clone & Install

```bash
git clone <your-repo-url>
cd site
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
```

Open `.env` and fill in the values:

```ini
IP_SALT=any-long-random-string

# Gmail SMTP (see instructions below)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=17prem17@gmail.com
SMTP_PASS=your-16-char-app-password

PORT=3005
```

#### Gmail App Password (required for SMTP)

1. Make sure **2-Step Verification** is ON at [myaccount.google.com/security](https://myaccount.google.com/security)
2. Search for **"App passwords"** in the Google Account search bar
3. Create a new app password — name it `Portfolio`
4. Copy the 16-character code and paste it as `SMTP_PASS` in your `.env`

### 4. Run

```bash
npm run dev       # watch mode — auto-restarts on file changes
```

Open [http://localhost:3005](http://localhost:3005)

The server will log:
```
✔  Portfolio running  →  http://localhost:3005
✔  SMTP ready        →  emails will be sent via smtp.gmail.com
```

---

## Deployment — Vercel

The repository is configured with `vercel.json`. From the project directory:

```bash
npm install
npx vercel link
npx vercel deploy --prod
```

Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and
`IP_SALT` in the Vercel project's Environment Variables for email notifications.
Never commit `.env` or paste credentials into source files. Vercel's `/tmp`
SQLite storage is ephemeral; configure a persistent database if messages must
survive function restarts.

---

## Project Structure

```
site/
├── public/
│   ├── index.html          # The entire frontend markup
│   ├── css/
│   │   ├── style.css       # Layout, palette, components
│   │   └── cinematic.css   # Motion layer (additive only)
│   └── js/
│       ├── main.js         # Nav, modal, form, counter, hero parallax
│       ├── cinematic.js    # Motion orchestrator
│       └── motion/
│           ├── env.js        # Motion / pointer / device probes
│           ├── split.js      # Masked word + character splitting
│           ├── reveal.js     # Scroll reveal engine (sibling stagger)
│           ├── atmosphere.js # Ambient light + floating particles canvas
│           ├── spotlight.js  # Pointer light on project cards
│           ├── glitch.js     # Rare heading glitch triggers
│           └── intro.js      # Boot veil + hero beat schedule
├── data/                   # SQLite DB lives here (git-ignored)
├── server.js               # Express backend
├── database.js             # SQLite schema + prepared statements
├── package.json
├── render.yaml             # Render.com deploy blueprint
├── .env                    # Local secrets (git-ignored)
└── .env.example            # Template to copy from
```

---

## Motion layer

The cinematic opening, masked text reveals, section transitions and background
atmosphere are a self-contained layer with **no dependencies and no build step**.
`main.js` and `cinematic.js` never overlap: reveals and the opening belong to the
motion layer, everything interactive belongs to `main.js`.

### Effects inventory

| Effect | Where | How |
|--------|-------|-----|
| Perspective grid | `.cine-grid` | CSS 3D plane; nested element owns the drift so it stays compositor-only |
| Light pulse along the floor | `.cine-grid__pulse` | gradient band travelling inside the rotated plane |
| Glowing intersections | `.cine-grid__node` | three fixed points on the plane, breathing on a stagger |
| Ambient light | `atmosphere.js` | three madder embers at 28% resolution; brighten on scroll |
| Floating particles | `atmosphere.js` | Pre-tinted sprites; touch and low-power devices get a static frame |
| Film grain | `.grain-overlay` | data-URI noise, moved on `transform` |
| Masked text reveal | `split.js` + `.sx-*` | per-glyph overflow masks, centre-outward for the wordmark |
| Section reveal | `reveal.js` | IntersectionObserver + sibling stagger |
| Neon glow | `.hero-heading .sx-line`, `.sec-title` | `drop-shadow` (a `text-shadow` would be clipped by the masks) |
| Glitch | `glitch.js` + `.is-glitch` | hero on an 11–19s randomised cadence; each section heading once, 1.2s after it lands |
| Hover | `.project-card`, `.btn`, `.nav-link` | pointer light, accent glow, press, underline reveal |

The grid is CSS and the light/particles are canvas on purpose: a plane of thin
lines belongs on the compositor, and only the particles need per-frame maths.
The Agentic Build is started by its button rather than automatically on page load.

### The `.js-motion` contract

Every "hidden before reveal" state in CSS is scoped to `html.js-motion`, a class
the inline guard in `index.html` adds **before first paint**. If the module graph
fails, or never reports ready within 5s, the class is stripped and all content is
visible. Motion is an enhancement here — it must never be able to hide the
portfolio. Do not move a hidden state outside that scope.

### Timing

The opening is one schedule, in `motion/intro.js`:

| beat | at (ms) |
|------|---------|
| wordmark letters resolve centre-outward | 40 |
| eyebrow rises | 120 |
| portrait halo rises | 260 |
| subhead words unmask | 430 |
| intro paragraph | 620 |
| capability badges ripple | 780 |
| CTA row | 940 |

Beats deliberately **overlap** — a strictly sequential list reads as a slideshow.
The veil lifts only once fonts and the portrait are decodable, capped at 900ms so
a slow font host can never hold the page hostage.

### Cost

The agentic build is opt-in and does not run during page load. The desktop
atmosphere loop is frame-capped and stops while the tab is hidden; touch and
low-power devices receive a single static canvas frame, and the animated grain
is disabled on touch devices.

### Reduced motion

`prefers-reduced-motion: reduce` removes animated transitions and parallax. The
atmosphere paints once, statically, so the page keeps its depth.

---

## API Endpoints

| Method | Path           | Description                                  |
|--------|----------------|----------------------------------------------|
| GET    | `/api/health`  | Health check — returns uptime + smtpConfigured |
| POST   | `/api/visit`   | Increment + return visitor counter            |
| GET    | `/api/visits`  | Get current visitor count                    |
| POST   | `/api/contact` | Submit contact form — saves to DB + sends email |

---

## Contact

**Premnath N** · [17prem17@gmail.com](mailto:17prem17@gmail.com) · +91 94454 19686  
Kanchipuram, Tamil Nadu, India
