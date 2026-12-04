import express from "express";
import { adminLoginController, adminPlayersController } from "../controllers/admin.js";

export const adminRouter = express.Router();

adminRouter.post("/admin/login", adminLoginController);
adminRouter.get("/admin/players", adminPlayersController);
