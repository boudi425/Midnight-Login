import db from "../config/database.js";

export const ANNOUNCEMENT_TYPES = ["General", "Important", "Tournament"];
const MAX_TITLE_LENGTH = 150;
const MAX_CONTENT_LENGTH = 2000;

export async function initAnnouncementsTable() {
    await db.execute(`
        CREATE TABLE IF NOT EXISTS announcements (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            content TEXT NOT NULL,
            type TEXT NOT NULL CHECK (type IN ('General', 'Important', 'Tournament')),
            created_at TEXT NOT NULL
        )
    `);
}

function validateAnnouncementInput(body) {
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const content = typeof body?.content === "string" ? body.content.trim() : "";
    const type = typeof body?.type === "string" ? body.type.trim() : "";

    if (!title) {
        return { error: "Title is required" };
    }
    if (title.length > MAX_TITLE_LENGTH) {
        return { error: `Title must be ${MAX_TITLE_LENGTH} characters or fewer` };
    }
    if (!content) {
        return { error: "Content is required" };
    }
    if (content.length > MAX_CONTENT_LENGTH) {
        return { error: `Content must be ${MAX_CONTENT_LENGTH} characters or fewer` };
    }
    if (!ANNOUNCEMENT_TYPES.includes(type)) {
        return { error: "Type must be General, Important, or Tournament" };
    }

    return { title, content, type };
}

function parseAnnouncementId(rawId) {
    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) {
        return null;
    }
    return id;
}

function formatAnnouncement(row) {
    return {
        id: Number(row.id),
        title: String(row.title),
        content: String(row.content),
        type: String(row.type),
        created_at: String(row.created_at),
    };
}

export async function listAnnouncementsController(_req, res) {
    try {
        const result = await db.execute(
            "SELECT id, title, content, type, created_at FROM announcements ORDER BY created_at DESC, id DESC"
        );
        return res.status(200).json({
            announcements: result.rows.map(formatAnnouncement),
        });
    } catch (error) {
        console.error("Error loading announcements:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
}

export async function createAnnouncementController(req, res) {
    try {
        const parsed = validateAnnouncementInput(req.body);
        if (parsed.error) {
            return res.status(400).json({ error: parsed.error });
        }

        const createdAt = new Date().toISOString();
        const result = await db.execute(
            "INSERT INTO announcements (title, content, type, created_at) VALUES (?, ?, ?, ?) RETURNING id, title, content, type, created_at",
            [parsed.title, parsed.content, parsed.type, createdAt]
        );

        const row = result.rows[0];
        return res.status(201).json({
            announcement: formatAnnouncement(row),
        });
    } catch (error) {
        console.error("Error creating announcement:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
}

export async function updateAnnouncementController(req, res) {
    try {
        const id = parseAnnouncementId(req.params.id);
        if (!id) {
            return res.status(400).json({ error: "Invalid announcement id" });
        }

        const parsed = validateAnnouncementInput(req.body);
        if (parsed.error) {
            return res.status(400).json({ error: parsed.error });
        }

        const result = await db.execute(
            "UPDATE announcements SET title = ?, content = ?, type = ? WHERE id = ? RETURNING id, title, content, type, created_at",
            [parsed.title, parsed.content, parsed.type, id]
        );

        const row = result.rows[0];
        if (!row) {
            return res.status(404).json({ error: "Announcement not found" });
        }

        return res.status(200).json({
            announcement: formatAnnouncement(row),
        });
    } catch (error) {
        console.error("Error updating announcement:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
}

export async function deleteAnnouncementController(req, res) {
    try {
        const id = parseAnnouncementId(req.params.id);
        if (!id) {
            return res.status(400).json({ error: "Invalid announcement id" });
        }

        const result = await db.execute(
            "DELETE FROM announcements WHERE id = ? RETURNING id",
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Announcement not found" });
        }

        return res.status(200).json({ success: true });
    } catch (error) {
        console.error("Error deleting announcement:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
}
