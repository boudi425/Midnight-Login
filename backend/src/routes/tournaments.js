import express from "express";
import { requireAdmin } from "../controllers/admin.js";
import {
    createTournamentController,
    deleteTournamentController,
    getActiveTournamentController,
    listTournamentsController,
    previewTournamentController,
    updateTournamentController,
} from "../controllers/tournaments.js";

export const tournamentRouter = express.Router();

tournamentRouter.get("/tournaments/active", getActiveTournamentController);

tournamentRouter.get("/admin/tournaments", requireAdmin, listTournamentsController);
tournamentRouter.post("/admin/tournaments/preview", requireAdmin, previewTournamentController);
tournamentRouter.post("/admin/tournaments", requireAdmin, createTournamentController);
tournamentRouter.put("/admin/tournaments/:id", requireAdmin, updateTournamentController);
tournamentRouter.delete("/admin/tournaments/:id", requireAdmin, deleteTournamentController);
