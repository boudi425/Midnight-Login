import express from "express";
import { usersController, confirmController } from "../controllers/addUser.js"
export const userRouter = express.Router();

userRouter.post("/add", usersController);
userRouter.post("/confirm", confirmController)