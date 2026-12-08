import type { Request, Response, NextFunction } from "express";

import { registerService, loginService } from "./auth.service.js";
import { registerSchema, loginSchema } from "./auth.validation.js";
import ApiError from "../../shared/ApiError.js";

export const register = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const result = registerSchema.safeParse(req.body);

        if (!result.success) {
            return next(new ApiError(400, "Invalid registration details"));
        }

        const user = await registerService(result.data);

        res.status(201).json({
            success: true,
            message: "Registration successful",
            data: user,
        });
    } catch (error) {
        next(error);
    }
};

export const login = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const result = loginSchema.safeParse(req.body);

        if (!result.success) {
            return next(new ApiError(400, "Invalid login details"));
        }

        const data = await loginService(result.data);

        res.status(200).json({
            success: true,
            message: "Login successful",
            data,
        });
    } catch (error) {
        next(error);
    }
};