import mongoose, { Schema, Document, Types } from "mongoose";

export interface IUrl extends Document {
    userId: Types.ObjectId;
    originalUrl: string;
    shortCode: string;
    title?: string;
    isActive: boolean;
    clickCount: number;
    expiresAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

const urlSchema = new Schema<IUrl>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            required: true,
            ref: "User",
        },

        originalUrl: {
            type: String,
            required: true,
            trim: true,
        },

        shortCode: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },

        title: {
            type: String,
            trim: true,
            maxlength: 100,
        },

        isActive: {
            type: Boolean,
            default: true,
        },

        clickCount: {
            type: Number,
            default: 0,
            min: 0,
        },

        expiresAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

urlSchema.index({ userId: 1, createdAt: -1 });

const Url = mongoose.model<IUrl>("Url", urlSchema);

export default Url;