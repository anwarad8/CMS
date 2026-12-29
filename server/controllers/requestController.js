import mongoose from 'mongoose';
import { CATEGORIES, BUILDINGS } from '../constants.js';
import Counter from '../models/Counter.js';
import MaintenanceRequest from '../models/MaintenanceRequest.js';
import {
  StorageError,
  deleteRequestPhoto,
  uploadRequestPhoto,
} from '../services/photoStorage.js';

export const DESCRIPTION_MIN_LENGTH = 10;
export const DESCRIPTION_MAX_LENGTH = 1000;

export async function generateRequestId(
  CounterModel = Counter,
  year = new Date().getFullYear()
) {
  const counter = await CounterModel.findOneAndUpdate(
    { _id: `request-${year}` },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );

  return `REQ-${year}-${String(counter.seq).padStart(5, '0')}`;
}

export function validateCreateRequest(body = {}) {
  const errors = {};

  const description =
    typeof body.description === 'string' ? body.description.trim() : '';
  const category = typeof body.category === 'string' ? body.category.trim() : '';
  const rawLocation =
    body.location && typeof body.location === 'object' && !Array.isArray(body.location)
      ? body.location
      : null;
  const building =
    rawLocation && typeof rawLocation.building === 'string'
      ? rawLocation.building.trim()
      : '';

  if (!description) {
    errors.description = 'Description is required';
  } else if (description.length < DESCRIPTION_MIN_LENGTH) {
    errors.description = `Description must be at least ${DESCRIPTION_MIN_LENGTH} characters`;
  } else if (description.length > DESCRIPTION_MAX_LENGTH) {
    errors.description = `Description must be at most ${DESCRIPTION_MAX_LENGTH} characters`;
  }

  if (!category) {
    errors.category = 'Category is required';
  } else if (!CATEGORIES.includes(category)) {
    errors.category = 'Category must be one of the supported values';
  }

  if (!building) {
    errors['location.building'] = 'Building is required';
  } else if (!BUILDINGS.includes(building)) {
    errors['location.building'] = 'Building must be one of the supported values';
  }

  let room;
  if (rawLocation && rawLocation.room !== undefined && rawLocation.room !== null) {
    if (typeof rawLocation.room !== 'string') {
      errors['location.room'] = 'Room must be a string';
    } else {
      const trimmedRoom = rawLocation.room.trim();
      if (trimmedRoom) {
        room = trimmedRoom;
      }
    }
  }

  const location = { building };
  if (room) {
    location.room = room;
  }

  return {
    errors,
    data: {
      description,
      category,
      location,
    },
  };
}

export function formatPhoto(photo, requestDocId) {
  if (!photo) {
    return null;
  }

  const fallbackUrl = requestDocId ? `/api/requests/${requestDocId}/photo` : null;

  return {
    url: photo.url || fallbackUrl,
    mimeType: photo.mimeType,
    size: photo.size,
    originalName: photo.originalName,
  };
}

export function formatRequest(doc) {
  return {
    id: String(doc._id),
    requestId: doc.requestId,
    description: doc.description,
    category: doc.category,
    location: {
      building: doc.location.building,
      ...(doc.location.room ? { room: doc.location.room } : {}),
    },
    photo: formatPhoto(doc.photo, doc._id),
    status: doc.status,
    requester: String(doc.requester),
    createdAt: doc.createdAt,
    ...(doc.updatedAt ? { updatedAt: doc.updatedAt } : {}),
  };
}

export function createRequestHandler({
  MaintenanceRequestModel = MaintenanceRequest,
  CounterModel = Counter,
  generateId = generateRequestId,
  generateDocId = () => new mongoose.Types.ObjectId(),
  uploadPhoto = uploadRequestPhoto,
  deletePhoto = deleteRequestPhoto,
} = {}) {
  return async function createRequest(req, res, next) {
    let uploadedPhoto = null;

    try {
      const { errors, data } = validateCreateRequest(req.body);

      if (Object.keys(errors).length > 0) {
        return res.status(400).json({
          success: false,
          code: 'VALIDATION_ERROR',
          message: 'Validation failed',
          errors,
        });
      }

      const requesterId = req.user?._id ?? req.user?.id;
      if (!requesterId) {
        return res.status(401).json({
          success: false,
          code: 'UNAUTHORIZED',
          message: 'Not authorized',
        });
      }

      let docId;
      let photoMetadata = null;

      if (req.file) {
        docId = generateDocId();
        const stored = await uploadPhoto(req.file, { requestId: String(docId) });
        if (!stored || !stored.storageKey) {
          throw new StorageError();
        }
        uploadedPhoto = stored;
        photoMetadata = {
          ...stored,
          url: stored.url || `/api/requests/${docId}/photo`,
        };
      }

      const requestId = await generateId(CounterModel);

      const created = await MaintenanceRequestModel.create({
        ...(docId ? { _id: docId } : {}),
        requestId,
        description: data.description,
        category: data.category,
        location: data.location,
        photo: photoMetadata,
        requester: requesterId,
      });

      return res.status(201).json({
        success: true,
        request: formatRequest(created),
      });
    } catch (error) {
      if (uploadedPhoto?.storageKey) {
        try {
          await deletePhoto(uploadedPhoto.storageKey);
        } catch (cleanupError) {
          console.error('Failed to clean up orphaned request photo:', cleanupError);
        }
      }

      if (error instanceof StorageError) {
        return res.status(error.statusCode).json({
          success: false,
          code: error.code,
          message: error.message,
          ...(error.statusCode < 500 ? { errors: { photo: error.message } } : {}),
        });
      }

      if (error?.name === 'ValidationError') {
        const fieldErrors = {};
        for (const [field, err] of Object.entries(error.errors || {})) {
          fieldErrors[field] = err.message;
        }
        return res.status(400).json({
          success: false,
          code: 'VALIDATION_ERROR',
          message: 'Validation failed',
          errors: fieldErrors,
        });
      }

      return next(error);
    }
  };
}

export const createRequest = createRequestHandler();
