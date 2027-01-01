import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
    {
        fullName: {
            type: String,
            required: true,
            trim: true
        },

        universityId: {
            type: String,
            required: false,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        password: {
            type: String,
            required: true
        },

        userType: {
            type: String,
            enum: ['student', 'staff'],
            required: true
        },

        role: {
            type: String,
            enum: ['student', 'staff', 'technician', 'admin'],
            default: 'student'
        },

        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

const User = mongoose.models.User || mongoose.model('User', userSchema);

export default User;
