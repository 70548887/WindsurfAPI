/**
 * HTTP/2 connection pool for the local language server.
 *
 * Maintains one persistent HTTP/2 session per LS port so that gRPC calls
 * reuse the same connection instead of creating a new one each time.
 * This eliminates the connection storm that previously caused LS to
 * exhaust resources and exit.
 */

import http2 from 'http2';
import { log } from './config.js';

const _sessions = new Map();

/**
 * Get (or create) a persistent HTTP/2 session for the given LS port.
 *
 * @param {number} port - Language server gRPC port
 * @returns {http2.ClientHttp2Session}
 */
export function getSession(port) {
  const key = `localhost:${port}`;
  const existing = _sessions.get(key);
  if (existing && !existing.closed && !existing.destroyed) {
    return existing;
  }

  const session = http2.connect(`http://localhost:${port}`);

  session.on('error', (err) => {
    log.error(`HTTP/2 pool session error on port ${port}: ${err.message}`);
    _sessions.delete(key);
    try { session.destroy(); } catch {}
  });

  session.on('goaway', () => {
    log.warn(`HTTP/2 pool session goaway on port ${port}`);
    _sessions.delete(key);
    try { session.destroy(); } catch {}
  });

  session.on('close', () => {
    _sessions.delete(key);
  });

  _sessions.set(key, session);
  return session;
}

/**
 * Close and remove the session for a specific port.
 * Called when an LS instance exits so stale sessions don't linger.
 *
 * @param {number} port
 */
export function closeSession(port) {
  const key = `localhost:${port}`;
  const session = _sessions.get(key);
  if (session) {
    _sessions.delete(key);
    try { session.destroy(); } catch {}
  }
}

/**
 * Close all pooled sessions. Called during process shutdown.
 */
export function closeAllSessions() {
  for (const [key, session] of _sessions) {
    try { session.destroy(); } catch {}
  }
  _sessions.clear();
}
