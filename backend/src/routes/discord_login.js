import express from "express";
import crypto from "crypto";
import dotenv from "dotenv";
import db from "../config/database.js";
dotenv.config();

export const discordLoginRouter = express.Router();

const isProduction = process.env.NODE_ENV === "production";
const backendUrl = (
    process.env.BACKEND_URL || (isProduction ? "" : "http://localhost:3000")
).replace(/\/+$/, "");
const redirectUri =
    process.env.REDIRECT_URI5 ||
    process.env.DISCORD_REDIRECT_URI ||
    (backendUrl ? `${backendUrl}/api/auth/discord/callback` : "");
const frontendUrl = (
    process.env.FRONTEND_URL || (isProduction ? "" : "http://localhost:5173")
).replace(/\/+$/, "");
const clientId = process.env.CLIENT_ID5;
const clientSecret = process.env.CLIENT_SECRET5;
const cookieSameSite = isProduction ? (process.env.COOKIE_SAME_SITE || "none") : "lax";

discordLoginRouter.get("/discord", (req, res) => {
    if (!clientId || !redirectUri) {
        return res.status(500).send("Discord OAuth is not configured");
    }
    const state = crypto.randomBytes(16).toString("hex");
    res.cookie("discord_oauth_state", state, {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        maxAge: 5 * 60 * 1000
    });
    const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: "code",
        scope: "identify",
        state
    });

    res.redirect(`https://discord.com/api/oauth2/authorize?${params.toString()}`);
});

discordLoginRouter.get("/discord/callback", async (req, res) => {
    try {
        if (!clientId || !clientSecret || !redirectUri || !frontendUrl) {
            return res.status(500).send("Discord OAuth is not configured");
        }
        const { code, state } = req.query;
        if (!state || state !== req.cookies.discord_oauth_state) {
            return res.status(403).send("Invalid OAuth state");
        }
        res.clearCookie("discord_oauth_state", {
            httpOnly: true,
            secure: isProduction,
            sameSite: "lax",
        });
        if (!code) {
            return res.status(400).send("Missing code");
        }

        const tokenResponse = await fetch("https://discord.com/api/v10/oauth2/token", {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
                Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
            },
            body: new URLSearchParams({
                grant_type: "authorization_code",
                code,
                redirect_uri: redirectUri
            })
        })
        const tokenData = await tokenResponse.json();
        if (tokenData.error) {
            return res.status(400).send(`Error fetching access token: ${tokenData.error}`);
        }
        const userResponse = await fetch("https://discord.com/api/v10/users/@me", {
            headers: {
                Authorization: `Bearer ${tokenData.access_token}`,
            }
        });
        const discordUser = await userResponse.json();
        if (!userResponse.ok) {
            return res.status(400).send(`Error fetching user data: ${discordUser.message}`);
        }
        req.session.discordUser = {
            id: discordUser.id,
            username: discordUser.username,
            avatar: discordUser.avatar
        };
        let redirectPath = "/login?discord=connected";
        try {
            const existingPlayer = await db.execute(
                "SELECT 1 FROM application_users WHERE discord_id = ? LIMIT 1",
                [discordUser.id]
            );
            if (existingPlayer.rows.length > 0) {
                redirectPath = "/user";
            }
        } catch (lookupError) {
            console.error("Error checking existing player during OAuth callback:", lookupError);
        }

        req.session.save((err) => {
            if (err) {
                return res.status(500).send("session error");
            }
            return res.redirect(`${frontendUrl}${redirectPath}`);
        });
    } catch (error) {
        console.error("Error during Discord OAuth callback:", error);
        return res.status(500).send("Internal Server Error");
    }
});

discordLoginRouter.get("/discord/me", async (req, res) => {
    const discordUser = req.session?.discordUser;

    if (!discordUser) {
        return res.status(401).json({
            message: "No Discord user data found in session"
        });
    }

    try {
        const result = await db.execute(
            "SELECT platform, platform_username, rapid, blitz, bullet FROM application_users WHERE discord_id = ? LIMIT 1",
            [discordUser.id]
        );
        const row = result.rows[0];
        const player = row
            ? {
                platform: String(row.platform),
                platform_username: String(row.platform_username),
                rapid: Number(row.rapid),
                blitz: Number(row.blitz),
                bullet: Number(row.bullet),
            }
            : null;

        return res.json({
            ...discordUser,
            player,
        });
    } catch (error) {
        console.error("Error loading player profile:", error);
        return res.json({
            ...discordUser,
            player: null,
        });
    }
});

function clearUserSession(req, res) {
    const cookieOptions = {
        httpOnly: true,
        secure: isProduction,
        sameSite: cookieSameSite,
        path: "/",
    };

    if (!req.session) {
        res.clearCookie("connect.sid", cookieOptions);
        return res.status(200).json({ success: true });
    }

    req.session.destroy((err) => {
        res.clearCookie("connect.sid", cookieOptions);
        if (err) {
            return res.status(500).json({ error: "Failed to sign out" });
        }
        return res.status(200).json({ success: true });
    });
}

discordLoginRouter.post("/logout", (req, res) => {
    return clearUserSession(req, res);
});

discordLoginRouter.delete("/account", async (req, res) => {
    const discordUser = req.session?.discordUser;
    if (!discordUser?.id) {
        return res.status(401).json({ error: "Unauthorized" });
    }

    try {
        await db.execute(
            "DELETE FROM application_users WHERE discord_id = ?",
            [discordUser.id]
        );
        return clearUserSession(req, res);
    } catch (error) {
        console.error("Error deleting account:", error);
        return res.status(500).json({ error: "Failed to delete account" });
    }
});