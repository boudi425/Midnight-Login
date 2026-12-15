export type TournamentStatusKind = "upcoming" | "in_progress" | "finished";

export type TournamentFormatPreset =
    | "Arena • Rapid"
    | "Arena • Blitz"
    | "Arena • Bullet"
    | "Swiss • Rapid"
    | "Swiss • Blitz"
    | "Swiss • Bullet";

export const TOURNAMENT_FORMAT_PRESETS: TournamentFormatPreset[] = [
    "Arena • Blitz",
    "Arena • Rapid",
    "Arena • Bullet",
    "Swiss • Blitz",
    "Swiss • Rapid",
    "Swiss • Bullet",
];

export const TOURNAMENT_STATUS_LABELS: Record<TournamentStatusKind, string> = {
    upcoming: "Upcoming",
    in_progress: "Live Now",
    finished: "Finished",
};

export const TOURNAMENT_STATUS_BADGE_STYLES: Record<TournamentStatusKind, string> = {
    upcoming: "border-amber-400/35 bg-amber-500/15 text-amber-300",
    in_progress: "border-emerald-400/40 bg-emerald-500/15 text-emerald-300",
    finished: "border-violet-400/35 bg-violet-500/15 text-violet-300",
};

export type TournamentRecord = {
    id: number;
    chesscom_slug: string;
    chesscom_url: string;
    title: string;
    format: string;
    time_control: string;
    status: TournamentStatusKind;
    is_featured: boolean;
    created_at: string;
    updated_at: string;
};

export type ActiveTournamentInfo = TournamentRecord & {
    apiAvailable: boolean;
    usingFallbackRoster: boolean;
    syncedAt: string;
};

export type TournamentPlayer = {
    username: string;
    displayUsername: string;
    isMidnightMember: boolean;
    discordUsername: string | null;
    ratings: {
        rapid: number;
        blitz: number;
        bullet: number;
    } | null;
    tournamentStatus: string;
    online: boolean;
    isLiveCandidate: boolean;
    liveState?: "playing_daily" | "online" | "offline";
    activeGameUrl?: string | null;
    spectatePlayerUrl: string;
    spectateTournamentUrl: string;
};

export type ViewerTournamentStatus = {
    state: "no_tournament" | "no_profile" | "lichess_account" | "not_registered" | "registered" | "in_progress" | "completed";
    inRoster: boolean;
};

export type ActiveTournamentResponse = {
    tournament: ActiveTournamentInfo | null;
    players: TournamentPlayer[];
    viewerStatus: ViewerTournamentStatus;
};
