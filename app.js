// app.js
import express from "express";
import cors from "cors";
import compression from "compression";
import useragent from "express-useragent";
import morgan from "morgan";
import routes from "./src/routes/index.js";

const app = express();

// ----- Middleware -----
// Security & Optimization
app.use(cors());
app.use(compression());
app.use(useragent.express());

// Logging (only in development)
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files (configurable via .env)
app.use(express.static(process.env.STATIC_PATH || "public"));

// ----- Routes -----
app.use(process.env.API_PREFIX || "/api", routes);

// ----- Error Handler -----
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ error: err.message || "Server Error" });
});

export default app;
