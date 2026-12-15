import { useMemo, useState } from "react";
import { ExternalLink, Eye, Radio, RefreshCw, Search, Trophy, Users } from "lucide-react";
import { motion } from "motion/react";
import rapidIcon from "../assets/rapid.png";
import blitzIcon from "../assets/blitz.png";
import bulletIcon from "../assets/bullet.png";
import chessComIcon from "../assets/chess_com_png.png";
import {
    TOURNAMENT_STATUS_BADGE_STYLES,
    TOURNAMENT_STATUS_LABELS,
    type ActiveTournamentInfo,
    type TournamentPlayer,
} from "../tournaments.ts";

type RosterFilter = "all" | "online" | "midnight";

type LiveTournamentSectionProps = {
    tournament: ActiveTournamentInfo | null;
    players: TournamentPlayer[];
    isRefreshing: boolean;
    onRefresh: () => void;
};

function RatingPill({ icon, value, label }: { icon: string; value: number; label: string }) {
    return (
        <span
            title={`${label}: ${value}`}
            className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-xs text-mc-text-secondary"
        >
            <img src={icon} alt="" className="size-3.5" />
            <span className="font-medium text-white">{value}</span>
        </span>
    );
}

function LivePlayerCard({
    player,
    index,
}: {
    player: TournamentPlayer;
    index: number;
}) {
    const isDirectGame = Boolean(player.activeGameUrl);
    return (
        <motion.article
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.25) }}
            className="flex flex-col gap-3.5 rounded-xl border border-emerald-400/30 bg-gradient-to-br from-emerald-500/[0.09] via-white/[0.04] to-sky-500/[0.07] p-4 shadow-[0_0_20px_rgba(16,185,129,0.08)]"
        >
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <div className="flex items-center gap-2">
                        <img src={chessComIcon} alt="" className="size-4 shrink-0 object-contain" />
                        <p className="truncate text-base font-semibold text-white">
                            {player.displayUsername}
                        </p>
                    </div>
                    {player.discordUsername ? (
                        <p className="mt-0.5 truncate text-xs text-indigo-300">
                            Midnight: @{player.discordUsername}
                        </p>
                    ) : (
                        <p className="mt-0.5 text-xs text-mc-text-muted">Chess.com participant</p>
                    )}
                </div>

                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                    <span className="relative flex size-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
                    </span>
                    {isDirectGame ? "In Game" : "Online"}
                </span>
            </div>

            {player.ratings && (
                <div className="flex flex-wrap gap-1.5">
                    <RatingPill icon={rapidIcon} value={player.ratings.rapid} label="Rapid" />
                    <RatingPill icon={blitzIcon} value={player.ratings.blitz} label="Blitz" />
                    <RatingPill icon={bulletIcon} value={player.ratings.bullet} label="Bullet" />
                </div>
            )}

            <div className="mt-auto flex flex-wrap gap-2 pt-1">
                <a
                    href={player.spectatePlayerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary flex-1 !py-2 text-xs"
                >
                    <Eye className="size-3.5" />
                    {isDirectGame ? "Watch Live Game" : "Spectate on Chess.com"}
                </a>
                <a
                    href={player.spectateTournamentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline !px-3 !py-2 text-xs"
                    title="Open tournament lobby on Chess.com"
                >
                    <ExternalLink className="size-3.5" />
                    Lobby
                </a>
            </div>
        </motion.article>
    );
}

