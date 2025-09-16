// api.js
import express from "express";
import cors from "cors";
import useragent from "express-useragent";
import { authMiddleware } from "./src/core/middlewares/auth.js";
import routes from "./src/routes/index.js";
import compression from "compression";

const app = express();

// Middleware
app.use(cors());
app.use(compression());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(useragent.express());
app.use(express.static("public")); // Move to config if needed

// Routes
app.use("/api", authMiddleware, routes);

export default app;
