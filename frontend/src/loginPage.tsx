import { CircleCheck, Mars, Venus } from "lucide-react";
import chessLogo from "./assets/chess.png";
import Popup from "./cardPopup.tsx"
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import type { dataRes } from "./cardPopup.tsx"
import { BACKEND_URL } from "./config.ts";

type DiscordSession = {
    id: string;
    username: string;
    avatar: string | null;
    player?: {
        platform: string;
        platform_username: string;
        rapid: number;
        blitz: number;
        bullet: number;
    } | null;
};

export default function LoginPage(props: { onAuthenticated?: () => void }) {
    const { onAuthenticated } = props;
    const [discordVerified, setDiscordVerified] = useState(false);
    const [discordData, setDiscordData] = useState<DiscordSession | null>(null);
    const [activeGender, setActiveGender] = useState<"male" | "female" | null>(null);
    const [activePlatform, setActivePlatform] = useState<"chess.com" | "lichess" | null>(null);
    const [chessUsername, setChessUsername] = useState("");
    const [errorMessage, setErrorMessage] = useState("");
    const [showError, setShowError] = useState(false);
    const [response, setResponse] = useState<dataRes | null>(null);
    const [showPopUp, setShowPopUp] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isCheckingSession, setIsCheckingSession] = useState(true);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (params.get("discord") === "connected") {
            window.history.replaceState({}, "", window.location.pathname);
        }

        let cancelled = false;
        async function loadUserDiscord() {
            try {
                const res = await fetch(`${BACKEND_URL}/api/auth/discord/me`, {
                    credentials: "include",
                });
                if (!res.ok) {
                    if (!cancelled) setIsCheckingSession(false);
                    return;
                }
                const data = await res.json();
                if (cancelled) return;
                if (data?.id) {
                    if (data.player) {
                        if (onAuthenticated) {
                            onAuthenticated();
                        } else {
                            window.location.replace("/user");
                        }
                        return;
                    }
                    setDiscordData(data);
                    setDiscordVerified(true);
                }
            } catch {
                // Ignore initial session check errors on login page
            }
            if (!cancelled) {
                setIsCheckingSession(false);
            }
        }
        loadUserDiscord();

        return () => {
            cancelled = true;
        };
    }, [onAuthenticated]);
    async function submitForm(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!discordData) {
            setErrorMessage("Please connect your Discord account first");
            setShowError(true);
            return;
        }
        if (!activeGender || !activePlatform) {
            setErrorMessage("Please select a gender and platform");
            setShowError(true);
            return;
        }
        setShowError(false);
        setIsLoading(true);
        const formData = {
            discord: discordData,
            gender: activeGender,
            platform: activePlatform,
            platform_username: chessUsername,
        };
        const data = await fetch(`${BACKEND_URL}/api/add`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(formData)
        });
        if (!data.ok) {
            const { error } = await data.json();
            setErrorMessage(error);
            setShowError(true);
            setIsLoading(false);
            return;
        }
        const realData = await data.json();
        setShowPopUp(true);
        setResponse(realData);
        setIsLoading(false);
    }
    function closePopUp(): void {
        setActiveGender(null);
        setActivePlatform(null);
        setChessUsername("");
        setErrorMessage("");
        setShowError(false);
        setResponse(null);
        setShowPopUp(false);
        
    }
    function handleAdminClick() {
        window.location.href = "/admin";
    }
    async function handleDiscordConnect() {
        window.location.href = `${BACKEND_URL}/api/auth/discord`;
    }
    if (isCheckingSession) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center px-4">
                <div className="flex gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-[mc-dot-jump_0.6s_infinite]"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-[mc-dot-jump_0.6s_infinite]" style={{ animationDelay: "0.2s" }}></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-[mc-dot-jump_0.6s_infinite]" style={{ animationDelay: "0.4s" }}></div>
                </div>
                <p className="mt-4 text-sm text-white">Checking session...</p>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen flex-col items-center justify-center px-4 gap-4 relative">
            {isLoading && (
                <div className="absolute inset-0 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center z-50">
                    <div className="flex gap-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-[mc-dot-jump_0.6s_infinite]"></div>
                        <div className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-[mc-dot-jump_0.6s_infinite]" style={{ animationDelay: "0.2s" }}></div>
                        <div className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-[mc-dot-jump_0.6s_infinite]" style={{ animationDelay: "0.4s" }}></div>
                    </div>
                    <p className="mt-4 text-sm text-white">Loading your account...</p>
                </div>
            )}
            <p className="text-xl text-center text-white">
                Fill the inputs below to sign in
                to the Chess Activity!
            </p>
            <form className="card w-full min-h-100 px-4 py-6 gap-4 mt-4 max-w-lg" onSubmit={submitForm}>
                <div className="flex flex-col gap-2 mt-4">
                    <p className="text-lg text-white ml-1">
                        Connect your Discord account <span className="text-red-500">*</span>
                    </p>
                    {!discordVerified ? (
                        <button type="button" className="authorize-btn" onClick={handleDiscordConnect}>
                            Connect Discord
                        </button>
                    ) : (
                        <div className="flex flex-col gap-2">
                            <p className="verified-btn flex items-center justify-center gap-2">Discord account connected! <CircleCheck /></p>
                        </div>
                    )}
                </div>
                <div className="flex flex-col gap-2 mt-4">
                    <p className="text-lg text-white ml-1">
                        Gender<span className="text-red-500">*</span>
                    </p>
                    <div className="flex gap-4 w-full">
                        <div className={`flex items-center px-4 py-3 gap-2 w-1/2 bg-mc-bg-surface rounded-md border-mc-border-color-input border hover:shadow-md hover:shadow-mc-shadow-color-input hover:cursor-pointer active:scale-95 transition-all duration-300 ${activeGender === "male" ? '!border-blue-500 text-blue-500 shadow-md' : ''}`} onClick={() => setActiveGender("male")}>
                            Male
                            <Mars />
                        </div>
                        <div className={`flex items-center px-4 py-3 gap-2 w-1/2 bg-mc-bg-surface rounded-md border-mc-border-color-input border hover:shadow-md hover:shadow-mc-shadow-color-input hover:cursor-pointer active:scale-95 transition-all duration-300 ${activeGender === "female" ? '!border-pink-500 text-pink-500 shadow-md' : ''}`} onClick={() => setActiveGender("female")}>
                            Female
                            <Venus />
                        </div>
                    </div>
                </div>
                <div className="flex flex-col gap-2 mt-4">
                    <p className="text-lg text-white ml-1">
                        Chess platform you play on:<span className="text-red-500">*</span>
                    </p>
                    <div className="flex gap-4 w-full">
                        <div className={`flex items-center px-4 py-3 gap-2 w-1/2 bg-mc-bg-surface rounded-md border-mc-border-color-input border hover:shadow-md hover:shadow-mc-shadow-color-input hover:cursor-pointer active:scale-95 transition-all duration-300 ${activePlatform === "chess.com" ? '!border-green-500 text-green-500 shadow-md' : ''}`}  onClick={() => setActivePlatform("chess.com")}>
                            <img src={chessLogo} className="logo size-6"/>
                            Chess.com
                        </div>
                        <div className={`flex items-center px-4 py-3 gap-2 w-1/2 bg-mc-bg-surface rounded-md border-mc-border-color-input border hover:shadow-md hover:shadow-mc-shadow-color-input hover:cursor-pointer active:scale-95 transition-all duration-300 ${activePlatform === "lichess" ? '!border-white text-white shadow-md' : ''}`} onClick={() => setActivePlatform("lichess")}>
                            <svg fill="#ffffff" className="logo size-6" role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><title>Lichess</title><path d="M10.457 6.161a.237.237 0 0 0-.296.165c-.8 2.785 2.819 5.579 5.214 7.428.653.504 1.216.939 1.591 1.292 1.745 1.642 2.564 2.851 2.733 3.178a.24.24 0 0 0 .275.122c.047-.013 4.726-1.3 3.934-4.574a.257.257 0 0 0-.023-.06L18.204 3.407 18.93.295a.24.24 0 0 0-.262-.293c-1.7.201-3.115.435-4.5 1.425-4.844-.323-8.718.9-11.213 3.539C.334 7.737-.246 11.515.085 14.128c.763 5.655 5.191 8.631 9.081 9.532.993.229 1.974.34 2.923.34 3.344 0 6.297-1.381 7.946-3.85a.24.24 0 0 0-.372-.3c-3.411 3.527-9.002 4.134-13.296 1.444-4.485-2.81-6.202-8.41-3.91-12.749C4.741 4.221 8.801 2.362 13.888 3.31c.056.01.115 0 .165-.029l.335-.197c.926-.546 1.961-1.157 2.873-1.279l-.694 1.993a.243.243 0 0 0 .02.202l6.082 10.192c-.193 2.028-1.706 2.506-2.226 2.611-.287-.645-.814-1.364-2.306-2.803-.422-.407-1.21-.941-2.124-1.56-2.364-1.601-5.937-4.02-5.391-5.984a.239.239 0 0 0-.165-.295z"/></svg>
                            Lichess
                        </div>
                    </div>
                </div>
                <div className="flex flex-col gap-2 mt-4">
                    <p className="text-lg text-white ml-1">
                        Chess username:<span className="text-red-500">*</span>
                    </p>
                    <input className="input input-bordered w-full" placeholder="Chess Username" required value={chessUsername} onChange={(e) => setChessUsername(e.target.value)}></input>
                </div>
                <button className="btn btn-primary w-full mt-8" type="submit">Submit</button>
                {(showError) && (
                <motion.div className=""
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}>
                    <p className="text-red-500 text-center mt-4">{errorMessage}</p>
                </motion.div>)}
            </form>
            <p>Admin? <span className="text-blue-500 underline cursor-pointer" onClick={handleAdminClick}>Click here</span></p>
            {showPopUp && <Popup data={response} visible={showPopUp} func={closePopUp}/>}
        </div>
    )
}