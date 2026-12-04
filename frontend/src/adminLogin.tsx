import { LockKeyhole } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";

const TOKEN_KEY = "midnight_admin_token";
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:3000";
export default function AdminLogin(props: { onGranted: () => void }) {
    const [password, setPassword] = useState("");
    const [errorMessage, setErrorMessage] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    async function submitPassword(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setErrorMessage("");
        setIsLoading(true);
        try {
            const response = await fetch(`${BACKEND_URL}/api/admin/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ password }),
            });
            const data = await response.json();
            if (!response.ok) {
                setErrorMessage(data.error || "Incorrect password");
                setIsLoading(false);
                return;
            }
            sessionStorage.setItem(TOKEN_KEY, data.token);
            setPassword("");
            props.onGranted();
        } catch {
            setErrorMessage("Could not reach the server. Is the backend running?");
            setIsLoading(false);
        }
    }

    return (
        <>
        <div className="flex min-h-screen flex-col items-center justify-center px-4">
            <motion.form
                className="card w-full max-w-md px-6 py-8"
                onSubmit={submitPassword}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
            >
                <div className="mb-6 flex flex-col items-center gap-3 text-center">
                    <div className="flex size-14 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
                        <LockKeyhole className="size-6 text-mc-accent-electric-blue" />
                    </div>
                    <div>
                        <p className="text-2xl font-semibold text-white">Admin access</p>
                        <p className="mt-1 text-sm text-mc-text-secondary">
                            Enter the admin password to view registered players.
                        </p>
                    </div>
                </div>
                <label className="form-label" htmlFor="admin-password">Password</label>
                <input
                    id="admin-password"
                    className="input"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Admin password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
                {errorMessage && (
                    <p className="mt-3 text-center text-sm text-red-400">{errorMessage}</p>
                )}
                <button className="btn btn-primary mt-6 w-full" type="submit" disabled={isLoading}>
                    {isLoading ? "Checking…" : "Continue"}
                </button>
            </motion.form>
        </div>
        <footer className="flex flex-col md:flex-row items-center justify-center gap-2 bg-gray-900 py-4 text-sm text-white p-4">
            <p>© 2026 Midnight Chess. All rights reserved.</p>
            <p>Created with ❤️ by Barakota</p>
        </footer>
        </>
    );
}
