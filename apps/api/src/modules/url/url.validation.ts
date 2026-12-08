import { z } from "zod";

const httpUrlSchema = z
    .string()
    .trim()
    .url("Please provide a valid URL")
    .refine(
        (value) => {
            const protocol = new URL(value).protocol;
            return protocol === "http:" || protocol === "https:";
        },
        "Only HTTP and HTTPS URLs are allowed"
    );

export const createUrlSchema = z.object({
    originalUrl: httpUrlSchema,

    title: z.string().trim().max(100).optional(),
});

export const updateUrlSchema = z
    .object({
        originalUrl: httpUrlSchema.optional(),

        title: z.string().trim().max(100).optional(),

        isActive: z.boolean().optional(),
    })
    .refine(
        (data) => Object.keys(data).length > 0,
        "At least one field is required"
    );

export const urlIdSchema = z
    .string()
    .regex(/^[a-f\d]{24}$/i, "Invalid URL ID");

export const shortCodeSchema = z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/, "Invalid short code");

export const paginationSchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
});

export type CreateUrlInput = z.infer<typeof createUrlSchema>;
export type UpdateUrlInput = z.infer<typeof updateUrlSchema>;