import defaultDb from "../config/database.js";
import { defaultChessComClient, parseChessComTournamentInput } from "../services/chesscom.js";

export const TOURNAMENT_STATUSES = ["upcoming", "in_progress", "finished"];
const MAX_TITLE_LENGTH = 150;
const MAX_FORMAT_LENGTH = 60;
const MAX_TIME_CONTROL_LENGTH = 40;

export async function initTournamentsTable(db = defaultDb) {
    await db.execute(`
        CREATE TABLE IF NOT EXISTS tournaments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            chesscom_slug TEXT NOT NULL,
            chesscom_url TEXT NOT NULL,
            title TEXT NOT NULL,
            format TEXT NOT NULL DEFAULT 'Live • Blitz',
            time_control TEXT NOT NULL DEFAULT '',
            status TEXT NOT NULL CHECK (status IN ('upcoming', 'in_progress', 'finished')),
            is_featured INTEGER NOT NULL DEFAULT 1,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
    `);
}

function parseTournamentId(rawId) {
    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) {
        return null;
    }
    return id;
}

function formatTournamentRow(row) {
    return {
        id: Number(row.id),
        chesscom_slug: String(row.chesscom_slug),
        chesscom_url: String(row.chesscom_url),
        title: String(row.title),
        format: String(row.format || "Live"),
        time_control: String(row.time_control || ""),
        status: String(row.status),
        is_featured: Boolean(Number(row.is_featured)),
        created_at: String(row.created_at),
        updated_at: String(row.updated_at),
    };
}

function validateTournamentInput(body) {
    const rawLink = typeof body?.chesscom_url === "string" && body.chesscom_url.trim()
        ? body.chesscom_url
        : body?.chesscom_slug;

    const parsedLink = parseChessComTournamentInput(rawLink);
    if (parsedLink.error) {
        return { error: parsedLink.error };
    }

    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const format = typeof body?.format === "string" && body.format.trim()
        ? body.format.trim()
        : "Live • Blitz";
    const timeControl = typeof body?.time_control === "string" ? body.time_control.trim() : "";
    const status = typeof body?.status === "string" ? body.status.trim() : "upcoming";
    const isFeatured = body?.is_featured === undefined ? true : Boolean(body.is_featured);

    if (!title) {
        return { error: "Tournament title is required" };
    }
    if (title.length > MAX_TITLE_LENGTH) {
        return { error: `Title must be ${MAX_TITLE_LENGTH} characters or fewer` };
    }
    if (format.length > MAX_FORMAT_LENGTH) {
        return { error: `Format must be ${MAX_FORMAT_LENGTH} characters or fewer` };
    }
    if (timeControl.length > MAX_TIME_CONTROL_LENGTH) {
        return { error: `Time control must be ${MAX_TIME_CONTROL_LENGTH} characters or fewer` };
    }
    if (!TOURNAMENT_STATUSES.includes(status)) {
        return { error: "Status must be upcoming, in_progress, or finished" };
    }

    return {
        chesscom_slug: parsedLink.slug,
        chesscom_url: parsedLink.webUrl,
        title,
        format,
        time_control: timeControl,
        status,
        is_featured: isFeatured,
    };
}

function buildMidnightMemberMap(rows) {
    const map = new Map();
    for (const row of rows) {
        const key = String(row.platform_username || "").trim().toLowerCase();
        if (!key) continue;
        map.set(key, {
            discordUsername: String(row.username || ""),
            rapid: Number(row.rapid) || 400,
            blitz: Number(row.blitz) || 400,
            bullet: Number(row.bullet) || 400,
        });
    }
    return map;
}

function resolveViewerStatus(viewerRow, rosterSet, effectiveStatus) {
    if (!viewerRow) {
        return { state: "no_profile", inRoster: false };
    }
    if (String(viewerRow.platform || "").toLowerCase() !== "chess.com") {
        return { state: "lichess_account", inRoster: false };
    }
    const handle = String(viewerRow.platform_username || "").trim().toLowerCase();
    const inRoster = Boolean(handle && rosterSet.has(handle));

    if (!inRoster) {
        return { state: "not_registered", inRoster: false };
    }
    if (effectiveStatus === "in_progress") {
        return { state: "in_progress", inRoster: true };
    }
    if (effectiveStatus === "finished") {
        return { state: "completed", inRoster: true };
    }
    return { state: "registered", inRoster: true };
}

