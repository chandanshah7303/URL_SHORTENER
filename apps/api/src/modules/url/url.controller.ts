import type { Request, Response, NextFunction } from "express";

import {
    createUrlService,
    getAllUrlsService,
    getUrlByIdService,
    updateUrlService,
    deleteUrlService,
    resolveShortCodeService,
} from "./url.service.js";

import {
    createUrlSchema,
    updateUrlSchema,
    urlIdSchema,
    paginationSchema,
    shortCodeSchema,
} from "./url.validation.js";

import ApiError from "../../shared/ApiError.js";
import type { AuthRequest } from "../../middleware/auth.middleware.js";

// PUBLIC REDIRECT
export const redirectShortUrl = async (
    req: Request<{ shortCode: string }>,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const result = shortCodeSchema.safeParse(req.params.shortCode);

        if (!result.success) {
            return next(new ApiError(404, "Short URL not found"));
        }

        const url = await resolveShortCodeService(result.data);
        res.redirect(302, url.originalUrl);
    } catch (error) {
        next(error);
    }
};

// CREATE URL
export const createUrl = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const result = createUrlSchema.safeParse(req.body);

        if (!result.success) {
            return next(new ApiError(400, "Invalid URL input"));
        }

        const url = await createUrlService({
            ...result.data,
            userId: req.userId!,
        });

        res.status(201).json({
            success: true,
            message: "Short URL created successfully",
            data: url,
        });
    } catch (error) {
        next(error);
    }
};

// GET ALL URLS
export const getAllUrls = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const result = paginationSchema.safeParse(req.query);

        if (!result.success) {
            return next(new ApiError(400, "Invalid pagination parameters"));
        }

        const data = await getAllUrlsService(
            req.userId!,
            result.data.page,
            result.data.limit
        );

        res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        next(error);
    }
};

// GET SINGLE URL
export const getUrlById = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const result = urlIdSchema.safeParse(req.params.id);

        if (!result.success) {
            return next(new ApiError(400, "Invalid URL ID"));
        }

        const url = await getUrlByIdService(
            result.data,
            req.userId!
        );

        res.status(200).json({
            success: true,
            data: url,
        });
    } catch (error) {
        next(error);
    }
};

// UPDATE URL
export const updateUrl = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const idResult = urlIdSchema.safeParse(req.params.id);
        const bodyResult = updateUrlSchema.safeParse(req.body);

        if (!idResult.success || !bodyResult.success) {
            return next(new ApiError(400, "Invalid update details"));
        }

        const url = await updateUrlService(
            idResult.data,
            req.userId!,
            bodyResult.data
        );

        res.status(200).json({
            success: true,
            message: "URL updated successfully",
            data: url,
        });
    } catch (error) {
        next(error);
    }
};

// DELETE URL
export const deleteUrl = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const result = urlIdSchema.safeParse(req.params.id);

        if (!result.success) {
            return next(new ApiError(400, "Invalid URL ID"));
        }

        await deleteUrlService(
            result.data,
            req.userId!
        );

        res.status(200).json({
            success: true,
            message: "URL deleted successfully",
        });
    } catch (error) {
        next(error);
    }
};