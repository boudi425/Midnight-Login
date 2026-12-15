import { ExternalLink, LogOut, Megaphone, Pencil, Plus, RefreshCw, Star, Trash2, Trophy, Users } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import rapidIcon from "./assets/rapid.png";
import blitzIcon from "./assets/blitz.png";
import bulletIcon from "./assets/bullet.png";
import chessCom from "./assets/chess_com_png.png";
import { BACKEND_URL } from "./config.ts";
import {
    ANNOUNCEMENT_BADGE_STYLES,
    ANNOUNCEMENT_TYPES,
    formatAnnouncementDate,
    type Announcement,
    type AnnouncementType,
} from "./announcements.ts";
import {
    TOURNAMENT_FORMAT_PRESETS,
    TOURNAMENT_STATUS_BADGE_STYLES,
    TOURNAMENT_STATUS_LABELS,
    type TournamentRecord,
    type TournamentStatusKind,
} from "./tournaments.ts";

const TOKEN_KEY = "midnight_admin_token";

export type Player = {
    username: string;
    platform_username: string;
    platform: string;
    rapid: number;
    blitz: number;
    bullet: number;
};

function LichessMark() {
    return (
        <svg className="size-4 fill-white" role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M10.457 6.161a.237.237 0 0 0-.296.165c-.8 2.785 2.819 5.579 5.214 7.428.653.504 1.216.939 1.591 1.292 1.745 1.642 2.564 2.851 2.733 3.178a.24.24 0 0 0 .275.122c.047-.013 4.726-1.3 3.934-4.574a.257.257 0 0 0-.023-.06L18.204 3.407 18.93.295a.24.24 0 0 0-.262-.293c-1.7.201-3.115.435-4.5 1.425-4.844-.323-8.718.9-11.213 3.539C.334 7.737-.246 11.515.085 14.128c.763 5.655 5.191 8.631 9.081 9.532.993.229 1.974.34 2.923.34 3.344 0 6.297-1.381 7.946-3.85a.24.24 0 0 0-.372-.3c-3.411 3.527-9.002 4.134-13.296 1.444-4.485-2.81-6.202-8.41-3.91-12.749C4.741 4.221 8.801 2.362 13.888 3.31c.056.01.115 0 .165-.029l.335-.197c.926-.546 1.961-1.157 2.873-1.279l-.694 1.993a.243.243 0 0 0 .02.202l6.082 10.192c-.193 2.028-1.706 2.506-2.226 2.611-.287-.645-.814-1.364-2.306-2.803-.422-.407-1.21-.941-2.124-1.56-2.364-1.601-5.937-4.02-5.391-5.984a.239.239 0 0 0-.165-.295z" />
        </svg>
    );
}

function Rating({ label, value, icon }: { label: string; value: number; icon: string }) {
    return (
        <div className="flex flex-1 flex-col items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2 py-3">
            <p className="flex items-center gap-1 text-xs text-mc-text-secondary">
                <img src={icon} alt="" className="size-4" />
                {label}
            </p>
            <p className="text-lg font-semibold text-white">{value}</p>
        </div>
    );
}

