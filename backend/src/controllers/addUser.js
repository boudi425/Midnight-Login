import db from "../config/database.js";
import dotenv from "dotenv";
dotenv.config();

const Chess_com_URL = "https://api.chess.com/pub/";
const Lichess_URL = "https://lichess.org/api/";
let URL = ""
export async function usersController(req, res) {
    try {
        let { username, gender, platform, platform_username } = req.body;
        console.log(username, gender, platform, platform_username)
        username = username.trim().toLowerCase();
        platform_username = platform_username.trim().toLowerCase();
        if (!username || !gender || !platform || !platform_username) {
            return res.status(400).json({ error: "Missing required fields" });
        }
        const users = await db.execute("SELECT * FROM application_users WHERE username = ?", [username]);
        if (users.rows.length > 0) {
            console.log("Username already exists");
            return res.status(400).json({ error: "Username already exists" });
        }
    
    if (platform === "chess.com") {
        const response = await fetch(`${Chess_com_URL}player/${platform_username}`);
        console.log(`${Chess_com_URL}player/${platform_username}`);
        if (!response.ok) {
            console.log("Invalid chess.com username");
            return res.status(400).json({ error: "Invalid chess.com username" });
        } 
        const ratingData = await fetch(`${Chess_com_URL}player/${platform_username}/stats`);
        if (!ratingData.ok) {
            console.log("Unable to fetch chess.com ratings");
            return res.status(400).json({ error: "Unable to fetch chess.com ratings" });
        }
        const data = await response.json();
        const ratingStats = await ratingData.json();
        const { avatar, name } = data;
        const rapid = ratingStats.chess_rapid ? ratingStats.chess_rapid.best.rating : 400;
        const blitz = ratingStats.chess_blitz ? ratingStats.chess_blitz.best.rating : 400;
        const bullet = ratingStats.chess_bullet ? ratingStats.chess_bullet.best.rating : 400;
        const body_data = {
            username: username,
            full_name: name,
            avatar: avatar || "https://www.chess.com/bundles/web/images/user-image.007dad08.svg",
            gender: gender,
            platform: platform,
            platform_username: platform_username,
            rapid: rapid,
            blitz: blitz,
            bullet: bullet
        }
        console.log("Chess.com: ", body_data);
        return res.status(201).json({ body_data });

    } else if (platform === "lichess") {
        const response = await fetch(`${Lichess_URL}user/${platform_username}`);
        console.log(`${Lichess_URL}user/${platform_username}`)
        if (!response.ok) {
            console.log("Invalid lichess.com username")
            return res.status(400).json({ error: "Invalid lichess.com username" });
        } 
        const data = await response.json();
        const rapid = data.perfs ? data.perfs.rapid.rating : 400;
        const blitz = data.perfs ? data.perfs.blitz.rating : 400;
        const bullet = data.perfs ? data.perfs.bullet.rating : 400;
        const body_data = {
            username: username,
            full_name: username,
            avatar: null,
            gender: gender,
            platform: platform,
            platform_username: platform_username,
            rapid: rapid,
            blitz: blitz,
            bullet: bullet
        }
        console.log("Lichess.com: ", body_data);
        return res.status(201).json({ body_data });
    }
    } catch (error) {
        console.error("Error adding user:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
}
export async function confirmController(req, res) {
    const { confirmation, username, full_name, gender, platform, platform_username, rapid, blitz, bullet } = req.body;
    try {
        if (confirmation) {
            await db.execute(
                "INSERT INTO application_users (username, full_name, gender, platform, platform_username, rapid, blitz, bullet) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                [username, full_name || null, gender, platform, platform_username, rapid, blitz, bullet]
            );
            return res.status(201).json({ success: true });
        
        }
    } catch (error) {
        console.error("Error adding user:", error);
        return res.status(500).json({error: "Internal server error"});
    }
}