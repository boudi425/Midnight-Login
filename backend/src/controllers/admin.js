import crypto from "crypto";
import db from "../config/database.js";

const sessions = new Map();
const SESSION_MS = 1000 * 60 * 60 * 8;

function passwordsMatch(given, expected) {
    const left = crypto.createHash("sha256").update(String(given)).digest();
    const right = crypto.createHash("sha256").update(String(expected)).digest();
    return crypto.timingSafeEqual(left, right);
}

function readToken(req) {
    const header = req.headers.authorization || "";
    return header.startsWith("Bearer ") ? header.slice(7) : "";
}

function sessionIsValid(token) {
    const expiresAt = sessions.get(token);
    if (!expiresAt || expiresAt < Date.now()) {
        sessions.delete(token);
        return false;
    }
    return true;
}

export async function adminLoginController(req, res) {
    try {
        const expected = process.env.ADMIN_PASSWORD;
        if (!expected) {
            return res.status(500).json({ error: "Admin password is not configured" });
        }
        const password = req.body?.password;
        if (typeof password !== "string" || !passwordsMatch(password, expected)) {
            return res.status(401).json({ error: "Incorrect password" });
        }
        const token = crypto.randomBytes(32).toString("hex");
        sessions.set(token, Date.now() + SESSION_MS);
        return res.status(200).json({ token });
    } catch (error) {
        console.error("Error signing in admin:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
}

export function requireAdmin(req, res, next) {
    const token = readToken(req);
    if (!sessionIsValid(token)) {
        return res.status(401).json({ error: "Unauthorized" });
    }
    return next();
}

export async function adminPlayersController(req, res) {
    try {
        const result = await db.execute(
            "SELECT username, platform_username, platform, rapid, blitz, bullet FROM application_users ORDER BY username ASC"
        );
        return res.status(200).json({ players: result.rows });
    } catch (error) {
        console.error("Error loading players:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
}
