import { ArrowRight, Trophy } from "lucide-react";
import { motion } from "motion/react";
import LoginPage from "./loginPage.tsx";
import AdminLogin from "./adminLogin.tsx";
import AdminDashboard from "./adminDashboard.tsx";
import UserDashboard from "./userDashboard.tsx";
import DiscordSuccess from "./discordSuccess.tsx";
import TestPage from "./testPage.tsx";
import LiveTournamentSection from "./components/LiveTournamentSection.tsx";
import { useCallback, useEffect, useState } from "react";
import { BACKEND_URL } from "./config.ts";
import type { ActiveTournamentInfo, ActiveTournamentResponse, TournamentPlayer } from "./tournaments.ts";

function usePath() {
  const [path, setPath] = useState(window.location.pathname);

  useEffect(() => {
    const sync = () => setPath(window.location.pathname);
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  const navigate = useCallback((to: string, options?: { replace?: boolean }) => {
    if (options?.replace) {
      window.history.replaceState({}, "", to);
    } else {
      window.history.pushState({}, "", to);
    }
    setPath(to);
  }, []);

  return { path, navigate };
}

function PublicTournamentPage() {
  const [tournament, setTournament] = useState<ActiveTournamentInfo | null>(null);
  const [players, setPlayers] = useState<TournamentPlayer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const loadTournament = useCallback(async (silent = false) => {
    if (silent) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    try {
      const response = await fetch(`${BACKEND_URL}/api/tournaments/active`);
      const data: ActiveTournamentResponse | null = await response.json().catch(() => null);
      if (!response.ok || !data) {
        setErrorMessage("Could not load the tournament right now.");
        return;
      }
      setTournament(data.tournament ?? null);
      setPlayers(data.players ?? []);
      setErrorMessage("");
    } catch {
      setErrorMessage("Could not reach the server. Is the backend running?");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadTournament();
  }, [loadTournament]);

  useEffect(() => {
    if (tournament?.status !== "in_progress") return;
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadTournament(true);
      }
    }, 25_000);
    return () => window.clearInterval(intervalId);
  }, [tournament?.status, loadTournament]);

  return (
    <div className="min-h-screen px-4 py-6 sm:px-6 sm:py-10 lg:px-10">
      <div className="mx-auto flex max-w-5xl flex-col gap-5 sm:gap-6">
        <header className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex size-10 items-center justify-center rounded-full border border-indigo-400/25 bg-indigo-500/10">
              <Trophy className="size-5 text-indigo-300" />
            </span>
            <div>
              <p className="text-xs font-medium tracking-wider text-indigo-300/90 uppercase">Midnight Chess</p>
              <h1 className="text-2xl font-semibold tracking-tight text-white">Live Tournament</h1>
              <p className="text-sm text-mc-text-secondary">Public tournament view and Chess.com spectate links.</p>
            </div>
          </div>
          <a href="/login" className="btn btn-outline w-full text-sm sm:w-auto">Sign in</a>
        </header>

        {isLoading && (
          <div className="flex justify-center py-24">
            <div className="flex gap-2">
              <div className="size-2.5 animate-[mc-dot-jump_0.6s_infinite] rounded-full bg-blue-500" />
              <div className="size-2.5 animate-[mc-dot-jump_0.6s_infinite] rounded-full bg-blue-500" style={{ animationDelay: "0.2s" }} />
              <div className="size-2.5 animate-[mc-dot-jump_0.6s_infinite] rounded-full bg-blue-500" style={{ animationDelay: "0.4s" }} />
            </div>
          </div>
        )}

        {!isLoading && errorMessage && (
          <section className="card px-6 py-8 text-center text-red-300">{errorMessage}</section>
        )}

        {!isLoading && !errorMessage && (
          <LiveTournamentSection
            tournament={tournament}
            players={players}
            isRefreshing={isRefreshing}
            onRefresh={() => void loadTournament(true)}
          />
        )}
      </div>
    </div>
  );
}

export default function App() {
  const { path, navigate } = usePath();

  const openDashboard = useCallback(() => navigate("/admin/players"), [navigate]);
  const leaveDashboard = useCallback(() => navigate("/admin"), [navigate]);
  const openLogin = useCallback(() => navigate("/login"), [navigate]);
  const openUserDashboard = useCallback(() => navigate("/user", { replace: true }), [navigate]);

  if (path === "/admin" || path === "/admin/") {
    return <AdminLogin onGranted={openDashboard} />;
  }

  if (path === "/admin/players" || path === "/admin/players/") {
    return <AdminDashboard onExit={leaveDashboard} />;
  }
  if (path === "/login" || path === "/login/") {
    return <LoginPage onAuthenticated={openUserDashboard} />;
  }
  if (path === "/user" || path === "/user/") {
    return <UserDashboard onRequireAuth={openLogin} />;
  }
  if (path === "/tournament" || path === "/tournament/") {
    return <PublicTournamentPage />;
  }

  if (path === "/test" || path === "/test/") {
    return <TestPage />;
  }

  if (path === "/discord/success" || path === "/discord/success/") {
    return <DiscordSuccess />
  }

  function handleStartClick() {
    window.location.href = "/login"
  }
  return (
    <>
      <div className="flex min-h-screen flex-col items-center justify-center"> 
        <p className="text-xl align-text-top mt-8 text-center text-white">
          Midnight - Chess Application
        </p>
        <div className="flex min-h-screen flex-col items-center justify-center gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <p className="text-2xl text-center text-white">
              Ready to make your move?
            </p>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1 }}
          >
            <button className="btn-primary btn !text-xl !gap-1" onClick={handleStartClick}>
              Start
              <motion.div
                initial={{ x: 0 }}
                animate={{ x: 3 }}
                transition={{ repeat: Infinity, duration: 0.5, repeatType: "reverse" }}
              >
                <ArrowRight />
              </motion.div>
            </button>
          </motion.div>
        </div>
      </div>
      <footer className="flex flex-col md:flex-row items-center justify-center gap-2 bg-gray-900 py-4 text-sm text-white p-4">
        <p>© 2026 Midnight Chess. All rights reserved.</p>
        <p>Created with ❤️ by Barakota</p>
      </footer>
    </>
  );
}
