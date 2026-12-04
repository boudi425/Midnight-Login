import { LogOut, Users } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import rapidIcon from "./assets/rapid.png";
import blitzIcon from "./assets/blitz.png";
import bulletIcon from "./assets/bullet.png";
import chessCom from "./assets/chess_com_png.png";

const TOKEN_KEY = "midnight_admin_token";
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:3000";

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
    const [players, setPlayers] = useState<Player[]>([]);
    const [errorMessage, setErrorMessage] = useState("");
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const token = sessionStorage.getItem(TOKEN_KEY);
        if (!token) {
            props.onExit();
            return;
        }
        let cancelled = false;
        async function loadPlayers() {
            try {
                const response = await fetch(`${BACKEND_URL}/api/admin/players`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                const data = await response.json();
                if (cancelled) return;
                if (response.status === 401) {
                    sessionStorage.removeItem(TOKEN_KEY);
                    props.onExit();
                    return;
                }
                if (!response.ok) {
                    setErrorMessage(data.error || "Could not load players");
                    setIsLoading(false);
                    return;
                }
                setPlayers(data.players ?? []);
                setIsLoading(false);
            } catch {
                if (cancelled) return;
                setErrorMessage("Could not reach the server. Is the backend running?");
                setIsLoading(false);
            }
        }
        loadPlayers();
        return () => {
            cancelled = true;
        };
    }, [props.onExit]);

    function signOut() {
        sessionStorage.removeItem(TOKEN_KEY);
        props.onExit();
    }

    return (
        <div className="min-h-screen px-4 py-8 sm:px-6 lg:px-10">
            <header className="mx-auto mb-8 flex max-w-6xl flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-sm tracking-wide text-mc-text-muted">Midnight Chess</p>
                    <h1 className="mt-1 text-3xl font-semibold text-white">Players</h1>
                    <p className="mt-1 text-sm text-mc-text-secondary">
                        {isLoading ? "Loading roster…" : `${players.length} registered ${players.length === 1 ? "player" : "players"}`}
                    </p>
                </div>
                <button className="btn btn-outline w-full sm:w-auto" type="button" onClick={signOut}>
                    <LogOut className="size-4" />
                    Sign out
                </button>
            </header>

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

            {!isLoading && !errorMessage && players.length === 0 && (
                <div className="card mx-auto flex max-w-md flex-col items-center gap-3 px-6 py-12 text-center">
                    <Users className="size-8 text-mc-text-muted" />
                    <p className="text-lg text-white">No players yet</p>
                    <p className="text-sm text-mc-text-secondary">Confirmed signups will show up here.</p>
                </div>
            )}

            {!isLoading && !errorMessage && players.length > 0 && (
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
        </div>
    );
}
