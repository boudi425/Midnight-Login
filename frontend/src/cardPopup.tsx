export type dataRes = {
    body_data: {
        id: number,
        username: string,
        full_name: string,
        avatar: string,
        gender: string,
        platform: string,
        platform_username: string,
        rapid: number,
        blitz: number,
        bullet: number
    }
}
import { motion, AnimatePresence } from "motion/react";
import GradientAvatar from "./GradientAvatar.tsx";
import {ArrowUpRight, Mars, Venus, CircleCheck, Info } from "lucide-react"
import rapid from "./assets/rapid.png";
import blitz from "./assets/blitz.png";
import bullet from "./assets/bullet.png";
import chess_com from "./assets/chess_com_png.png";
import lichess from "./assets/lichess.png";
import { useState, useEffect } from "react";
import { BACKEND_URL } from "./config.ts";

export default function PopUP(props: {data: dataRes | null, visible: boolean, func: () => void}) {
    const [errorMsg, setErrorMsg] = useState("");
    const [confirmed, setConfirmed] = useState(false);

    // Reset confirmed state every time the popup opens so the confirm screen
    // always shows first on subsequent submissions
    useEffect(() => {
        if (props.visible) {
            setConfirmed(false);
            setErrorMsg("");
        }
    }, [props.visible]);
    async function confirmUser() {
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 8000);

            const confirm = await fetch(`${BACKEND_URL}/api/confirm`,
                {
                    method: "POST",
                    headers: {
                    "Content-Type": "application/json"
                    },
                    body: JSON.stringify({confirmation: true, ...props.data?.body_data}),
                    signal: controller.signal,
                }
            );
            clearTimeout(timeoutId);

            if (!confirm.ok) {
                console.error("Error confirming user")
                const { error } = await confirm.json();
                setErrorMsg(error);
                return;
            }
            setConfirmed(true);
        } catch (err: any) {
            if (err.name === "AbortError") {
                setErrorMsg("Confirm request timed out — please try again or check that the backend is reachable.");
            } else {
                console.error("PopUP: confirmUser error:", err);
                setErrorMsg("Failed to confirm account");
            }
        }
    }
    return (
        <AnimatePresence>
        <div className={`fixed inset-0 z-50 flex items-center justify-center ${props.visible ? 'block' : 'hidden'}`}>
            <div className="absolute inset-0 bg-black/10 backdrop-blur-sm" onClick={props.func} />
            {confirmed ? (
                <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.2 }}
                className="flex flex-col items-center justify-center gap-4 p-4 fixed bg-slate-900/70 backdrop-blur-2xl border border-white/10 rounded-3xl shadow-2xl ">
                    <div className="flex items-center justify-center gap-1 mb-2 rounded-full size-32 bg-emerald-400/10 border border-emerald-400/20 p-2 shadow-md">
                        <CircleCheck className="text-emerald-500 size-24" />
                    </div>
                    <div className="flex flex-col items-center justify-center gap-1">
                        <p className="text-xl font-bold tracking-tight text-white">Your Chess Account has been confirmed!</p>
                        <p className="text-sm text-slate-400">Thanks for confirming your account</p>
                    </div>
                    <div className="flex flex-col items-center justify-center gap-1 my-2 bg-white/5 border border-white/10 rounded-xl p-4">
                        <div className="flex items-center justify-center gap-4">
                            <GradientAvatar src={props.data?.body_data.avatar || lichess} alt="Profile Picture" size="lg" />
                            <p className="text-lg font-semibold">@{props.data?.body_data.platform_username}</p>
                        </div>
                        <div className="flex items-center justify-center gap-2 text-lg">
                            <p className={`${props.data?.body_data.platform === 'chess.com' ? 'text-green-500' : 'text-white'}`}>{props.data?.body_data.platform} <span>· Signed</span></p>  <CircleCheck className="text-green-500 size-5" />
                        </div>
                    </div>
                    <div className="flex items-center justify-center gap-4 mt-2 w-full">
                        <button className="btn btn-primary flex-1" onClick={() => {
                            props.func();
                            window.location.href = "/user";
                        }}>Close</button>
                    </div>
                </motion.div>
            ) :
            (
            <motion.div 
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.2 }}
            className="popup p-4"
            >
                <div className="flex items-center justify-center gap-1 mb-2">
                    <p className="text-lg font-bold">Chess Account Found!</p>
                    <CircleCheck className="text-emerald-500" />
                </div>
                <div className="h-px bg-slate-600"/>
                <div className="flex items-center gap-4 mt-4">
                    <GradientAvatar src={props.data?.body_data.avatar || lichess} alt="Profile Picture" size="xl" />
                    <div>
                        <p className="text-lg font-semibold flex items-center gap-1">@{props.data?.body_data.username} <CircleCheck className="text-emerald-500 size-4" /></p>
                        <p className="hover:underline hover:cursor-pointer flex items-center">{props.data?.body_data.platform_username} <ArrowUpRight /></p>
                        <p className="text-slate-600 text-sm">{props.data?.body_data.full_name}</p>
                    </div>
                </div>
                <div className="flex items-center justify-between gap-4 my-4">
                    <div className="flex flex-col">
                        <p className={`flex items-center gap-1 ${props.data?.body_data.gender === "male" ? "text-blue-500" : "text-pink-500"}`}>
                            {props.data?.body_data.gender} {props.data?.body_data.gender === "male" ? <Mars /> : <Venus />}
                        </p>
                        <p className={`flex items-center gap-1 ${props.data?.body_data.platform === "chess.com" ? "text-green-500" : "text-white"}`}>
                            {props.data?.body_data.platform} {props.data?.body_data.platform === "chess.com" ? <img src={chess_com} alt="Chess.com" className="size-5 object-contain " /> : 
                                <svg className="text-white" role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><title>Lichess</title><path d="M10.457 6.161a.237.237 0 0 0-.296.165c-.8 2.785 2.819 5.579 5.214 7.428.653.504 1.216.939 1.591 1.292 1.745 1.642 2.564 2.851 2.733 3.178a.24.24 0 0 0 .275.122c.047-.013 4.726-1.3 3.934-4.574a.257.257 0 0 0-.023-.06L18.204 3.407 18.93.295a.24.24 0 0 0-.262-.293c-1.7.201-3.115.435-4.5 1.425-4.844-.323-8.718.9-11.213 3.539C.334 7.737-.246 11.515.085 14.128c.763 5.655 5.191 8.631 9.081 9.532.993.229 1.974.34 2.923.34 3.344 0 6.297-1.381 7.946-3.85a.24.24 0 0 0-.372-.3c-3.411 3.527-9.002 4.134-13.296 1.444-4.485-2.81-6.202-8.41-3.91-12.749C4.741 4.221 8.801 2.362 13.888 3.31c.056.01.115 0 .165-.029l.335-.197c.926-.546 1.961-1.157 2.873-1.279l-.694 1.993a.243.243 0 0 0 .02.202l6.082 10.192c-.193 2.028-1.706 2.506-2.226 2.611-.287-.645-.814-1.364-2.306-2.803-.422-.407-1.21-.941-2.124-1.56-2.364-1.601-5.937-4.02-5.391-5.984a.239.239 0 0 0-.165-.295z"/></svg>}
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <div className="flex flex-col items-center justify-center">
                            <p className="flex items-center gap-1"> <img src={rapid} alt="Rapid" className="size-4" />Rapid</p>
                            <p>{props.data?.body_data.rapid}</p>
                        </div>
                        <div className="flex flex-col items-center justify-center">
                            <p className="flex items-center gap-1"> <img src={blitz} alt="Blitz" className="size-4" />Blitz</p>
                            <p>{props.data?.body_data.blitz}</p>
                        </div>
                        <div className="flex flex-col items-center justify-center">
                            <p className="flex items-center gap-1"> <img src={bullet} alt="Bullet" className="size-4" />Bullet</p>
                            <p>{props.data?.body_data.bullet}</p>
                        </div>
                    </div>
                </div>
                <div className="h-px bg-slate-600"/>
                <div className="flex items-center justify-center gap-4 mt-4 w-full">
                    <button className="btn btn-primary flex-1 hover:brightness-110" onClick={confirmUser}>Yes, that's me</button>
                    <button className="btn btn-secondary flex-1" onClick={props.func}>Cancel</button>
                </div>
                <div className='flex items-center justify-center gap-2 text-xs text-slate-500 mt-4'>
                    <Info className="size-4" />
                    <p>Chess.com players will be having their best ratings as default</p>
                </div>
                {errorMsg && <p className="text-red-500 text-sm mt-2">{errorMsg}</p>}
            </motion.div>)}
        </div>
        </AnimatePresence>
    );
}