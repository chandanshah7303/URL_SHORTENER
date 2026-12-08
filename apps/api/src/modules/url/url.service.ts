import Url from "./url.model.js";
import { generateShortCode } from "./url.utils.js";
import type {
  CreateUrlInput,
  UpdateUrlInput,
} from "./url.validation.js";

import ApiError from "../../shared/ApiError.js";

export const createUrlService = async (
  data: CreateUrlInput & { userId: string }
) => {
  const shortCode = generateShortCode();

  return await Url.create({
    ...data,
    shortCode,
  });
};

// Get all URLs belonging to a user
export const getAllUrlsService = async (
  userId: string,
  page: number,
  limit: number
) => {
  const skip = (page - 1) * limit;

  const [urls, total] = await Promise.all([
    Url.find({ userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Url.countDocuments({ userId }),
  ]);

  return {
    urls,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Get a single URL
export const getUrlByIdService = async (
  urlId: string,
  userId: string
) => {
  const url = await Url.findOne({
    _id: urlId,
    userId,
  });

  if (!url) {
    throw new ApiError(404, "URL not found");
  }

  return url;
};

// Update URL
export const updateUrlService = async (
  urlId: string,
  userId: string,
  data: UpdateUrlInput
) => {
  const url = await Url.findOneAndUpdate(
    {
      _id: urlId,
      userId,
    },
    {
      $set: data,
    },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!url) {
    throw new ApiError(404, "URL not found");
  }

  return url;
};

// Delete URL
export const deleteUrlService = async (
  urlId: string,
  userId: string
) => {
  const url = await Url.findOneAndDelete({
    _id: urlId,
    userId,
  });

  if (!url) {
    throw new ApiError(404, "URL not found");
  }

  return url;
};

// Resolve an active short URL and atomically record the visit.
export const resolveShortCodeService = async (shortCode: string) => {
  const url = await Url.findOneAndUpdate(
    {
      shortCode,
      isActive: true,
      $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
    },
    { $inc: { clickCount: 1 } },
    { new: true }
  ).select("originalUrl");

  if (!url) {
    throw new ApiError(404, "Short URL not found or expired");
  }

  return url;
};