import { useCallback, useEffect, useState, type ReactNode } from "react";
import { AlertCircle, CircleCheck, Clock, ExternalLink, Flag, LogOut, Megaphone, Trash2, Trophy, UserRound } from "lucide-react";
import { motion } from "motion/react";
import GradientAvatar from "./GradientAvatar.tsx";
import LiveTournamentSection from "./components/LiveTournamentSection.tsx";
import rapidIcon from "./assets/rapid.png";
import blitzIcon from "./assets/blitz.png";
import bulletIcon from "./assets/bullet.png";
import chessComIcon from "./assets/chess_com_png.png";
import { BACKEND_URL } from "./config.ts";
import {
    ANNOUNCEMENT_BADGE_STYLES,
    formatAnnouncementDate,
    type Announcement,
} from "./announcements.ts";
import type {
    ActiveTournamentInfo,
    ActiveTournamentResponse,
    TournamentPlayer,
    ViewerTournamentStatus,
} from "./tournaments.ts";

type PlayerProfile = {
    platform: string;
    platform_username: string;
    rapid: number;
    blitz: number;
    bullet: number;
};

type DiscordUser = {
    id: string;
    username: string;
    avatar: string | null;
    player: PlayerProfile | null;
};

type TournamentView =
    | { status: "not_registered"; url?: string }
    | { status: "lichess_account"; url?: string }
    | { status: "pending" }
    | { status: "registered"; title?: string; url?: string }
    | { status: "in_progress"; round?: number; title?: string; url?: string }
    | { status: "completed"; title?: string; url?: string };

