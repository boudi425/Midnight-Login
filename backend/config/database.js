import dotenv from "dotenv";
import { createClient } from "@libsql/client";

dotenv.config();

const db = createClient({
    url: process.env.TURSO_DATABASE_URL,
    authToken: process.env.TURSO_AUTH_TOKEN,
})

export default db;