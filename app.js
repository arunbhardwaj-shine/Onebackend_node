//api.js
import express from "express";
import apiRouter from "./src/routes/api.router.js";
import cors from "cors";
import { authMiddleware } from "./src/middlewares/authMiddleware.js";
import authRoutes from "./src/auth/router.js";
import useragent from "express-useragent";
const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static("public"));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(useragent.express());
app.use("/api/auth", authRoutes);
app.use("/api", authMiddleware, apiRouter);

export default app;
