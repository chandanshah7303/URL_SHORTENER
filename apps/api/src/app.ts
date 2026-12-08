import express from "express";
import cors from "cors";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { env } from "./config/env.js";

import { errorMiddleware } from "./middleware/error.middleware.js";
import ApiError from "./shared/ApiError.js";

import urlRoutes from "./modules/url/url.routes.js";
import { redirectShortUrl } from "./modules/url/url.controller.js";
import authRoutes from "./modules/auth/auth.routes.js";

const app = express();

// Security middleware
app.use(helmet());
const allowedOrigins = env.CORS_ORIGINS.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Requests without an Origin header include direct navigations to short links.
      callback(null, !origin || allowedOrigins.includes(origin));
    },
  })
);

// Request parsing
app.use(express.json({ limit: "10kb" }));

// HTTP request logging
app.use(pinoHttp());

// Health check
app.get("/api/v1/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "LinkForge API is running",
    timestamp: new Date().toISOString(),
  });
});

// Temporary error testing route
app.get("/api/v1/test-error", (_req, _res, next) => {
  next(new ApiError(404, "This is a test error"));
});

// API routes
app.use("/api/v1/urls", urlRoutes);
app.use("/api/v1/auth", authRoutes);

// Public short URL redirect (kept outside the authenticated API router).
app.get("/:shortCode", redirectShortUrl);

// 404 middleware
app.use((_req, _res, next) => {
  next(new ApiError(404, "Route not found"));
});

// Centralised error middleware
app.use(errorMiddleware);

export default app;