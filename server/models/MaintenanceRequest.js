import mongoose from 'mongoose';
import { CATEGORIES, BUILDINGS } from '../constants.js';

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
