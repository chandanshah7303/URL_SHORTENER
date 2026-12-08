import { randomBytes } from "node:crypto";

export const generateShortCode = (): string => {
    return randomBytes(5).toString("base64url");
};