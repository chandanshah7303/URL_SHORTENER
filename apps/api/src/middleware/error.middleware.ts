import type { Request, Response, NextFunction } from "express";
import ApiError from "../shared/ApiError.js";

export const errorMiddleware = (
    err: Error,
    _req: Request,
    res: Response,
    _next: NextFunction
): void => {
    console.error("Original Error:", err);

    const statusCode =
        err instanceof ApiError ? err.statusCode : 500;

    const message =
        err instanceof ApiError
            ? err.message
            : "Internal Server Error";

    res.status(statusCode).json({
        success: false,
        message,
        statusCode,
    });
};