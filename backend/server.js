import dotenv from "dotenv";
import express from "express";
import db from "./src/config/database.js";
import cors from "cors";
import { userRouter } from "./src/routes/add.js";
import { adminRouter } from "./src/routes/admin.js";
const app = express();
dotenv.config();
app.use(express.json());

const PORT = process.env.PORT || 3000;
app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  }),
);
await db.execute(`
    CREATE TABLE IF NOT EXISTS application_users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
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

app.use("/api", userRouter);
app.use("/api", adminRouter);

console.log("Database initialized!");

app.listen(PORT, () => {
    console.log(`Server is running on port http://localhost:${PORT}`);
})