function discordAvatarUrl(user: DiscordUser) {
    if (!user.avatar) return undefined;
    const ext = user.avatar.startsWith("a_") ? "gif" : "png";
    return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${ext}?size=128`;
}

function LichessMark() {
    return (
        <svg className="size-4 fill-white" role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M10.457 6.161a.237.237 0 0 0-.296.165c-.8 2.785 2.819 5.579 5.214 7.428.653.504 1.216.939 1.591 1.292 1.745 1.642 2.564 2.851 2.733 3.178a.24.24 0 0 0 .275.122c.047-.013 4.726-1.3 3.934-4.574a.257.257 0 0 0-.023-.06L18.204 3.407 18.93.295a.24.24 0 0 0-.262-.293c-1.7.201-3.115.435-4.5 1.425-4.844-.323-8.718.9-11.213 3.539C.334 7.737-.246 11.515.085 14.128c.763 5.655 5.191 8.631 9.081 9.532.993.229 1.974.34 2.923.34 3.344 0 6.297-1.381 7.946-3.85a.24.24 0 0 0-.372-.3c-3.411 3.527-9.002 4.134-13.296 1.444-4.485-2.81-6.202-8.41-3.91-12.749C4.741 4.221 8.801 2.362 13.888 3.31c.056.01.115 0 .165-.029l.335-.197c.926-.546 1.961-1.157 2.873-1.279l-.694 1.993a.243.243 0 0 0 .02.202l6.082 10.192c-.193 2.028-1.706 2.506-2.226 2.611-.287-.645-.814-1.364-2.306-2.803-.422-.407-1.21-.941-2.124-1.56-2.364-1.601-5.937-4.02-5.391-5.984a.239.239 0 0 0-.165-.295z" />
        </svg>
    );
}

function RatingBadge({ label, value, icon }: { label: string; value: number; icon: string }) {
    return (
        <div className="flex flex-1 flex-col items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-3 transition-colors duration-200 hover:border-white/20 hover:bg-white/[0.07]">
            <p className="flex items-center gap-1.5 text-xs text-mc-text-secondary">
                <img src={icon} alt="" className="size-4" />
                {label}
            </p>
            <p className="text-lg font-semibold tracking-tight text-white">{value}</p>
        </div>
    );
}

function StatusBlock(props: { icon: ReactNode; tone: string; title: string; detail: string }) {
    return (
        <div className="flex items-start gap-3.5 rounded-xl border border-white/10 bg-white/[0.04] p-4">
            <span className={`mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 ${props.tone}`}>
                {props.icon}
            </span>
            <div>
                <p className="font-medium text-white">{props.title}</p>
                <p className="mt-1 text-sm text-mc-text-secondary">{props.detail}</p>
            </div>
        </div>
    );
}

function TournamentStatus({ tournament }: { tournament: TournamentView | null }) {
    if (!tournament) {
        return (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-8 text-center">
                <span className="inline-flex size-11 items-center justify-center rounded-full border border-indigo-400/20 bg-indigo-500/10">
                    <Trophy className="size-5 text-indigo-300" />
                </span>
                <p className="text-sm font-medium text-mc-text-secondary sm:text-base">
                    No active tournament participation yet.
                </p>
            </div>
        );
    }

    if (tournament.status === "not_registered") {
        return (
            <div className="flex flex-col gap-3">
                <StatusBlock
                    icon={<UserRound className="size-5" />}
                    tone="text-mc-text-secondary"
                    title="Not registered"
                    detail="Registration is open on Chess.com. Join the Midnight Chess tournament to appear in the live roster."
                />
                {tournament.url && (
                    <a
                        href={tournament.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary w-full text-sm"
                    >
                        Join on Chess.com
                        <ExternalLink className="size-4" />
                    </a>
                )}
            </div>
        );
    }

    if (tournament.status === "lichess_account") {
        return (
            <StatusBlock
                icon={<UserRound className="size-5" />}
                tone="text-amber-300"
                title="Chess.com tournament active"
                detail="Your linked profile is on Lichess, so you can spectate Chess.com players below."
            />
        );
    }

    if (tournament.status === "pending") {
        return (
            <StatusBlock
                icon={<Clock className="size-5" />}
                tone="text-amber-300"
                title="Pending"
                detail="Your registration is awaiting approval."
            />
        );
    }

    if (tournament.status === "registered") {
        return (
            <StatusBlock
                icon={<CircleCheck className="size-5" />}
                tone="text-emerald-400"
                title="Registered"
                detail={
                    tournament.title
                        ? `Your place in ${tournament.title} is confirmed.`
                        : "Your place in the tournament is confirmed."
                }
            />
        );
    }

    if (tournament.status === "in_progress") {
        return (
            <div className="flex flex-col gap-3">
                <StatusBlock
                    icon={<Flag className="size-5" />}
                    tone="text-sky-300"
                    title="In progress"
                    detail={
                        tournament.title
                            ? `${tournament.title} is live now on Chess.com.`
                            : tournament.round
                              ? `Current round: ${tournament.round}`
                              : "A round is currently underway."
                    }
                />
                {tournament.url && (
                    <a
                        href={tournament.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-outline w-full text-sm"
                    >
                        Open Live Tournament
                        <ExternalLink className="size-4" />
                    </a>
                )}
            </div>
        );
    }

    return (
        <StatusBlock
            icon={<Trophy className="size-5" />}
            tone="text-violet-300"
            title="Completed"
            detail={tournament.title ? `${tournament.title} has finished.` : "This tournament has finished."}
        />
    );
}

function mapViewerStatusToView(
    tournament: ActiveTournamentInfo | null,
    viewerStatus: ViewerTournamentStatus | null
): TournamentView | null {
    if (!tournament || !viewerStatus || viewerStatus.state === "no_tournament") {
        return null;
    }
    if (viewerStatus.state === "lichess_account") {
        return { status: "lichess_account", url: tournament.chesscom_url };
    }
    if (viewerStatus.state === "in_progress") {
        return { status: "in_progress", title: tournament.title, url: tournament.chesscom_url };
    }
    if (viewerStatus.state === "completed") {
        return { status: "completed", title: tournament.title, url: tournament.chesscom_url };
    }
    if (viewerStatus.state === "registered") {
        return { status: "registered", title: tournament.title, url: tournament.chesscom_url };
    }
    if (viewerStatus.state === "not_registered" || viewerStatus.state === "no_profile") {
        return { status: "not_registered", url: tournament.chesscom_url };
    }
    return null;
}

export default function UserDashboard(props: { onRequireAuth?: () => void }) {
    const [user, setUser] = useState<DiscordUser | null>(null);
    const [announcements, setAnnouncements] = useState<Announcement[]>([]);
    const [activeTournament, setActiveTournament] = useState<ActiveTournamentInfo | null>(null);
    const [tournamentPlayers, setTournamentPlayers] = useState<TournamentPlayer[]>([]);
    const [viewerStatus, setViewerStatus] = useState<ViewerTournamentStatus | null>(null);
    const [isRefreshingTournament, setIsRefreshingTournament] = useState(false);
    const [showAllAnnouncements, setShowAllAnnouncements] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isSigningOut, setIsSigningOut] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [isDeletingAccount, setIsDeletingAccount] = useState(false);
    const [deleteError, setDeleteError] = useState("");
    const { onRequireAuth } = props;

    const tournament = mapViewerStatusToView(activeTournament, viewerStatus);

    function redirectToLogin() {
        if (onRequireAuth) {
            onRequireAuth();
        } else {
            window.location.replace("/login");
        }
    }

    useEffect(() => {
        let cancelled = false;
        async function loadUser() {
            try {
                const response = await fetch(`${BACKEND_URL}/api/auth/discord/me`, {
                    credentials: "include",
                });
                if (cancelled) return;

                if (response.status === 401) {
                    if (onRequireAuth) {
                        onRequireAuth();
                    } else {
                        window.location.replace("/login");
                    }
                    return;
                }

                const data = await response.json().catch(() => null);
                if (cancelled) return;

                if (!response.ok || !data?.username) {
                    setUser(null);
                    setErrorMessage("Could not load your account.");
                    setIsLoading(false);
                    return;
                }

                const [announcementsRes, tournamentRes] = await Promise.all([
                    fetch(`${BACKEND_URL}/api/announcements`).catch(() => null),
                    fetch(`${BACKEND_URL}/api/tournaments/active`, {
                        credentials: "include",
                    }).catch(() => null),
                ]);

                const announcementsData =
                    announcementsRes && announcementsRes.ok
                        ? await announcementsRes.json().catch(() => ({ announcements: [] }))
                        : { announcements: [] };

                const tournamentData: ActiveTournamentResponse | null =
                    tournamentRes && tournamentRes.ok
                        ? await tournamentRes.json().catch(() => null)
                        : null;

                if (cancelled) return;
                setUser({
                    id: String(data.id),
                    username: data.username,
                    avatar: data.avatar ?? null,
                    player: data.player ?? null,
                });
                setAnnouncements(announcementsData.announcements ?? []);
                setActiveTournament(tournamentData?.tournament ?? null);
                setTournamentPlayers(tournamentData?.players ?? []);
                setViewerStatus(tournamentData?.viewerStatus ?? null);
                setIsLoading(false);
            } catch {
                if (cancelled) return;
                setErrorMessage("Could not reach the server. Is the backend running?");
                setIsLoading(false);
            }
        }
        loadUser();
        return () => {
            cancelled = true;
        };
    }, [onRequireAuth]);

    const refreshTournament = useCallback(async () => {
        setIsRefreshingTournament(true);
        try {
            const response = await fetch(`${BACKEND_URL}/api/tournaments/active`, {
                credentials: "include",
            });
            if (response.status === 401) {
                if (onRequireAuth) {
                    onRequireAuth();
                } else {
                    window.location.replace("/login");
                }
                return;
            }
            if (!response.ok) return;
            const tournamentData: ActiveTournamentResponse | null = await response.json().catch(() => null);
            if (!tournamentData) return;
            setActiveTournament(tournamentData.tournament ?? null);
            setTournamentPlayers(tournamentData.players ?? []);
            setViewerStatus(tournamentData.viewerStatus ?? null);
        } catch {
            // Keep existing tournament snapshot if background refresh fails
        } finally {
            setIsRefreshingTournament(false);
        }
    }, [onRequireAuth]);

    useEffect(() => {
        if (!user || activeTournament?.status !== "in_progress") {
            return;
        }
        const intervalId = window.setInterval(() => {
            if (document.visibilityState === "visible") {
                void refreshTournament();
            }
        }, 25_000);
        return () => window.clearInterval(intervalId);
    }, [user, activeTournament?.status, refreshTournament]);

    async function handleSignOut() {
        setIsSigningOut(true);
        try {
            await fetch(`${BACKEND_URL}/api/auth/logout`, {
                method: "POST",
                credentials: "include",
            });
        } catch {
            // Redirect to login even if request fails
        }
        redirectToLogin();
    }

    async function handleDeleteAccount() {
        setDeleteError("");
        setIsDeletingAccount(true);
        try {
            const response = await fetch(`${BACKEND_URL}/api/auth/account`, {
                method: "DELETE",
                credentials: "include",
            });

            if (response.status === 401) {
                redirectToLogin();
                return;
            }

            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                setDeleteError(data.error || "Could not delete your account.");
                setIsDeletingAccount(false);
                return;
            }

            redirectToLogin();
        } catch {
            setDeleteError("Could not reach the server. Is the backend running?");
            setIsDeletingAccount(false);
        }
    }

    const isChessCom = user?.player?.platform === "chess.com";
    const sortedAnnouncements = [...announcements].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime() || b.id - a.id
    );
    const visibleAnnouncements = showAllAnnouncements
        ? sortedAnnouncements
        : sortedAnnouncements.slice(0, 3);

    return (
        <div className="min-h-screen px-4 py-6 sm:px-6 sm:py-10 lg:px-10">
            <div className="mx-auto flex max-w-5xl flex-col gap-5 sm:gap-6">
                {isLoading && (
                    <div className="flex justify-center py-24">
                        <div className="flex gap-2">
                            <div className="size-2.5 animate-[mc-dot-jump_0.6s_infinite] rounded-full bg-blue-500" />
                            <div className="size-2.5 animate-[mc-dot-jump_0.6s_infinite] rounded-full bg-blue-500" style={{ animationDelay: "0.2s" }} />
                            <div className="size-2.5 animate-[mc-dot-jump_0.6s_infinite] rounded-full bg-blue-500" style={{ animationDelay: "0.4s" }} />
                        </div>
                    </div>
                )}

                {!isLoading && !user && (
                    <section className="card mx-auto my-16 flex w-full max-w-md flex-col items-center gap-3 px-6 py-12 text-center">
                        <UserRound className="size-8 text-mc-text-muted" />
                        <p className="text-lg font-medium text-white">Sign in to open your dashboard</p>
                        <p className="text-sm text-mc-text-secondary">
                            {errorMessage || "Connect Discord on the login page, then come back here."}
                        </p>
                        <a className="btn btn-primary mt-2" href="/login">Go to login</a>
                    </section>
                )}

                {!isLoading && user && (
                    <>
                        {/* A. Welcome Section */}
                        <motion.header
                            className="card relative overflow-hidden p-5 sm:p-7"
                            style={{
                                backgroundImage:
                                    "radial-gradient(480px circle at 100% 0%, rgba(139, 92, 246, 0.14), transparent 55%), radial-gradient(420px circle at 0% 100%, rgba(59, 130, 246, 0.10), transparent 55%)",
                            }}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.35 }}
                        >
                            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex items-center gap-4">
                                    <GradientAvatar src={discordAvatarUrl(user)} alt={user.username} size="lg" />
                                    <div className="min-w-0">
                                        <p className="text-xs font-medium tracking-wider text-indigo-300/90 uppercase">
                                            Midnight Chess
                                        </p>
                                        <h1 className="mt-1 truncate text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                                            Welcome, {user.username}
                                        </h1>
                                        <p className="mt-1 text-sm text-mc-text-secondary">
                                            Here&apos;s what&apos;s happening in Midnight Chess.
                                        </p>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    className="btn btn-outline w-full shrink-0 text-sm sm:w-auto"
                                    onClick={handleSignOut}
                                    disabled={isSigningOut}
                                >
                                    <LogOut className="size-4" />
                                    {isSigningOut ? "Signing out…" : "Sign out"}
                                </button>
                            </div>
                        </motion.header>

                        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-6">
                            {/* B. Player Profile Card */}
                            <motion.section
                                className="card flex flex-col gap-4 p-5 sm:p-6"
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.35, delay: 0.05 }}
                            >
                                <div className="flex items-center justify-between gap-3">
                                    <h2 className="text-lg font-semibold text-white">Player Profile</h2>
                                    {user.player && (
                                        <span
                                            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                                                isChessCom
                                                    ? "border-green-500/30 bg-green-500/10 text-green-400"
                                                    : "border-white/15 bg-white/5 text-white"
                                            }`}
                                        >
                                            {isChessCom ? (
                                                <img src={chessComIcon} alt="" className="size-3.5 object-contain" />
                                            ) : (
                                                <LichessMark />
                                            )}
                                            {user.player.platform}
                                        </span>
                                    )}
                                </div>

                                <dl className="flex flex-col gap-2.5">
                                    <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
                                        <dt className="text-sm text-mc-text-secondary">Username</dt>
                                        <dd className="truncate font-medium text-white">@{user.username}</dd>
                                    </div>

                                    {user.player && (
                                        <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
                                            <dt className="text-sm text-mc-text-secondary">
                                                {isChessCom ? "Chess.com" : "Lichess"}
                                            </dt>
                                            <dd className="truncate font-medium text-white">
                                                {user.player.platform_username}
                                            </dd>
                                        </div>
                                    )}

                                    <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
                                        <dt className="text-sm text-mc-text-secondary">Discord</dt>
                                        <dd className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-400">
                                            <CircleCheck className="size-4" />
                                            Connected
                                        </dd>
                                    </div>
                                </dl>

                                {user.player && (
                                    <div className="flex gap-2.5 pt-1">
                                        <RatingBadge label="Rapid" value={user.player.rapid} icon={rapidIcon} />
                                        <RatingBadge label="Blitz" value={user.player.blitz} icon={blitzIcon} />
                                        <RatingBadge label="Bullet" value={user.player.bullet} icon={bulletIcon} />
                                    </div>
                                )}

                                <div className="mt-auto flex items-center justify-between gap-3 border-t border-white/10 pt-4">
                                    <p className="text-xs text-mc-text-muted">
                                        Permanently remove your profile and ratings.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setDeleteError("");
                                            setShowDeleteModal(true);
                                        }}
                                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-red-400/20 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 transition-colors hover:border-red-400/40 hover:bg-red-500/20"
                                    >
                                        <Trash2 className="size-3.5" />
                                        Delete account
                                    </button>
                                </div>
                            </motion.section>

                            {/* C. Tournament Status Card */}
                            <motion.section
                                className="card flex flex-col gap-4 p-5 sm:p-6"
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.35, delay: 0.1 }}
                            >
                                <h2 className="text-lg font-semibold text-white">Tournament Status</h2>
                                <TournamentStatus tournament={tournament} />
                            </motion.section>
                        </div>

                        {/* Live Chess.com Tournament & Spectate Cards */}
                        <LiveTournamentSection
                            tournament={activeTournament}
                            players={tournamentPlayers}
                            isRefreshing={isRefreshingTournament}
                            onRefresh={refreshTournament}
                        />

                        {/* D. Announcements Section */}
                        <motion.section
                            className="card flex flex-col gap-4 p-5 sm:p-6"
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.35, delay: 0.15 }}
                        >
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5">
                                    <Megaphone className="size-5 text-indigo-300" />
                                    <h2 className="text-lg font-semibold text-white">Announcements</h2>
                                </div>
                                {sortedAnnouncements.length > 3 && (
                                    <button
                                        type="button"
                                        onClick={() => setShowAllAnnouncements((prev) => !prev)}
                                        className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-mc-text-secondary transition-colors hover:border-white/20 hover:text-white"
                                    >
                                        {showAllAnnouncements ? "Show Less" : "View All"}
                                    </button>
                                )}
                            </div>

                            {sortedAnnouncements.length === 0 ? (
                                <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-8 text-center">
                                    <span className="inline-flex size-11 items-center justify-center rounded-full border border-indigo-400/20 bg-indigo-500/10">
                                        <Megaphone className="size-5 text-indigo-300" />
                                    </span>
                                    <p className="text-sm font-medium text-mc-text-secondary sm:text-base">
                                        No announcements yet. Stay tuned for updates!
                                    </p>
                                </div>
                            ) : (
                                <div className="flex flex-col gap-3">
                                    {visibleAnnouncements.map((item) => {
                                        const isImportant = item.type === "Important";
                                        return (
                                            <article
                                                key={item.id}
                                                className={`rounded-xl border p-4 transition-colors duration-200 ${
                                                    isImportant
                                                        ? "border-amber-400/35 bg-gradient-to-br from-amber-500/[0.09] via-white/[0.04] to-violet-500/[0.07] shadow-[0_0_18px_rgba(251,191,36,0.08)] hover:border-amber-400/50"
                                                        : "border-white/10 bg-white/[0.04] hover:border-white/20 hover:bg-white/[0.06]"
                                                }`}
                                            >
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <span
                                                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${ANNOUNCEMENT_BADGE_STYLES[item.type]}`}
                                                    >
                                                        {isImportant && <AlertCircle className="size-3.5" />}
                                                        {item.type}
                                                    </span>
                                                    <time
                                                        dateTime={item.created_at}
                                                        className="text-xs text-mc-text-muted"
                                                    >
                                                        {formatAnnouncementDate(item.created_at)}
                                                    </time>
                                                </div>
                                                <h3 className="mt-2.5 text-base font-semibold text-white">
                                                    {item.title}
                                                </h3>
                                                <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-mc-text-secondary">
                                                    {item.content}
                                                </p>
                                            </article>
                                        );
                                    })}
                                </div>
                            )}
                        </motion.section>
                    </>
                )}
            </div>

            {showDeleteModal && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="delete-account-title"
                >
                    <div
                        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                        onClick={() => {
                            if (!isDeletingAccount) setShowDeleteModal(false);
                        }}
                    />
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.18 }}
                        className="card relative z-10 flex w-full max-w-md flex-col gap-4 border-white/15 p-6 shadow-2xl"
                    >
                        <div className="flex items-start gap-3">
                            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-red-400/30 bg-red-500/15 text-red-300">
                                <Trash2 className="size-5" />
                            </span>
                            <div>
                                <h2 id="delete-account-title" className="text-lg font-semibold text-white">
                                    Delete account?
                                </h2>
                                <p className="mt-1 text-sm leading-relaxed text-mc-text-secondary">
                                    This permanently deletes your Midnight Chess account and signs you out. You can register again anytime.
                                </p>
                            </div>
                        </div>

                        {deleteError && (
                            <p className="rounded-lg border border-red-400/25 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                                {deleteError}
                            </p>
                        )}

                        <div className="mt-1 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                className="btn btn-outline text-sm"
                                onClick={() => setShowDeleteModal(false)}
                                disabled={isDeletingAccount}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className="btn btn-danger text-sm hover:brightness-110"
                                onClick={handleDeleteAccount}
                                disabled={isDeletingAccount}
                            >
                                <Trash2 className="size-4" />
                                {isDeletingAccount ? "Deleting…" : "Delete account"}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </div>
    );
}
