import mongoose from 'mongoose';
import {
    CATEGORIES,
    BUILDINGS,
    ALLOWED_PHOTO_MIME_TYPES,
    PHOTO_MAX_SIZE_BYTES
} from '../constants.js';

const photoSchema = new mongoose.Schema(
    {
        url: {
            type: String,
            required: true,
            trim: true
        },

        // Internal storage identifier (provider publicId if using cloud storage).
        // Never exposed in HTTP API responses.
        storageKey: {
            type: String,
            required: true,
            trim: true
        },

        mimeType: {
            type: String,
            enum: ALLOWED_PHOTO_MIME_TYPES,
            required: true
        },

        size: {
            type: Number,
            required: true,
            min: 1,
            max: PHOTO_MAX_SIZE_BYTES
        },

        originalName: {
            type: String,
            required: true,
            trim: true,
            maxlength: 255
        },

        uploadedAt: {
            type: Date,
            default: Date.now
        }
    },
    {
        _id: false
    }
);

const maintenanceRequestSchema = new mongoose.Schema(
    {
        requestId: {
            type: String,
            required: true,
            unique: true
        },

        description: {
            type: String,
            required: true,
            trim: true,
            minlength: 10,
            maxlength: 1000
        },

        category: {
            type: String,
            enum: CATEGORIES,
            required: true
        },

        location: {
            building: {
                type: String,
                enum: BUILDINGS,
                required: true
            },

            room: {
                type: String,
                trim: true
            }
        },

        photo: {
            type: photoSchema,
            default: null
        },

        status: {
            type: String,
            default: 'Submitted'
        },

        requester: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        }
    },
    {
        timestamps: true
    }
);

const MaintenanceRequest =
    mongoose.models.MaintenanceRequest ||
    mongoose.model('MaintenanceRequest', maintenanceRequestSchema);

export default MaintenanceRequest;
