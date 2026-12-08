import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

import { env } from "../config/env.js";
import ApiError from "../shared/ApiError.js";

export interface AuthRequest extends Request {
    userId?: string;
}

export const authenticate = (
    req: AuthRequest,
    _res: Response,
    next: NextFunction
): void => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return next(new ApiError(401, "Authentication required"));
        }

        const token = authHeader.split(" ")[1];

        if (!token) {
            return next(new ApiError(401, "Invalid authentication token"));
        }

        const decoded = jwt.verify(token, env.JWT_SECRET);

        if (typeof decoded === "string" || !decoded.sub) {
            return next(new ApiError(401, "Invalid authentication token"));
        }

        req.userId = decoded.sub;

        next();
    } catch {
        next(new ApiError(401, "Invalid or expired token"));
    }
};