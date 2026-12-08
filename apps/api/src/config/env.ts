import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
    PORT: z.coerce
        .number()
        .int()
        .positive()
        .default(5000),

    NODE_ENV: z
        .enum(["development", "production", "test"])
        .default("development"),

    MONGODB_URI: z
        .string()
        .min(1, "MONGODB_URI is required")
        .url("MONGODB_URI must be a valid URL")
        .refine(
            (value) =>
                value.startsWith("mongodb://") ||
                value.startsWith("mongodb+srv://"),
            "MONGODB_URI must use mongodb:// or mongodb+srv://"
        ),

    JWT_SECRET: z
        .string()
        .min(32, "JWT_SECRET must contain at least 32 characters"),

    JWT_EXPIRES_IN: z
        .string()
        .default("1d"),

    CORS_ORIGINS: z
        .string()
        .default("http://localhost:5173,http://localhost:5174"),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
    console.error(
        "Invalid environment variables:",
        parsedEnv.error.issues
    );

    process.exit(1);
}

export const env = parsedEnv.data;