export default function AdminDashboard(props: { onExit: () => void }) {
    const { onExit } = props;
    const [activeTab, setActiveTab] = useState<"players" | "announcements" | "tournaments">("players");
    const [players, setPlayers] = useState<Player[]>([]);
    const [announcements, setAnnouncements] = useState<Announcement[]>([]);
    const [tournaments, setTournaments] = useState<TournamentRecord[]>([]);
    const [errorMessage, setErrorMessage] = useState("");
    const [isLoading, setIsLoading] = useState(true);

    const [editingId, setEditingId] = useState<number | null>(null);
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [type, setType] = useState<AnnouncementType>("General");
    const [formError, setFormError] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const [deletingId, setDeletingId] = useState<number | null>(null);

    const [editingTournamentId, setEditingTournamentId] = useState<number | null>(null);
    const [tournamentUrl, setTournamentUrl] = useState("");
    const [tournamentTitle, setTournamentTitle] = useState("");
    const [tournamentFormat, setTournamentFormat] = useState("Arena • Blitz");
    const [tournamentTimeControl, setTournamentTimeControl] = useState("");
    const [tournamentStatus, setTournamentStatus] = useState<TournamentStatusKind>("upcoming");
    const [tournamentFeatured, setTournamentFeatured] = useState(true);
    const [previewMessage, setPreviewMessage] = useState("");
    const [isPreviewingTournament, setIsPreviewingTournament] = useState(false);
    const [tournamentFormError, setTournamentFormError] = useState("");
    const [isSavingTournament, setIsSavingTournament] = useState(false);
    const [updatingTournamentId, setUpdatingTournamentId] = useState<number | null>(null);
    const [deletingTournamentId, setDeletingTournamentId] = useState<number | null>(null);

    useEffect(() => {
        const token = sessionStorage.getItem(TOKEN_KEY);
        if (!token) {
            onExit();
            return;
        }
        let cancelled = false;
        async function loadData() {
            try {
                const [playersRes, announcementsRes, tournamentsRes] = await Promise.all([
                    fetch(`${BACKEND_URL}/api/admin/players`, {
                        headers: { Authorization: `Bearer ${token}` },
                    }),
                    fetch(`${BACKEND_URL}/api/announcements`),
                    fetch(`${BACKEND_URL}/api/admin/tournaments`, {
                        headers: { Authorization: `Bearer ${token}` },
                    }),
                ]);

                if (cancelled) return;
                if (playersRes.status === 401 || tournamentsRes.status === 401) {
                    sessionStorage.removeItem(TOKEN_KEY);
                    onExit();
                    return;
                }

                const playersData = await playersRes.json();
                if (!playersRes.ok) {
                    setErrorMessage(playersData.error || "Could not load players");
                    setIsLoading(false);
                    return;
                }

                const announcementsData = announcementsRes.ok
                    ? await announcementsRes.json().catch(() => ({ announcements: [] }))
                    : { announcements: [] };

                const tournamentsData = tournamentsRes.ok
                    ? await tournamentsRes.json().catch(() => ({ tournaments: [] }))
                    : { tournaments: [] };

                if (cancelled) return;
                setPlayers(playersData.players ?? []);
                setAnnouncements(announcementsData.announcements ?? []);
                setTournaments(tournamentsData.tournaments ?? []);
                setIsLoading(false);
            } catch {
                if (cancelled) return;
                setErrorMessage("Could not reach the server. Is the backend running?");
                setIsLoading(false);
            }
        }
        loadData();
        return () => {
            cancelled = true;
        };
    }, [onExit]);

    function signOut() {
        sessionStorage.removeItem(TOKEN_KEY);
        onExit();
    }

    function resetForm() {
        setEditingId(null);
        setTitle("");
        setContent("");
        setType("General");
        setFormError("");
    }

    function startEdit(announcement: Announcement) {
        setEditingId(announcement.id);
        setTitle(announcement.title);
        setContent(announcement.content);
        setType(announcement.type);
        setFormError("");
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    async function handleSaveAnnouncement(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const token = sessionStorage.getItem(TOKEN_KEY);
        if (!token) {
            onExit();
            return;
        }

        setFormError("");
        setIsSaving(true);
        try {
            const isEditing = editingId !== null;
            const endpoint = isEditing
                ? `${BACKEND_URL}/api/admin/announcements/${editingId}`
                : `${BACKEND_URL}/api/admin/announcements`;

            const response = await fetch(endpoint, {
                method: isEditing ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ title, content, type }),
            });

            if (response.status === 401) {
                sessionStorage.removeItem(TOKEN_KEY);
                onExit();
                return;
            }

            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                setFormError(data.error || "Could not save announcement");
                setIsSaving(false);
                return;
            }

            const saved: Announcement = data.announcement;
            if (isEditing) {
                setAnnouncements((prev) =>
                    prev.map((item) => (item.id === saved.id ? saved : item))
                );
            } else {
                setAnnouncements((prev) => [saved, ...prev]);
            }
            resetForm();
        } catch {
            setFormError("Could not reach the server. Is the backend running?");
        } finally {
            setIsSaving(false);
        }
    }

    async function handleDeleteAnnouncement(id: number) {
        const token = sessionStorage.getItem(TOKEN_KEY);
        if (!token) {
            onExit();
            return;
        }

        setFormError("");
        setDeletingId(id);
        try {
            const response = await fetch(`${BACKEND_URL}/api/admin/announcements/${id}`, {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (response.status === 401) {
                sessionStorage.removeItem(TOKEN_KEY);
                onExit();
                return;
            }

            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                setFormError(data.error || "Could not delete announcement");
                setDeletingId(null);
                return;
            }

            setAnnouncements((prev) => prev.filter((item) => item.id !== id));
            if (editingId === id) {
                resetForm();
            }
        } catch {
            setFormError("Could not reach the server. Is the backend running?");
        } finally {
            setDeletingId(null);
        }
    }

    function resetTournamentForm() {
        setEditingTournamentId(null);
        setTournamentUrl("");
        setTournamentTitle("");
        setTournamentFormat("Arena • Blitz");
        setTournamentTimeControl("");
        setTournamentStatus("upcoming");
        setTournamentFeatured(true);
        setPreviewMessage("");
        setTournamentFormError("");
    }

    function startEditTournament(item: TournamentRecord) {
        setEditingTournamentId(item.id);
        setTournamentUrl(item.chesscom_url);
        setTournamentTitle(item.title);
        setTournamentFormat(item.format || "Arena • Blitz");
        setTournamentTimeControl(item.time_control || "");
        setTournamentStatus(item.status);
        setTournamentFeatured(item.is_featured);
        setPreviewMessage("");
        setTournamentFormError("");
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    async function handlePreviewTournament() {
        const token = sessionStorage.getItem(TOKEN_KEY);
        if (!token) {
            onExit();
            return;
        }
        setTournamentFormError("");
        setPreviewMessage("");
        setIsPreviewingTournament(true);
        try {
            const response = await fetch(`${BACKEND_URL}/api/admin/tournaments/preview`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ url: tournamentUrl }),
            });
            if (response.status === 401) {
                sessionStorage.removeItem(TOKEN_KEY);
                onExit();
                return;
            }
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                setTournamentFormError(data.error || "Could not inspect Chess.com tournament");
                return;
            }

            setTournamentUrl(data.chesscom_url || tournamentUrl);
            if (data.apiAvailable) {
                if (data.title) setTournamentTitle(data.title);
                if (data.format) setTournamentFormat(data.format);
                if (data.time_control) setTournamentTimeControl(data.time_control);
                if (data.status) setTournamentStatus(data.status);
                setPreviewMessage(`Synced from Chess.com PubAPI (${data.playerCount} players indexed).`);
            } else {
                setPreviewMessage("Private or unindexed Chess.com event — Midnight Chess will use all registered Chess.com players as the roster.");
            }
        } catch {
            setTournamentFormError("Could not reach the server. Is the backend running?");
        } finally {
            setIsPreviewingTournament(false);
        }
    }

    async function handleSaveTournament(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const token = sessionStorage.getItem(TOKEN_KEY);
        if (!token) {
            onExit();
            return;
        }
        setTournamentFormError("");
        setIsSavingTournament(true);
        try {
            const isEditing = editingTournamentId !== null;
            const endpoint = isEditing
                ? `${BACKEND_URL}/api/admin/tournaments/${editingTournamentId}`
                : `${BACKEND_URL}/api/admin/tournaments`;

            const response = await fetch(endpoint, {
                method: isEditing ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    chesscom_url: tournamentUrl,
                    title: tournamentTitle,
                    format: tournamentFormat,
                    time_control: tournamentTimeControl,
                    status: tournamentStatus,
                    is_featured: tournamentFeatured,
                }),
            });

            if (response.status === 401) {
                sessionStorage.removeItem(TOKEN_KEY);
                onExit();
                return;
            }
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                setTournamentFormError(data.error || "Could not save tournament");
                return;
            }

            const saved: TournamentRecord = data.tournament;
            setTournaments((prev) => {
                const updated = isEditing
                    ? prev.map((item) => (item.id === saved.id ? saved : item))
                    : [saved, ...prev];
                return saved.is_featured
                    ? updated.map((item) => ({ ...item, is_featured: item.id === saved.id }))
                    : updated;
            });
            resetTournamentForm();
        } catch {
            setTournamentFormError("Could not reach the server. Is the backend running?");
        } finally {
            setIsSavingTournament(false);
        }
    }

    async function handleQuickUpdateTournament(
        item: TournamentRecord,
        patch: Partial<Pick<TournamentRecord, "status" | "is_featured">>
    ) {
        const token = sessionStorage.getItem(TOKEN_KEY);
        if (!token) {
            onExit();
            return;
        }
        setUpdatingTournamentId(item.id);
        setTournamentFormError("");
        try {
            const response = await fetch(`${BACKEND_URL}/api/admin/tournaments/${item.id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(patch),
            });
            if (response.status === 401) {
                sessionStorage.removeItem(TOKEN_KEY);
                onExit();
                return;
            }
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                setTournamentFormError(data.error || "Could not update tournament");
                return;
            }
            const saved: TournamentRecord = data.tournament;
            setTournaments((prev) =>
                prev.map((row) => {
                    if (row.id === saved.id) return saved;
                    return saved.is_featured ? { ...row, is_featured: false } : row;
                })
            );
        } catch {
            setTournamentFormError("Could not reach the server. Is the backend running?");
        } finally {
            setUpdatingTournamentId(null);
        }
    }

    async function handleDeleteTournament(id: number) {
        const token = sessionStorage.getItem(TOKEN_KEY);
        if (!token) {
            onExit();
            return;
        }
        setDeletingTournamentId(id);
        setTournamentFormError("");
        try {
            const response = await fetch(`${BACKEND_URL}/api/admin/tournaments/${id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });
            if (response.status === 401) {
                sessionStorage.removeItem(TOKEN_KEY);
                onExit();
                return;
            }
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                setTournamentFormError(data.error || "Could not delete tournament");
                return;
            }
            setTournaments((prev) => prev.filter((item) => item.id !== id));
            if (editingTournamentId === id) {
                resetTournamentForm();
            }
        } catch {
            setTournamentFormError("Could not reach the server. Is the backend running?");
        } finally {
            setDeletingTournamentId(null);
        }
    }

    return (
        <div className="min-h-screen px-4 py-8 sm:px-6 lg:px-10">
            <header className="mx-auto mb-6 flex max-w-6xl flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-sm tracking-wide text-mc-text-muted">Midnight Chess</p>
                    <h1 className="mt-1 text-3xl font-semibold text-white">
                        {activeTab === "players"
                            ? "Players"
                            : activeTab === "announcements"
                              ? "Announcements"
                              : "Tournaments"}
                    </h1>
                    <p className="mt-1 text-sm text-mc-text-secondary">
                        {isLoading
                            ? "Loading admin data…"
                            : activeTab === "players"
                              ? `${players.length} registered ${players.length === 1 ? "player" : "players"}`
                              : activeTab === "announcements"
                                ? `${announcements.length} published ${announcements.length === 1 ? "announcement" : "announcements"}`
                                : `${tournaments.length} linked ${tournaments.length === 1 ? "tournament" : "tournaments"}`}
                    </p>
                </div>
                <button className="btn btn-outline w-full sm:w-auto" type="button" onClick={signOut}>
                    <LogOut className="size-4" />
                    Sign out
                </button>
            </header>

            <div className="mx-auto mb-8 flex max-w-6xl flex-wrap gap-2">
                <button
                    type="button"
                    onClick={() => setActiveTab("players")}
                    className={`btn text-sm ${activeTab === "players" ? "btn-primary" : "btn-outline"}`}
                >
                    <Users className="size-4" />
                    Players ({players.length})
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab("announcements")}
                    className={`btn text-sm ${activeTab === "announcements" ? "btn-primary" : "btn-outline"}`}
                >
                    <Megaphone className="size-4" />
                    Announcements ({announcements.length})
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab("tournaments")}
                    className={`btn text-sm ${activeTab === "tournaments" ? "btn-primary" : "btn-outline"}`}
                >
                    <Trophy className="size-4" />
                    Tournaments ({tournaments.length})
                </button>
            </div>

            {isLoading && (
                <div className="mx-auto flex max-w-6xl justify-center py-24">
                    <div className="flex gap-2">
                        <div className="size-2.5 animate-[mc-dot-jump_0.6s_infinite] rounded-full bg-blue-500" />
                        <div className="size-2.5 animate-[mc-dot-jump_0.6s_infinite] rounded-full bg-blue-500" style={{ animationDelay: "0.2s" }} />
                        <div className="size-2.5 animate-[mc-dot-jump_0.6s_infinite] rounded-full bg-blue-500" style={{ animationDelay: "0.4s" }} />
                    </div>
                </div>
            )}

            {!isLoading && errorMessage && (
                <p className="mx-auto max-w-6xl text-center text-red-400">{errorMessage}</p>
            )}

            {!isLoading && !errorMessage && activeTab === "players" && players.length === 0 && (
                <div className="card mx-auto flex max-w-md flex-col items-center gap-3 px-6 py-12 text-center">
                    <Users className="size-8 text-mc-text-muted" />
                    <p className="text-lg text-white">No players yet</p>
                    <p className="text-sm text-mc-text-secondary">Confirmed signups will show up here.</p>
                </div>
            )}

            {!isLoading && !errorMessage && activeTab === "players" && players.length > 0 && (
                <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {players.map((player, index) => {
                        const isChessCom = player.platform === "chess.com";
                        return (
                            <motion.article
                                key={`${player.username}-${player.platform_username}-${index}`}
                                className="card flex flex-col gap-4 p-5"
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.4) }}
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="truncate text-lg font-semibold text-white">@{player.username}</p>
                                        <p className="truncate text-sm text-mc-text-secondary">{player.platform_username}</p>
                                    </div>
                                    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${isChessCom ? "border-green-500/30 text-green-400" : "border-white/15 text-white"}`}>
                                        {isChessCom ? <img src={chessCom} alt="" className="size-4 object-contain" /> : <LichessMark />}
                                        {player.platform}
                                    </span>
                                </div>
                                <div className="flex gap-2">
                                    <Rating label="Rapid" value={player.rapid} icon={rapidIcon} />
                                    <Rating label="Blitz" value={player.blitz} icon={blitzIcon} />
                                    <Rating label="Bullet" value={player.bullet} icon={bulletIcon} />
                                </div>
                            </motion.article>
                        );
                    })}
                </div>
            )}

            {!isLoading && !errorMessage && activeTab === "announcements" && (
                <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 lg:grid-cols-5">
                    <form
                        onSubmit={handleSaveAnnouncement}
                        className="card flex h-fit flex-col gap-4 p-5 sm:p-6 lg:col-span-2"
                    >
                        <div className="flex items-center justify-between gap-2">
                            <h2 className="text-lg font-semibold text-white">
                                {editingId !== null ? "Edit Announcement" : "New Announcement"}
                            </h2>
                            {editingId !== null && (
                                <button
                                    type="button"
                                    onClick={resetForm}
                                    className="text-xs text-mc-text-secondary hover:text-white"
                                >
                                    Cancel edit
                                </button>
                            )}
                        </div>

                        <div>
                            <label className="form-label" htmlFor="announcement-title">Title</label>
                            <input
                                id="announcement-title"
                                className="input"
                                type="text"
                                maxLength={150}
                                required
                                placeholder="e.g. Friday Rapid Swiss Registration Open"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                            />
                        </div>

                        <div>
                            <span className="form-label">Type</span>
                            <div className="grid grid-cols-3 gap-2">
                                {ANNOUNCEMENT_TYPES.map((option) => {
                                    const active = type === option;
                                    return (
                                        <button
                                            key={option}
                                            type="button"
                                            onClick={() => setType(option)}
                                            className={`rounded-lg border px-3 py-2 text-xs font-medium transition-all ${
                                                active
                                                    ? ANNOUNCEMENT_BADGE_STYLES[option]
                                                    : "border-white/10 bg-white/[0.03] text-mc-text-secondary hover:border-white/20 hover:text-white"
                                            }`}
                                        >
                                            {option}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div>
                            <label className="form-label" htmlFor="announcement-content">Content</label>
                            <textarea
                                id="announcement-content"
                                className="input form-textarea min-h-32 resize-y"
                                maxLength={2000}
                                required
                                placeholder="Write a short update for Midnight Chess players..."
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                            />
                        </div>

                        {formError && (
                            <p className="text-sm text-red-400">{formError}</p>
                        )}

                        <button
                            type="submit"
                            className="btn btn-primary w-full"
                            disabled={isSaving}
                        >
                            <Plus className="size-4" />
                            {isSaving
                                ? "Saving…"
                                : editingId !== null
                                  ? "Save Changes"
                                  : "Publish Announcement"}
                        </button>
                    </form>

                    <div className="flex flex-col gap-4 lg:col-span-3">
                        {announcements.length === 0 ? (
                            <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center">
                                <Megaphone className="size-8 text-mc-text-muted" />
                                <p className="text-lg text-white">No announcements published</p>
                                <p className="text-sm text-mc-text-secondary">
                                    Use the form to share tournament updates or important notices.
                                </p>
                            </div>
                        ) : (
                            announcements.map((item) => (
                                <article
                                    key={item.id}
                                    className={`card flex flex-col gap-3 p-5 ${
                                        item.type === "Important"
                                            ? "border-amber-400/35 bg-gradient-to-br from-amber-500/[0.08] via-mc-bg-surface to-violet-500/[0.06]"
                                            : ""
                                    }`}
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span
                                                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${ANNOUNCEMENT_BADGE_STYLES[item.type]}`}
                                            >
                                                {item.type}
                                            </span>
                                            <span className="text-xs text-mc-text-muted">
                                                {formatAnnouncementDate(item.created_at)}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => startEdit(item)}
                                                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-mc-text-secondary transition-colors hover:border-white/20 hover:text-white"
                                            >
                                                <Pencil className="size-3.5" />
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                disabled={deletingId === item.id}
                                                onClick={() => handleDeleteAnnouncement(item.id)}
                                                className="inline-flex items-center gap-1 rounded-lg border border-red-400/20 bg-red-500/10 px-2.5 py-1.5 text-xs text-red-300 transition-colors hover:border-red-400/40 hover:bg-red-500/20 disabled:opacity-50"
                                            >
                                                <Trash2 className="size-3.5" />
                                                {deletingId === item.id ? "Deleting…" : "Delete"}
                                            </button>
                                        </div>
                                    </div>
                                    <h3 className="text-base font-semibold text-white">{item.title}</h3>
                                    <p className="whitespace-pre-line text-sm leading-relaxed text-mc-text-secondary">
                                        {item.content}
                                    </p>
                                </article>
                            ))
                        )}
                    </div>
                </div>
            )}

            {!isLoading && !errorMessage && activeTab === "tournaments" && (
                <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 lg:grid-cols-5">
                    <form
                        onSubmit={handleSaveTournament}
                        className="card flex h-fit flex-col gap-4 p-5 sm:p-6 lg:col-span-2"
                    >
                        <div className="flex items-center justify-between gap-2">
                            <h2 className="text-lg font-semibold text-white">
                                {editingTournamentId !== null ? "Edit Tournament" : "Link Chess.com Tournament"}
                            </h2>
                            {editingTournamentId !== null && (
                                <button
                                    type="button"
                                    onClick={resetTournamentForm}
                                    className="text-xs text-mc-text-secondary hover:text-white"
                                >
                                    Cancel edit
                                </button>
                            )}
                        </div>

                        <div>
                            <label className="form-label" htmlFor="tournament-url">
                                Chess.com Tournament URL or ID
                            </label>
                            <div className="flex gap-2">
                                <input
                                    id="tournament-url"
                                    className="input flex-1"
                                    type="text"
                                    required
                                    placeholder="https://www.chess.com/tournament/live/..."
                                    value={tournamentUrl}
                                    onChange={(e) => setTournamentUrl(e.target.value)}
                                />
                                <button
                                    type="button"
                                    onClick={handlePreviewTournament}
                                    disabled={isPreviewingTournament || !tournamentUrl.trim()}
                                    className="btn btn-outline shrink-0 !px-3 text-xs"
                                >
                                    <RefreshCw className={`size-3.5 ${isPreviewingTournament ? "animate-spin" : ""}`} />
                                    Fetch
                                </button>
                            </div>
                            {previewMessage && (
                                <p className="mt-1.5 text-xs text-indigo-300">{previewMessage}</p>
                            )}
                        </div>

                        <div>
                            <label className="form-label" htmlFor="tournament-title">Title</label>
                            <input
                                id="tournament-title"
                                className="input"
                                type="text"
                                maxLength={150}
                                required
                                placeholder="e.g. Midnight Blitz Arena #1"
                                value={tournamentTitle}
                                onChange={(e) => setTournamentTitle(e.target.value)}
                            />
                        </div>

                        <div>
                            <span className="form-label">Format (Rapid / Blitz / Bullet)</span>
                            <div className="grid grid-cols-2 gap-1.5">
                                {TOURNAMENT_FORMAT_PRESETS.map((preset) => {
                                    const active = tournamentFormat === preset;
                                    return (
                                        <button
                                            key={preset}
                                            type="button"
                                            onClick={() => setTournamentFormat(preset)}
                                            className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                                                active
                                                    ? "border-indigo-400/45 bg-indigo-500/20 text-indigo-200"
                                                    : "border-white/10 bg-white/[0.03] text-mc-text-secondary hover:border-white/20 hover:text-white"
                                            }`}
                                        >
                                            {preset}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="form-label" htmlFor="tournament-time-control">
                                    Time Control
                                </label>
                                <input
                                    id="tournament-time-control"
                                    className="input"
                                    type="text"
                                    maxLength={40}
                                    placeholder="e.g. 5+0 or 10+0"
                                    value={tournamentTimeControl}
                                    onChange={(e) => setTournamentTimeControl(e.target.value)}
                                />
                            </div>

                            <div>
                                <label className="form-label" htmlFor="tournament-status">
                                    Status
                                </label>
                                <select
                                    id="tournament-status"
                                    className="input"
                                    value={tournamentStatus}
                                    onChange={(e) => setTournamentStatus(e.target.value as TournamentStatusKind)}
                                >
                                    <option value="upcoming">Upcoming</option>
                                    <option value="in_progress">Live Now</option>
                                    <option value="finished">Finished</option>
                                </select>
                            </div>
                        </div>

                        <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm text-white">
                            <input
                                type="checkbox"
                                checked={tournamentFeatured}
                                onChange={(e) => setTournamentFeatured(e.target.checked)}
                                className="size-4 accent-indigo-500"
                            />
                            Show as active tournament on User Dashboard
                        </label>

                        {tournamentFormError && (
                            <p className="text-sm text-red-400">{tournamentFormError}</p>
                        )}

                        <button
                            type="submit"
                            className="btn btn-primary w-full"
                            disabled={isSavingTournament}
                        >
                            <Plus className="size-4" />
                            {isSavingTournament
                                ? "Saving…"
                                : editingTournamentId !== null
                                  ? "Save Tournament"
                                  : "Publish Tournament"}
                        </button>
                    </form>

                    <div className="flex flex-col gap-4 lg:col-span-3">
                        {tournaments.length === 0 ? (
                            <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center">
                                <Trophy className="size-8 text-mc-text-muted" />
                                <p className="text-lg text-white">No tournaments linked yet</p>
                                <p className="text-sm text-mc-text-secondary">
                                    Create a Rapid, Blitz, or Bullet tournament on Chess.com and paste its link here.
                                </p>
                            </div>
                        ) : (
                            tournaments.map((item) => (
                                <article
                                    key={item.id}
                                    className={`card flex flex-col gap-3 p-5 ${
                                        item.is_featured
                                            ? "border-indigo-400/40 bg-gradient-to-br from-indigo-500/[0.09] via-mc-bg-surface to-emerald-500/[0.05]"
                                            : ""
                                    }`}
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span
                                                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${TOURNAMENT_STATUS_BADGE_STYLES[item.status]}`}
                                            >
                                                {TOURNAMENT_STATUS_LABELS[item.status]}
                                            </span>
                                            {item.is_featured && (
                                                <span className="inline-flex items-center gap-1 rounded-full border border-indigo-400/35 bg-indigo-500/15 px-2.5 py-0.5 text-xs font-medium text-indigo-200">
                                                    <Star className="size-3" />
                                                    Featured
                                                </span>
                                            )}
                                            <span className="text-xs text-mc-text-muted">
                                                {item.format}
                                                {item.time_control ? ` • ${item.time_control}` : ""}
                                            </span>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2">
                                            <a
                                                href={item.chesscom_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-mc-text-secondary transition-colors hover:border-white/20 hover:text-white"
                                            >
                                                <ExternalLink className="size-3.5" />
                                                Chess.com
                                            </a>
                                            <button
                                                type="button"
                                                onClick={() => startEditTournament(item)}
                                                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-mc-text-secondary transition-colors hover:border-white/20 hover:text-white"
                                            >
                                                <Pencil className="size-3.5" />
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                disabled={deletingTournamentId === item.id}
                                                onClick={() => handleDeleteTournament(item.id)}
                                                className="inline-flex items-center gap-1 rounded-lg border border-red-400/20 bg-red-500/10 px-2.5 py-1.5 text-xs text-red-300 transition-colors hover:border-red-400/40 hover:bg-red-500/20 disabled:opacity-50"
                                            >
                                                <Trash2 className="size-3.5" />
                                                {deletingTournamentId === item.id ? "Deleting…" : "Delete"}
                                            </button>
                                        </div>
                                    </div>

                                    <h3 className="text-base font-semibold text-white">{item.title}</h3>
                                    <p className="truncate text-xs text-mc-text-muted">{item.chesscom_url}</p>

                                    <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                                        {!item.is_featured && (
                                            <button
                                                type="button"
                                                disabled={updatingTournamentId === item.id}
                                                onClick={() => handleQuickUpdateTournament(item, { is_featured: true })}
                                                className="rounded-lg border border-indigo-400/30 bg-indigo-500/15 px-2.5 py-1 text-xs font-medium text-indigo-200 hover:bg-indigo-500/25 disabled:opacity-50"
                                            >
                                                Set Featured
                                            </button>
                                        )}
                                        {(["upcoming", "in_progress", "finished"] as const).map((statusOption) => (
                                            <button
                                                key={statusOption}
                                                type="button"
                                                disabled={updatingTournamentId === item.id || item.status === statusOption}
                                                onClick={() => handleQuickUpdateTournament(item, { status: statusOption })}
                                                className={`rounded-lg border px-2.5 py-1 text-xs transition-colors ${
                                                    item.status === statusOption
                                                        ? TOURNAMENT_STATUS_BADGE_STYLES[statusOption]
                                                        : "border-white/10 bg-white/[0.03] text-mc-text-secondary hover:border-white/20 hover:text-white"
                                                }`}
                                            >
                                                {TOURNAMENT_STATUS_LABELS[statusOption]}
                                            </button>
                                        ))}
                                    </div>
                                </article>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
