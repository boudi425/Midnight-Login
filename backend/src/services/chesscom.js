const DEFAULT_BASE_URL = (process.env.Chess_com_URL || "https://api.chess.com/pub/").replace(/\/?$/, "/");
const DEFAULT_USER_AGENT =
    process.env.CHESSCOM_USER_AGENT || "MidnightChessApp/1.0 (https://midnightchess.app)";

const TOURNAMENT_CACHE_TTL_MS = 20_000;
const NOT_FOUND_CACHE_TTL_MS = 60_000;
const ONLINE_CACHE_TTL_MS = 15_000;
const PROFILE_CACHE_TTL_MS = 10 * 60_000;
const REQUEST_TIMEOUT_MS = 8_000;
const MAX_ENRICHED_PLAYERS = 40;
const ENRICH_CONCURRENCY = 5;

const SLUG_PATTERN = /^[a-zA-Z0-9_-]+$/;

/**
 * Parse a Chess.com tournament URL or slug into a normalized slug and canonical web URL.
 * Supports:
 * - https://www.chess.com/tournament/live/my-arena-123
 * - https://www.chess.com/tournament/live/arena/my-arena-123
 * - https://www.chess.com/tournament/my-tournament-123
 * - my-arena-123
 */
export function parseChessComTournamentInput(rawInput) {
    const trimmed = typeof rawInput === "string" ? rawInput.trim() : "";
    if (!trimmed) {
        return { error: "Chess.com tournament URL or ID is required" };
    }

    if (!trimmed.includes("/") && !trimmed.includes(".")) {
        if (!SLUG_PATTERN.test(trimmed)) {
            return { error: "Invalid Chess.com tournament ID format" };
        }
        return {
            slug: trimmed,
            webUrl: `https://www.chess.com/tournament/live/${trimmed}`,
        };
    }

    let parsedUrl;
    try {
        const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
        parsedUrl = new URL(withProtocol);
    } catch {
        return { error: "Invalid Chess.com tournament URL" };
    }

    const host = parsedUrl.hostname.toLowerCase();
    if (host !== "chess.com" && !host.endsWith(".chess.com")) {
        return { error: "URL must be a chess.com tournament link" };
    }

    const segments = parsedUrl.pathname.split("/").filter(Boolean);
    const tournamentIndex = segments.findIndex((segment) => segment.toLowerCase() === "tournament");
    if (tournamentIndex === -1 || tournamentIndex === segments.length - 1) {
        return { error: "URL must point to a Chess.com tournament page (e.g. /tournament/live/...)" };
    }

    const slug = segments[segments.length - 1];
    if (!SLUG_PATTERN.test(slug)) {
        return { error: "Could not extract a valid tournament ID from the URL" };
    }

    return {
        slug,
        webUrl: `https://www.chess.com${parsedUrl.pathname.replace(/\/+$/, "")}`,
    };
}

export function formatChessComTimeControl(rawTimeControl) {
    if (typeof rawTimeControl !== "string" || !rawTimeControl.trim()) {
        return "";
    }
    const clean = rawTimeControl.trim();
    const parts = clean.split("+");
    const baseSeconds = Number(parts[0]);
    if (!Number.isFinite(baseSeconds) || baseSeconds <= 0) {
        return clean;
    }
    const baseMinutes = baseSeconds >= 60 ? `${Math.round(baseSeconds / 60)}` : `${baseSeconds}s`;
    if (parts.length > 1 && Number.isFinite(Number(parts[1]))) {
        return baseSeconds >= 60 ? `${baseMinutes}+${parts[1]}` : `${baseSeconds}s+${parts[1]}`;
    }
    return baseSeconds >= 60 ? `${baseMinutes} min` : `${baseSeconds}s`;
}

export function mapPubApiStatus(apiStatus) {
    if (apiStatus === "in_progress") return "in_progress";
    if (apiStatus === "finished") return "finished";
    return "upcoming";
}

function capitalizeWord(value) {
    if (!value) return "";
    return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}

async function mapWithConcurrency(items, concurrency, worker) {
    const results = new Array(items.length);
    let cursor = 0;

    async function runWorker() {
        while (cursor < items.length) {
            const index = cursor++;
            results[index] = await worker(items[index], index);
        }
    }

    const workerCount = Math.min(concurrency, items.length);
    await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
    return results;
}

/**
 * Create a Chess.com PubAPI client with TTL caching and required User-Agent header.
 */
