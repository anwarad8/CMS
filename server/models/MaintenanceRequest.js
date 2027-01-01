import mongoose from 'mongoose';
import {
    CATEGORIES,
    CAMPUS_AREAS,
    BUILDING_NAMES,
    REQUEST_STATUSES,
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

        title: {
            type: String,
            required: true,
            trim: true,
            minlength: 1,
            maxlength: 100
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
            campusArea: {
                type: String,
                enum: CAMPUS_AREAS,
                required: true
            },

            building: {
                type: String,
                enum: BUILDING_NAMES,
                required: true
            },

            floor: {
                type: String,
                trim: true,
                maxlength: 10
            },

            room: {
                type: String,
                trim: true,
                maxlength: 20
            }
        },

        photo: {
            type: photoSchema,
            default: null
        },

        status: {
            type: String,
            enum: REQUEST_STATUSES,
            default: 'Submitted',
            required: true
        },

        requester: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true
        },

        assignedWorker: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null
        },

        rejectionReason: {
            type: String,
            trim: true,
            maxlength: 500,
            default: null
        },

        notes: [
            {
                text: {
                    type: String,
                    required: true,
                    trim: true,
                    minlength: 1,
                    maxlength: 500
                },
                author: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: 'User',
                    required: true
                },
                createdAt: {
                    type: Date,
                    default: Date.now
                }
            }
        ],

        statusHistory: [
            {
                oldStatus: {
                    type: String,
                    enum: [...REQUEST_STATUSES, null],
                    default: null
                },
                newStatus: {
                    type: String,
                    enum: REQUEST_STATUSES,
                    required: true
                },
                changedBy: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: 'User',
                    required: true
                },
                changedAt: {
                    type: Date,
                    default: Date.now
                }
            }
        ],

        assignmentHistory: [
            {
                previousWorker: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User',
                default: null
                },
                worker: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User',
                required: true
                },
                assignedBy: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User',
                required: true
                },
                assignedAt: {
                type: Date,
                default: Date.now
                },
                isCurrent: {
                type: Boolean,
                default: true
                }
            }
        ]
    },
    {
        timestamps: true
    }
);

maintenanceRequestSchema.index({ requester: 1, createdAt: -1, _id: -1 });

const MaintenanceRequest =
    mongoose.models.MaintenanceRequest ||
    mongoose.model('MaintenanceRequest', maintenanceRequestSchema);

export default MaintenanceRequest;
