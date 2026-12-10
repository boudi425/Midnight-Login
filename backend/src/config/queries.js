import db from "./database.js";

db.execute(`
    ALTER TABLE application_users
    ADD COLUMN Discord_ID INTEGER UNIQUE;
`)