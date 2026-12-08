import { Router } from "express";

import {
    createUrl,
    getAllUrls,
    getUrlById,
    updateUrl,
    deleteUrl,
} from "./url.controller.js";

import { authenticate } from "../../middleware/auth.middleware.js";

const router = Router();

router.use(authenticate);

router.post("/", createUrl);

router.get("/", getAllUrls);

router.get("/:id", getUrlById);

router.patch("/:id", updateUrl);

router.delete("/:id", deleteUrl);

export default router;