export function createChessComClient({
    baseUrl = DEFAULT_BASE_URL,
    userAgent = DEFAULT_USER_AGENT,
    fetchImpl = fetch,
    now = () => Date.now(),
} = {}) {
    const cache = new Map();
    const normalizedBase = baseUrl.replace(/\/?$/, "/");

    async function fetchJson(path, ttlMs) {
        const url = `${normalizedBase}${path.replace(/^\/+/, "")}`;
        const cached = cache.get(url);
        if (cached && cached.expiresAt > now()) {
            return cached.value;
        }

        try {
            const response = await fetchImpl(url, {
                headers: {
                    "User-Agent": userAgent,
                    Accept: "application/json",
                },
                signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
            });

            if (response.status === 404) {
                const value = { ok: false, status: 404, data: null };
                cache.set(url, { expiresAt: now() + NOT_FOUND_CACHE_TTL_MS, value });
                return value;
            }

            if (!response.ok) {
                return { ok: false, status: response.status, data: null };
            }

            const data = await response.json();
            const value = { ok: true, status: 200, data };
            cache.set(url, { expiresAt: now() + ttlMs, value });
            return value;
        } catch {
            return { ok: false, status: 0, data: null };
        }
    }

    async function getTournamentSnapshot(slug) {
        const res = await fetchJson(`tournament/${encodeURIComponent(slug)}`, TOURNAMENT_CACHE_TTL_MS);
        if (!res.ok || !res.data) {
            return {
                found: false,
                statusCode: res.status,
                players: [],
            };
        }

        const data = res.data;
        const timeClass = typeof data.settings?.time_class === "string"
            ? capitalizeWord(data.settings.time_class)
            : "";
        const timeControl = formatChessComTimeControl(data.settings?.time_control);
        const rawType = typeof data.settings?.type === "string" ? data.settings.type : "";
        const format = rawType
            ? `${capitalizeWord(rawType)}${timeClass ? ` • ${timeClass}` : ""}`
            : timeClass || "Live";

        const rawPlayers = Array.isArray(data.players) ? data.players : [];
        const players = rawPlayers
            .map((entry) => {
                const rawName = typeof entry === "string" ? entry : entry?.username;
                if (typeof rawName !== "string" || !rawName.trim()) {
                    return null;
                }
                return {
                    username: rawName.trim().toLowerCase(),
                    displayUsername: rawName.trim(),
                    tournamentStatus: typeof entry?.status === "string" ? entry.status : "active",
                };
            })
            .filter(Boolean);

        return {
            found: true,
            statusCode: 200,
            title: typeof data.name === "string" && data.name.trim() ? data.name.trim() : slug,
            webUrl: typeof data.url === "string" && data.url.trim() ? data.url.trim() : null,
            status: mapPubApiStatus(data.status),
            apiStatus: typeof data.status === "string" ? data.status : null,
            format,
            timeClass: timeClass.toLowerCase() || null,
            timeControl,
            players,
        };
    }

    async function getPlayerOnline(username) {
        const res = await fetchJson(
            `player/${encodeURIComponent(username.toLowerCase())}/is-online`,
            ONLINE_CACHE_TTL_MS
        );
        if (!res.ok || !res.data) {
            return false;
        }
        return Boolean(res.data.online);
    }

    async function getPlayerProfile(username) {
        const res = await fetchJson(
            `player/${encodeURIComponent(username.toLowerCase())}`,
            PROFILE_CACHE_TTL_MS
        );
        if (!res.ok || !res.data) {
            return null;
        }
        return {
            avatar: typeof res.data.avatar === "string" ? res.data.avatar : null,
            title: typeof res.data.title === "string" ? res.data.title : null,
        };
    }

    async function getPlayerCurrentDailyGame(username) {
        const res = await fetchJson(
            `player/${encodeURIComponent(username.toLowerCase())}/games`,
            ONLINE_CACHE_TTL_MS
        );
        if (!res.ok || !res.data || !Array.isArray(res.data.games)) {
            return null;
        }
        const game = res.data.games.find((entry) => typeof entry?.url === "string" && entry.url.includes("/game/"));
        return game?.url || null;
    }

    async function enrichPlayersLiveStatus(usernames) {
        const unique = [...new Set(usernames.map((u) => u.trim().toLowerCase()).filter(Boolean))];
        const limited = unique.slice(0, MAX_ENRICHED_PLAYERS);

        const statuses = await mapWithConcurrency(limited, ENRICH_CONCURRENCY, async (username) => {
            const [online, activeGameUrl] = await Promise.all([
                getPlayerOnline(username),
                getPlayerCurrentDailyGame(username),
            ]);
            return [username, { online, activeGameUrl }];
        });

        return new Map(statuses);
    }

    return {
        getTournamentSnapshot,
        getPlayerOnline,
        getPlayerProfile,
        enrichPlayersLiveStatus,
    };
}

export const defaultChessComClient = createChessComClient();
