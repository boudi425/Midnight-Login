import dotenv from "dotenv";
dotenv.config();
import express from "express";
import db from "./src/config/database.js";
import cors from "cors";
import { userRouter } from "./src/routes/add.js";
import { adminRouter } from "./src/routes/admin.js";
import { discordLoginRouter } from "./src/routes/discord_login.js";
import { tournamentRouter } from "./src/routes/tournaments.js";
import cookieParser from "cookie-parser";
import session from "express-session";
import { SESSION_TTL_MS, TursoSessionStore, initSessionTable } from "./src/config/sessionStore.js";
import { initAnnouncementsTable } from "./src/controllers/announcements.js";
import { initTournamentsTable } from "./src/controllers/tournaments.js";

const app = express();
const isProduction = process.env.NODE_ENV === "production";
if (isProduction) {
  app.set("trust proxy", 1);
}

const frontendOrigin = (
  process.env.FRONTEND_URL || (isProduction ? "" : "http://localhost:5173")
).replace(/\/+$/, "");

if (isProduction && !frontendOrigin) {
  throw new Error("FRONTEND_URL environment variable is required in production");
}

const sessionSecret = process.env.SESSION_SECRET || (isProduction ? "" : "dev-session-secret");
if (isProduction && !sessionSecret) {
  throw new Error("SESSION_SECRET environment variable is required in production");
}

const cookieSameSite = isProduction ? (process.env.COOKIE_SAME_SITE || "none") : "lax";

app.use(
  cors({
    origin: frontendOrigin,
    credentials: true,
  }),
);
app.use(express.json());
app.use(cookieParser());
app.use(session({
  store: new TursoSessionStore(SESSION_TTL_MS),
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    secure: isProduction,
    sameSite: cookieSameSite,
    maxAge: SESSION_TTL_MS, // 7 days
  }
}));

const PORT = process.env.PORT || 3000;
await db.execute(`
    CREATE TABLE IF NOT EXISTS application_users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        discord_id INTEGER UNIQUE,
        username TEXT NOT NULL,
        full_name TEXT,
        gender TEXT NOT NULL,
        platform TEXT NOT NULL,
        platform_username TEXT NOT NULL,
        rapid INTEGER NOT NULL,
        blitz INTEGER NOT NULL,
        bullet INTEGER NOT NULL
    )
`)
await initSessionTable();
await initAnnouncementsTable();
await initTournamentsTable();

app.use("/api", userRouter);
app.use("/api", adminRouter);
app.use("/api/auth", discordLoginRouter);
app.use("/api", tournamentRouter);

console.log("Database initialized!");

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});