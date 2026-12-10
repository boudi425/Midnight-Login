import session from "express-session";
import db from "./database.js";

export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export async function initSessionTable() {
    await db.execute(`
        CREATE TABLE IF NOT EXISTS sessions (
            sid TEXT PRIMARY KEY,
            sess TEXT NOT NULL,
            expires_at INTEGER NOT NULL
        )
    `);
}

function getExpiresAt(sess, ttlMs) {
    if (sess?.cookie?.expires) {
        const parsed = new Date(sess.cookie.expires).getTime();
        if (!Number.isNaN(parsed)) return parsed;
    }
    const maxAge = typeof sess?.cookie?.originalMaxAge === "number"
        ? sess.cookie.originalMaxAge
        : ttlMs;
    return Date.now() + maxAge;
}

export class TursoSessionStore extends session.Store {
    constructor(ttlMs = SESSION_TTL_MS) {
        super();
        this.ttlMs = ttlMs;
    }

    async get(sid, callback) {
        try {
            const result = await db.execute(
                "SELECT sess, expires_at FROM sessions WHERE sid = ? LIMIT 1",
                [sid]
            );
            const row = result.rows[0];
            if (!row) return callback(null, null);

            if (Number(row.expires_at) <= Date.now()) {
                await db.execute("DELETE FROM sessions WHERE sid = ?", [sid]);
                return callback(null, null);
            }

            return callback(null, JSON.parse(String(row.sess)));
        } catch (error) {
            return callback(error);
        }
    }

    async set(sid, sess, callback) {
        try {
            const expiresAt = getExpiresAt(sess, this.ttlMs);
            await db.execute(
                `INSERT INTO sessions (sid, sess, expires_at)
                 VALUES (?, ?, ?)
                 ON CONFLICT(sid) DO UPDATE SET
                   sess = excluded.sess,
                   expires_at = excluded.expires_at`,
                [sid, JSON.stringify(sess), expiresAt]
            );
            callback?.(null);
        } catch (error) {
            callback?.(error);
        }
    }

    async destroy(sid, callback) {
        try {
            await db.execute("DELETE FROM sessions WHERE sid = ?", [sid]);
            callback?.(null);
        } catch (error) {
            callback?.(error);
        }
    }

    async touch(sid, sess, callback) {
        try {
            const expiresAt = getExpiresAt(sess, this.ttlMs);
            await db.execute(
                "UPDATE sessions SET sess = ?, expires_at = ? WHERE sid = ?",
                [JSON.stringify(sess), expiresAt, sid]
            );
            callback?.(null);
        } catch (error) {
            callback?.(error);
        }
    }
}
