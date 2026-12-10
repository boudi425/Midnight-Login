import { ArrowRight } from "lucide-react";
import { motion } from "motion/react";
import LoginPage from "./loginPage.tsx";
import AdminLogin from "./adminLogin.tsx";
import AdminDashboard from "./adminDashboard.tsx";
import UserDashboard from "./userDashboard.tsx";
import DiscordSuccess from "./discordSuccess.tsx";
import TestPage from "./testPage.tsx";
import { useCallback, useEffect, useState } from "react";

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
