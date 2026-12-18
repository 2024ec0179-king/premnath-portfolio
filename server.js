// server.js — Express backend for Premnath N's portfolio
'use strict';

const path = require('path');
const crypto = require('crypto');
const express = require('express');
const nodemailer = require('nodemailer');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// ---------- SMTP Transporter ----------
const SMTP_CONFIGURED = !!(
  process.env.SMTP_HOST &&
  process.env.SMTP_USER &&
  process.env.SMTP_PASS
);

const transporter = SMTP_CONFIGURED
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT, 10) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        // Gmail shows app passwords as "xxxx xxxx xxxx xxxx"; strip the display
        // spaces so a pasted-as-shown password still authenticates.
        pass: String(process.env.SMTP_PASS).replace(/\s+/g, ''),
      },
    })
  : null;

// Proven at startup rather than assumed, so a bad password surfaces here
// instead of silently swallowing every visitor's message.
let smtpReady = false;
async function verifySmtp() {
  if (!transporter) return false;
  try {
    await transporter.verify();
    smtpReady = true;
  } catch (err) {
    smtpReady = false;
    console.error('❌ SMTP verification FAILED:', err.message);
  }
  return smtpReady;
}

async function sendNotificationEmail({ name, email, subject, message }) {
  if (!transporter) {
    console.log('ℹ  SMTP not configured — skipping email notification.');
    return;
  }

  const safeSubject = subject || 'No Subject';
  const replyLink = `mailto:${email}?subject=Re: ${encodeURIComponent(safeSubject)}`;

  await transporter.sendMail({
    from: `"Premnath Portfolio" <${process.env.SMTP_USER}>`,
    to: '17prem17@gmail.com',
    replyTo: email,
    subject: `📬 New contact: ${safeSubject}`,
    text: [
      `New message from your portfolio contact form`,
      `─────────────────────────────`,
      `Name    : ${name}`,
      `Email   : ${email}`,
      `Subject : ${safeSubject}`,
      ``,
      `Message:`,
      message,
      `─────────────────────────────`,
      `Reply directly: ${replyLink}`,
    ].join('\n'),
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#f7f3fa;border-radius:16px;padding:32px">
        <h2 style="color:#6b2d5b;margin-top:0">📬 New Portfolio Message</h2>
        <table style="width:100%;border-collapse:collapse;margin-bottom:20px">
          <tr><td style="padding:8px 0;color:#6f6379;width:80px"><strong>Name</strong></td><td style="padding:8px 0;color:#3a2f42">${name}</td></tr>
          <tr><td style="padding:8px 0;color:#6f6379"><strong>Email</strong></td><td style="padding:8px 0;color:#3a2f42"><a href="mailto:${email}" style="color:#6b2d5b">${email}</a></td></tr>
          <tr><td style="padding:8px 0;color:#6f6379"><strong>Subject</strong></td><td style="padding:8px 0;color:#3a2f42">${safeSubject}</td></tr>
        </table>
        <div style="background:#fff;border-radius:12px;padding:20px;color:#3a2f42;white-space:pre-wrap;font-size:15px;line-height:1.6">${message.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>
        <div style="margin-top:24px;text-align:center">
          <a href="${replyLink}" style="background:#6b2d5b;color:#fff;padding:12px 28px;border-radius:12px;text-decoration:none;font-weight:600;display:inline-block">↩ Reply to ${name}</a>
        </div>
        <p style="margin-top:24px;color:#9a8fa4;font-size:12px;text-align:center">Sent via premnath-portfolio contact form</p>
      </div>`,
  });
}

// ---------- app setup ----------
app.disable('x-powered-by');
app.set('trust proxy', 1); // correct client IPs behind Render/Railway proxies

// ---------- security headers ----------
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy': [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com",
      // Fonts and styles are both first-party now — nothing off-origin to allow.
      "style-src 'self' 'unsafe-inline'",
      "font-src 'self'",
      "img-src 'self' data:",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
    ].join('; '),
  });
  next();
});

app.use(express.json({ limit: '32kb' }));

// ---------- helpers ----------
function ipHash(req) {
  const ip = req.ip || 'unknown';
  const salt = process.env.IP_SALT || 'portfolio-salt';
  return crypto.createHash('sha256').update(salt + ip).digest('hex').slice(0, 24);
}

function clean(value, max) {
  return String(value == null ? '' : value).trim().slice(0, max);
}

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,24}$/;

// simple in-memory burst limiter (per IP, per route)
const buckets = new Map();
function rateLimit(name, maxHits, windowMs) {
  return (req, res, next) => {
    const key = name + ':' + ipHash(req);
    const now = Date.now();
    let b = buckets.get(key);
    if (!b || now - b.start > windowMs) b = { start: now, hits: 0 };
    b.hits += 1;
    buckets.set(key, b);
    if (buckets.size > 5000) buckets.clear(); // safety valve
    if (b.hits > maxHits) {
      return res.status(429).json({ ok: false, error: 'Too many requests. Please try again in a minute.' });
    }
    next();
  };
}

// ---------- API routes ----------

// resume download endpoint
app.get(['/download-resume', '/api/resume'], (req, res) => {
  const fs = require('fs');
  const file0 = path.join(__dirname, 'public', 'assets', 'PREMNATH N -PORTFOLIO.pdf');
  const file1 = path.join(__dirname, 'public', 'assets', 'Premnath_N_Resume_Bright_Royal.pdf');
  const file2 = path.join(__dirname, 'public', 'assets', 'Premnath_N_Resume.pdf');
  const filePath = fs.existsSync(file0) ? file0 : (fs.existsSync(file1) ? file1 : (fs.existsSync(file2) ? file2 : null));
  
  if (!filePath) {
    return res.status(404).json({ ok: false, error: 'Resume PDF not found.' });
  }

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="PREMNATH N -PORTFOLIO.pdf"');
  res.sendFile(filePath);
});

// health check — used by Render uptime monitors
app.get('/api/health', (req, res) => {
  res.json({ ok: true, uptime: process.uptime(), smtpConfigured: SMTP_CONFIGURED, smtpReady });
});

// visitor counter: one increment per unique session
app.post('/api/visit', rateLimit('visit', 30, 60_000), (req, res) => {
  res.json({ ok: true, count: db.recordVisit() });
});

app.get('/api/visits', (req, res) => {
  res.json({ ok: true, count: db.getVisits() });
});

// contact form submission
app.post('/api/contact', rateLimit('contact', 5, 60_000), async (req, res) => {
  const body = req.body || {};

  // honeypot: bots fill this, real users never see it
  if (clean(body.website, 100)) {
    return res.json({ ok: true }); // pretend success, store nothing
  }

  const name    = clean(body.name,    80);
  const email   = clean(body.email,   254).toLowerCase();
  const subject = clean(body.subject, 120);
  const message = clean(body.message, 3000);

  const errors = [];
  if (name.length < 2)          errors.push('Please enter your name.');
  if (!EMAIL_RE.test(email))    errors.push('Please enter a valid email address.');
  if (message.length < 10)      errors.push('Message must be at least 10 characters.');
  if (errors.length) {
    return res.status(400).json({ ok: false, error: errors.join(' ') });
  }

  // per-IP abuse guard persisted in DB: max 10 messages per hour
  const hash = ipHash(req);
  if (db.messagesFromIpLastHour(hash) >= 10) {
    return res.status(429).json({ ok: false, error: 'Hourly limit reached. Please try again later.' });
  }

  // save to database first, so the message survives even if email fails
  db.saveMessage({ name, email, subject, message, ip_hash: hash });

  // Awaited, not fire-and-forget: we need to know whether the mail actually
  // went out. The message is already persisted, so a mail failure still
  // leaves the visitor's message recoverable.
  let emailed = false;
  try {
    await sendNotificationEmail({ name, email, subject, message });
    emailed = true;
    console.log(`✉  Notification email sent for message from ${email}`);
  } catch (err) {
    console.error('❌ Email send FAILED (message is saved in the database):', err.message);
  }

  res.status(201).json({
    ok: true,
    emailed,
    message: 'Message received — Premnath will get back to you soon!',
  });
});

// ---------- resume download route ----------
app.get('/download-resume', (req, res) => {
  const resumePath = path.join(__dirname, 'public', 'assets', 'PREMNATH N -PORTFOLIO.pdf');
  res.download(resumePath, 'PREMNATH_N_PORTFOLIO.pdf');
});

// ---------- static frontend ----------
app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: '1h',
  setHeaders(res, filePath) {
    // always revalidate HTML, CSS, and JS so visitors get fresh updates immediately
    if (filePath.endsWith('index.html') || filePath.endsWith('.css') || filePath.endsWith('.js')) {
      res.set('Cache-Control', 'no-cache');
    }
  },
}));

// fallback → serve index.html for any non-API path
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ ok: false, error: 'Not found.' });
  }
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ---------- error handler ----------
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
    return res.status(400).json({ ok: false, error: 'Invalid request body.' });
  }
  console.error(err);
  res.status(500).json({ ok: false, error: 'Something went wrong on the server.' });
});

if (require.main === module) {
  app.listen(PORT, async () => {
    console.log(`✔  Portfolio running  →  http://localhost:${PORT}`);
    if (!SMTP_CONFIGURED) {
      console.log('⚠  SMTP not configured. Set SMTP_HOST, SMTP_USER, SMTP_PASS in .env to enable email.');
      return;
    }
    if (await verifySmtp()) {
      console.log(`✔  SMTP verified     →  emails will be sent via ${process.env.SMTP_HOST}`);
    } else {
      console.log('⚠  SMTP configured but NOT working — contact messages will be saved to the database only.');
    }
  });
}

module.exports = app;
