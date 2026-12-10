import express from "express";
import { adminLoginController, adminPlayersController, requireAdmin } from "../controllers/admin.js";
import {
    createAnnouncementController,
    deleteAnnouncementController,
    listAnnouncementsController,
    updateAnnouncementController,
} from "../controllers/announcements.js";

export const adminRouter = express.Router();

adminRouter.post("/admin/login", adminLoginController);
adminRouter.get("/admin/players", requireAdmin, adminPlayersController);

adminRouter.get("/announcements", listAnnouncementsController);
adminRouter.post("/admin/announcements", requireAdmin, createAnnouncementController);
adminRouter.put("/admin/announcements/:id", requireAdmin, updateAnnouncementController);
adminRouter.delete("/admin/announcements/:id", requireAdmin, deleteAnnouncementController);