export default function LiveTournamentSection({
    tournament,
    players,
    isRefreshing,
    onRefresh,
}: LiveTournamentSectionProps) {
    const [searchQuery, setSearchQuery] = useState("");
    const [filter, setFilter] = useState<RosterFilter>("all");

    const livePlayers = useMemo(
        () => players.filter((player) => player.isLiveCandidate),
        [players]
    );

    const onlineCount = useMemo(
        () => players.filter((player) => player.online).length,
        [players]
    );

    const midnightCount = useMemo(
        () => players.filter((player) => player.isMidnightMember).length,
        [players]
    );

    const filteredPlayers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return players.filter((player) => {
            if (filter === "online" && !player.online) return false;
            if (filter === "midnight" && !player.isMidnightMember) return false;
            if (!q) return true;
            return (
                player.username.includes(q) ||
                (player.discordUsername && player.discordUsername.toLowerCase().includes(q))
            );
        });
    }, [players, filter, searchQuery]);

    if (!tournament) {
        return (
            <motion.section
                className="card flex flex-col items-center justify-center gap-3 px-6 py-10 text-center"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.12 }}
            >
                <span className="inline-flex size-12 items-center justify-center rounded-full border border-indigo-400/20 bg-indigo-500/10">
                    <Trophy className="size-6 text-indigo-300" />
                </span>
                <h2 className="text-lg font-semibold text-white">No Active Tournament</h2>
                <p className="max-w-md text-sm text-mc-text-secondary">
                    An admin hasn&apos;t linked a Chess.com tournament yet. When one is published, you&apos;ll see the live lobby, players, and spectate buttons here.
                </p>
            </motion.section>
        );
    }

    const isLive = tournament.status === "in_progress";

    return (
        <motion.section
            className="card flex flex-col gap-6 p-5 sm:p-6"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.12 }}
        >
            {/* Tournament Header */}
            <div className="flex flex-col gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${TOURNAMENT_STATUS_BADGE_STYLES[tournament.status]}`}
                        >
                            {isLive && (
                                <span className="relative flex size-2">
                                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                                    <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
                                </span>
                            )}
                            {TOURNAMENT_STATUS_LABELS[tournament.status]}
                        </span>

                        {tournament.format && (
                            <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs text-mc-text-secondary">
                                {tournament.format}
                            </span>
                        )}

                        {tournament.time_control && (
                            <span className="rounded-full border border-indigo-400/25 bg-indigo-500/10 px-2.5 py-0.5 text-xs text-indigo-300">
                                {tournament.time_control}
                            </span>
                        )}
                    </div>

                    <h2 className="mt-2.5 text-xl font-semibold tracking-tight text-white sm:text-2xl">
                        {tournament.title}
                    </h2>

                    <p className="mt-1 text-xs text-mc-text-muted">
                        {players.length} {players.length === 1 ? "player" : "players"} • {onlineCount} online now on Chess.com
                        {tournament.usingFallbackRoster && " • Synced from Midnight Chess roster"}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                    <button
                        type="button"
                        onClick={onRefresh}
                        disabled={isRefreshing}
                        className="btn btn-outline !px-3 !py-2 text-xs"
                        title="Refresh tournament & online status"
                    >
                        <RefreshCw className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
                        {isRefreshing ? "Syncing…" : "Refresh"}
                    </button>
                    <a
                        href={tournament.chesscom_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary !px-4 !py-2 text-xs"
                    >
                        <img src={chessComIcon} alt="" className="size-3.5 object-contain" />
                        {tournament.status === "upcoming" ? "Join on Chess.com" : "Open on Chess.com"}
                        <ExternalLink className="size-3.5" />
                    </a>
                </div>
            </div>

            {/* Live Playing Cards */}
            <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <Radio className={`size-4 ${isLive ? "text-emerald-400" : "text-mc-text-muted"}`} />
                        <h3 className="text-base font-semibold text-white">
                            Live Players ({livePlayers.length})
                        </h3>
                    </div>
                    <p className="text-xs text-mc-text-muted">
                        Click Spectate to open the player's Chess.com profile (or a direct daily game when available).
                    </p>
                </div>

                {!isLive ? (
                    <div className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-6 text-center text-sm text-mc-text-secondary">
                        {tournament.status === "upcoming"
                            ? "Live player cards will light up here once the tournament starts."
                            : "This tournament has finished. You can still view players and results on Chess.com."}
                    </div>
                ) : livePlayers.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-6 text-center text-sm text-mc-text-secondary">
                        No tournament players are showing online right now. Hit Refresh or open the{" "}
                        <a
                            href={tournament.chesscom_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-indigo-300 underline hover:text-indigo-200"
                        >
                            Chess.com tournament lobby
                        </a>
                        .
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {livePlayers.map((player, index) => (
                            <LivePlayerCard key={player.username} player={player} index={index} />
                        ))}
                    </div>
                )}
            </div>

            {/* Full Player Roster */}
            <div className="flex flex-col gap-3 border-t border-white/10 pt-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2">
                        <Users className="size-4 text-indigo-300" />
                        <h3 className="text-base font-semibold text-white">
                            Players in Tournament ({players.length})
                        </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="relative flex-1 sm:w-52 sm:flex-initial">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-mc-text-muted" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search player…"
                                className="input !py-1.5 !pl-8 !pr-3 text-xs"
                            />
                        </div>

                        <div className="flex gap-1.5">
                            {(
                                [
                                    { key: "all", label: `All (${players.length})` },
                                    { key: "online", label: `Online (${onlineCount})` },
                                    { key: "midnight", label: `Midnight (${midnightCount})` },
                                ] as const
                            ).map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => setFilter(tab.key)}
                                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                                        filter === tab.key
                                            ? "border-indigo-400/40 bg-indigo-500/20 text-indigo-200"
                                            : "border-white/10 bg-white/[0.03] text-mc-text-secondary hover:border-white/20 hover:text-white"
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {filteredPlayers.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-6 text-center text-sm text-mc-text-secondary">
                        No players match your filter.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {filteredPlayers.map((player) => (
                            <div
                                key={player.username}
                                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 transition-colors hover:border-white/20 hover:bg-white/[0.05]"
                            >
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={`size-2 shrink-0 rounded-full ${
                                                player.online ? "bg-emerald-400" : "bg-slate-500"
                                            }`}
                                            title={player.online ? "Online on Chess.com" : "Offline"}
                                        />
                                        <p className="truncate text-sm font-medium text-white">
                                            {player.displayUsername}
                                        </p>
                                        {player.discordUsername && (
                                            <span className="truncate rounded-full border border-indigo-400/25 bg-indigo-500/10 px-2 py-0.5 text-[11px] text-indigo-300">
                                                @{player.discordUsername}
                                            </span>
                                        )}
                                    </div>
                                    {player.ratings && (
                                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                                            <RatingPill icon={rapidIcon} value={player.ratings.rapid} label="Rapid" />
                                            <RatingPill icon={blitzIcon} value={player.ratings.blitz} label="Blitz" />
                                            <RatingPill icon={bulletIcon} value={player.ratings.bullet} label="Bullet" />
                                        </div>
                                    )}
                                </div>

                                <a
                                    href={player.spectatePlayerUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn btn-outline shrink-0 !px-3 !py-1.5 text-xs"
                                >
                                    <Eye className="size-3.5" />
                                    Spectate
                                </a>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </motion.section>
    );
}