export function createTournamentControllers({ db = defaultDb, chessComClient = defaultChessComClient } = {}) {
    async function previewTournamentController(req, res) {
        try {
            const parsedLink = parseChessComTournamentInput(req.body?.url);
            if (parsedLink.error) {
                return res.status(400).json({ error: parsedLink.error });
            }

            const snapshot = await chessComClient.getTournamentSnapshot(parsedLink.slug);
            return res.status(200).json({
                chesscom_slug: parsedLink.slug,
                chesscom_url: snapshot.webUrl || parsedLink.webUrl,
                apiAvailable: snapshot.found,
                statusCode: snapshot.statusCode,
                title: snapshot.found ? snapshot.title : "",
                status: snapshot.found ? snapshot.status : "upcoming",
                format: snapshot.found ? snapshot.format : "Arena • Blitz",
                time_control: snapshot.found ? snapshot.timeControl : "",
                playerCount: snapshot.found ? snapshot.players.length : 0,
            });
        } catch (error) {
            console.error("Error previewing tournament:", error);
            return res.status(500).json({ error: "Could not preview Chess.com tournament" });
        }
    }

    async function listTournamentsController(_req, res) {
        try {
            const result = await db.execute(
                "SELECT id, chesscom_slug, chesscom_url, title, format, time_control, status, is_featured, created_at, updated_at FROM tournaments ORDER BY is_featured DESC, created_at DESC, id DESC"
            );
            return res.status(200).json({
                tournaments: result.rows.map(formatTournamentRow),
            });
        } catch (error) {
            console.error("Error listing tournaments:", error);
            return res.status(500).json({ error: "Internal server error" });
        }
    }

    async function createTournamentController(req, res) {
        try {
            const parsed = validateTournamentInput(req.body);
            if (parsed.error) {
                return res.status(400).json({ error: parsed.error });
            }

            const nowIso = new Date().toISOString();
            if (parsed.is_featured) {
                await db.execute("UPDATE tournaments SET is_featured = 0 WHERE is_featured = 1");
            }

            const result = await db.execute(
                `INSERT INTO tournaments (chesscom_slug, chesscom_url, title, format, time_control, status, is_featured, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                 RETURNING id, chesscom_slug, chesscom_url, title, format, time_control, status, is_featured, created_at, updated_at`,
                [
                    parsed.chesscom_slug,
                    parsed.chesscom_url,
                    parsed.title,
                    parsed.format,
                    parsed.time_control,
                    parsed.status,
                    parsed.is_featured ? 1 : 0,
                    nowIso,
                    nowIso,
                ]
            );

            return res.status(201).json({
                tournament: formatTournamentRow(result.rows[0]),
            });
        } catch (error) {
            console.error("Error creating tournament:", error);
            return res.status(500).json({ error: "Internal server error" });
        }
    }

    async function updateTournamentController(req, res) {
        try {
            const id = parseTournamentId(req.params.id);
            if (!id) {
                return res.status(400).json({ error: "Invalid tournament id" });
            }

            const existingResult = await db.execute(
                "SELECT id, chesscom_slug, chesscom_url, title, format, time_control, status, is_featured, created_at, updated_at FROM tournaments WHERE id = ? LIMIT 1",
                [id]
            );
            const existing = existingResult.rows[0];
            if (!existing) {
                return res.status(404).json({ error: "Tournament not found" });
            }

            const mergedInput = {
                chesscom_url: req.body?.chesscom_url ?? existing.chesscom_url,
                chesscom_slug: req.body?.chesscom_slug ?? existing.chesscom_slug,
                title: req.body?.title ?? existing.title,
                format: req.body?.format ?? existing.format,
                time_control: req.body?.time_control ?? existing.time_control,
                status: req.body?.status ?? existing.status,
                is_featured: req.body?.is_featured !== undefined ? req.body.is_featured : Boolean(Number(existing.is_featured)),
            };

            const parsed = validateTournamentInput(mergedInput);
            if (parsed.error) {
                return res.status(400).json({ error: parsed.error });
            }

            if (parsed.is_featured) {
                await db.execute("UPDATE tournaments SET is_featured = 0 WHERE is_featured = 1 AND id != ?", [id]);
            }

            const nowIso = new Date().toISOString();
            const result = await db.execute(
                `UPDATE tournaments
                 SET chesscom_slug = ?, chesscom_url = ?, title = ?, format = ?, time_control = ?, status = ?, is_featured = ?, updated_at = ?
                 WHERE id = ?
                 RETURNING id, chesscom_slug, chesscom_url, title, format, time_control, status, is_featured, created_at, updated_at`,
                [
                    parsed.chesscom_slug,
                    parsed.chesscom_url,
                    parsed.title,
                    parsed.format,
                    parsed.time_control,
                    parsed.status,
                    parsed.is_featured ? 1 : 0,
                    nowIso,
                    id,
                ]
            );

            return res.status(200).json({
                tournament: formatTournamentRow(result.rows[0]),
            });
        } catch (error) {
            console.error("Error updating tournament:", error);
            return res.status(500).json({ error: "Internal server error" });
        }
    }

    async function deleteTournamentController(req, res) {
        try {
            const id = parseTournamentId(req.params.id);
            if (!id) {
                return res.status(400).json({ error: "Invalid tournament id" });
            }

            const result = await db.execute(
                "DELETE FROM tournaments WHERE id = ? RETURNING id",
                [id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({ error: "Tournament not found" });
            }

            return res.status(200).json({ success: true });
        } catch (error) {
            console.error("Error deleting tournament:", error);
            return res.status(500).json({ error: "Internal server error" });
        }
    }

    async function getActiveTournamentController(req, res) {
        const discordUser = req.session?.discordUser ?? null;

        try {
            const tournamentRes = await db.execute(
                "SELECT id, chesscom_slug, chesscom_url, title, format, time_control, status, is_featured, created_at, updated_at FROM tournaments ORDER BY is_featured DESC, created_at DESC, id DESC LIMIT 1"
            );
            const tournamentRow = tournamentRes.rows[0];
            if (!tournamentRow) {
                return res.status(200).json({
                    tournament: null,
                    players: [],
                    viewerStatus: { state: "no_tournament", inRoster: false },
                });
            }

            const saved = formatTournamentRow(tournamentRow);
            const viewerPromise = discordUser?.id
                ? db.execute(
                    "SELECT platform, platform_username FROM application_users WHERE discord_id = ? LIMIT 1",
                    [discordUser.id]
                )
                : Promise.resolve({ rows: [] });

            const [memberRes, viewerRes, snapshot] = await Promise.all([
                db.execute(
                    "SELECT username, platform_username, rapid, blitz, bullet FROM application_users WHERE LOWER(platform) = 'chess.com' ORDER BY username ASC"
                ),
                viewerPromise,
                chessComClient.getTournamentSnapshot(saved.chesscom_slug),
            ]);

            const midnightMembers = buildMidnightMemberMap(memberRes.rows);
            const usingFallbackRoster = !snapshot.found || snapshot.players.length === 0;

            const baseRoster = usingFallbackRoster
                ? Array.from(midnightMembers.keys()).map((username) => ({
                    username,
                    displayUsername: username,
                    tournamentStatus: "registered",
                }))
                : snapshot.players;

            const effectiveStatus = snapshot.found ? snapshot.status : saved.status;
            const liveMap = await chessComClient.enrichPlayersLiveStatus(
                baseRoster.map((p) => p.username)
            );

            const players = baseRoster.map((entry) => {
                const member = midnightMembers.get(entry.username) || null;
                const live = liveMap.get(entry.username) || { online: false, activeGameUrl: null };
                const activeInTournament =
                    entry.tournamentStatus !== "withdrawn" && entry.tournamentStatus !== "eliminated";
                const isLiveCandidate = Boolean(
                    (live.online || live.activeGameUrl) && effectiveStatus === "in_progress" && activeInTournament
                );
                const activeGameUrl = typeof live.activeGameUrl === "string" ? live.activeGameUrl : null;
                const liveState = activeGameUrl
                    ? "playing_daily"
                    : (live.online && effectiveStatus === "in_progress" && activeInTournament ? "online" : "offline");

                return {
                    username: entry.username,
                    displayUsername: entry.displayUsername,
                    isMidnightMember: Boolean(member),
                    discordUsername: member ? member.discordUsername : null,
                    ratings: member
                        ? { rapid: member.rapid, blitz: member.blitz, bullet: member.bullet }
                        : null,
                    tournamentStatus: entry.tournamentStatus,
                    online: Boolean(live.online),
                    isLiveCandidate,
                    liveState,
                    activeGameUrl,
                    spectatePlayerUrl: activeGameUrl || `https://www.chess.com/member/${encodeURIComponent(entry.username)}`,
                    spectateTournamentUrl: snapshot.webUrl || saved.chesscom_url,
                };
            });

            players.sort((a, b) => {
                if (a.isLiveCandidate !== b.isLiveCandidate) return a.isLiveCandidate ? -1 : 1;
                if (a.online !== b.online) return a.online ? -1 : 1;
                if (a.isMidnightMember !== b.isMidnightMember) return a.isMidnightMember ? -1 : 1;
                return a.username.localeCompare(b.username);
            });

            const rosterSet = new Set(players.map((p) => p.username));
            const viewerStatus = resolveViewerStatus(viewerRes.rows[0], rosterSet, effectiveStatus);

            return res.status(200).json({
                tournament: {
                    ...saved,
                    title: snapshot.found ? snapshot.title : saved.title,
                    chesscom_url: snapshot.webUrl || saved.chesscom_url,
                    format: snapshot.found && snapshot.format ? snapshot.format : saved.format,
                    time_control: snapshot.found && snapshot.timeControl ? snapshot.timeControl : saved.time_control,
                    status: effectiveStatus,
                    apiAvailable: snapshot.found,
                    usingFallbackRoster,
                    syncedAt: new Date().toISOString(),
                },
                players,
                viewerStatus,
            });
        } catch (error) {
            console.error("Error loading active tournament:", error);
            return res.status(500).json({ error: "Internal server error" });
        }
    }

    return {
        previewTournamentController,
        listTournamentsController,
        createTournamentController,
        updateTournamentController,
        deleteTournamentController,
        getActiveTournamentController,
    };
}

const defaultControllers = createTournamentControllers();

export const previewTournamentController = defaultControllers.previewTournamentController;
export const listTournamentsController = defaultControllers.listTournamentsController;
export const createTournamentController = defaultControllers.createTournamentController;
export const updateTournamentController = defaultControllers.updateTournamentController;
export const deleteTournamentController = defaultControllers.deleteTournamentController;
export const getActiveTournamentController = defaultControllers.getActiveTournamentController;
