// database.js — SQLite layer (node:sqlite, synchronous & fast)
'use strict';

const path = require('path');
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');

// DATA_DIR lets hosts with persistent disks (Render disks, Railway volumes)
// keep the database across deploys. Defaults to ./data next to the app, or /tmp on Vercel.
const DATA_DIR = process.env.DATA_DIR || (process.env.VERCEL ? '/tmp' : path.join(__dirname, 'data'));
fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new DatabaseSync(path.join(DATA_DIR, 'portfolio.db'));
try {
  db.exec('PRAGMA journal_mode = WAL');       // better concurrency
} catch (err) {
  // WAL mode may fail on ephemeral or network mounts; fallback to default journal mode
}
db.exec('PRAGMA foreign_keys = ON');

// ---------- schema ----------
db.exec(`
  CREATE TABLE IF NOT EXISTS messages (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT    NOT NULL,
    email       TEXT    NOT NULL,
    subject     TEXT    NOT NULL DEFAULT '',
    message     TEXT    NOT NULL,
    ip_hash     TEXT    NOT NULL DEFAULT '',
    created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS visits (
    id          INTEGER PRIMARY KEY CHECK (id = 1),
    count       INTEGER NOT NULL DEFAULT 0
  );

  INSERT OR IGNORE INTO visits (id, count) VALUES (1, 0);
`);

// ---------- prepared statements ----------
const stmts = {
  insertMessage: db.prepare(
    `INSERT INTO messages (name, email, subject, message, ip_hash)
     VALUES (@name, @email, @subject, @message, @ip_hash)`
  ),
  listMessages: db.prepare(
    `SELECT id, name, email, subject, message, created_at
     FROM messages ORDER BY id DESC LIMIT @limit OFFSET @offset`
  ),
  countMessages: db.prepare(`SELECT COUNT(*) AS n FROM messages`),
  deleteMessage: db.prepare(`DELETE FROM messages WHERE id = ?`),
  bumpVisits: db.prepare(`UPDATE visits SET count = count + 1 WHERE id = 1`),
  getVisits: db.prepare(`SELECT count FROM visits WHERE id = 1`),
  recentFromIp: db.prepare(
    `SELECT COUNT(*) AS n FROM messages
     WHERE ip_hash = ? AND created_at > datetime('now', '-1 hour')`
  ),
};

stmts.insertMessage.setAllowBareNamedParameters(true);
stmts.listMessages.setAllowBareNamedParameters(true);


module.exports = {
  saveMessage(data) {
    return stmts.insertMessage.run(data);
  },
  listMessages(limit = 50, offset = 0) {
    return {
      total: stmts.countMessages.get().n,
      messages: stmts.listMessages.all({ limit, offset }),
    };
  },
  deleteMessage(id) {
    return stmts.deleteMessage.run(id);
  },
  recordVisit() {
    stmts.bumpVisits.run();
    return stmts.getVisits.get().count;
  },
  getVisits() {
    return stmts.getVisits.get().count;
  },
  messagesFromIpLastHour(ipHash) {
    return stmts.recentFromIp.get(ipHash).n;
  },
};
