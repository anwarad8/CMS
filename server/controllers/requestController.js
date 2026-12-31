import mongoose from 'mongoose';
import {
  BUILDING_METADATA,
  CAMPUS_AREAS,
  CATEGORIES,
  FLOOR_MAX_LENGTH,
  ROOM_MAX_LENGTH,
  TITLE_MAX_LENGTH,
} from '../constants.js';
import Counter from '../models/Counter.js';
import MaintenanceRequest from '../models/MaintenanceRequest.js';
import {
  StorageError,
  deleteRequestPhoto,
  uploadRequestPhoto,
} from '../services/photoStorage.js';

export const DESCRIPTION_MIN_LENGTH = 10;
export const DESCRIPTION_MAX_LENGTH = 1000;
export const PHOTO_UPLOAD_TIMEOUT_MS = 15000;

const STORAGE_UNAVAILABLE_CODES = new Set([
  'ETIMEDOUT',
  'ESOCKETTIMEDOUT',
  'ECONNREFUSED',
  'ECONNRESET',
  'ENOTFOUND',
  'EAI_AGAIN',
  'EHOSTUNREACH',
  'ENOSPC',
  'EACCES',
  'EPERM',
  'EROFS',
]);

function logSafeError(label, error, extra = {}) {
  console.error(label, {
    ...extra,
    name: error?.name,
    code: error?.code,
    message: error?.message,
  });
}

function isStorageUnavailableError(error) {
  if (STORAGE_UNAVAILABLE_CODES.has(error?.code)) {
    return true;
  }

  if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
    return true;
  }

  return /time(d\s*)?out/i.test(String(error?.message ?? ''));
}

function toStorageError(error) {
  if (error instanceof StorageError) {
    return error;
  }

  if (isStorageUnavailableError(error)) {
    return new StorageError({
      statusCode: 503,
      code: 'SERVICE_UNAVAILABLE',
      message:
        'Photo storage is temporarily unavailable. Your request was not saved. Please try again.',
      cause: error,
    });
  }

  return new StorageError({
    statusCode: 502,
    code: 'PHOTO_STORAGE_ERROR',
    message:
      'Could not store the photo right now. Your request was not saved. Please try again.',
    cause: error,
  });
}

async function uploadWithTimeout(uploadPhoto, file, options, timeoutMs, deletePhoto) {
  const uploadPromise = Promise.resolve().then(() => uploadPhoto(file, options));
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    return uploadPromise;
  }

  let timerId;
  let timedOut = false;

  // Attach handlers so a late completion after timeout is cleaned up without unhandled rejections.
  uploadPromise.then(
    (stored) => {
      if (timedOut && stored?.storageKey) {
        Promise.resolve()
          .then(() => deletePhoto(stored.storageKey))
          .catch((cleanupError) => {
            logSafeError('Failed to clean up timed-out request photo:', cleanupError, {
              storageKey: stored.storageKey,
            });
          });
      }
    },
    (lateError) => {
      if (timedOut) {
        logSafeError('Timed-out photo upload later failed:', lateError);
      }
    }
  );

  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      timedOut = true;
      reject(
        new StorageError({
          statusCode: 503,
          code: 'SERVICE_UNAVAILABLE',
          message:
            'Photo storage is temporarily unavailable. Your request was not saved. Please try again.',
        })
      );
    }, timeoutMs);
  });

  try {
    return await Promise.race([uploadPromise, timeoutPromise]);
  } finally {
    clearTimeout(timerId);
  }
}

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

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description =
    typeof body.description === 'string' ? body.description.trim() : '';
  const category = typeof body.category === 'string' ? body.category.trim() : '';
  const rawLocation =
    body.location && typeof body.location === 'object' && !Array.isArray(body.location)
      ? body.location
      : null;
  const campusArea =
    rawLocation && typeof rawLocation.campusArea === 'string'
      ? rawLocation.campusArea.trim()
      : '';
  const building =
    rawLocation && typeof rawLocation.building === 'string'
      ? rawLocation.building.trim()
      : '';
  const buildingMetadata = BUILDING_METADATA.find((item) => item.name === building);
  const floor =
    rawLocation && typeof rawLocation.floor === 'string' ? rawLocation.floor.trim() : '';
  const room =
    rawLocation && typeof rawLocation.room === 'string' ? rawLocation.room.trim() : '';

  if (!title) {
    errors.title = 'Title is required';
  } else if (title.length > TITLE_MAX_LENGTH) {
    errors.title = `Title must be ${TITLE_MAX_LENGTH} characters or fewer`;
  }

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

  if (!campusArea) {
    errors['location.campusArea'] = 'Campus area is required';
  } else if (!CAMPUS_AREAS.includes(campusArea)) {
    errors['location.campusArea'] = 'Campus area must be one of the supported values';
  }

  if (!building) {
    errors['location.building'] = 'Building is required';
  } else if (!buildingMetadata) {
    errors['location.building'] = 'Building must be one of the supported values';
  } else if (buildingMetadata.campusArea !== campusArea) {
    errors['location.building'] = 'Building must be in the selected campus area';
  }

  if (rawLocation?.floor !== undefined && rawLocation.floor !== null) {
    if (typeof rawLocation.floor !== 'string') {
      errors['location.floor'] = 'Floor must be a string';
    } else if (floor.length > FLOOR_MAX_LENGTH) {
      errors['location.floor'] = `Floor must be ${FLOOR_MAX_LENGTH} characters or fewer`;
    }
  }

  if (rawLocation?.room !== undefined && rawLocation.room !== null) {
    if (typeof rawLocation.room !== 'string') {
      errors['location.room'] = 'Room must be a string';
    } else if (room.length > ROOM_MAX_LENGTH) {
      errors['location.room'] = `Room or dorm number must be ${ROOM_MAX_LENGTH} characters or fewer`;
    }
  }

  if (buildingMetadata?.isDormitory) {
    if (!floor) {
      errors['location.floor'] = 'Floor is required for dormitories';
    }
    if (!room) {
      errors['location.room'] = 'Room or dorm number is required for dormitories';
    }
  }

  const location = { campusArea, building };
  if (floor) {
    location.floor = floor;
  }
  if (room) {
    location.room = room;
  }

  return {
    errors,
    data: {
      title,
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
    title: doc.title,
    description: doc.description,
    category: doc.category,
    location: {
      campusArea: doc.location.campusArea,
      building: doc.location.building,
      ...(doc.location.floor ? { floor: doc.location.floor } : {}),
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
  uploadTimeoutMs = PHOTO_UPLOAD_TIMEOUT_MS,
} = {}) {
  return async function createRequest(req, res, next) {
    let uploadedPhoto = null;
    let requestSaved = false;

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
        let stored;
        try {
          stored = await uploadWithTimeout(
            uploadPhoto,
            req.file,
            { requestId: String(docId) },
            uploadTimeoutMs,
            deletePhoto
          );
        } catch (storageError) {
          logSafeError('Request photo upload failed:', storageError);
          throw toStorageError(storageError);
        }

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
        title: data.title,
        description: data.description,
        category: data.category,
        location: data.location,
        photo: photoMetadata,
        statusHistory: [
          {
            oldStatus: null,
            newStatus: 'Submitted',
            changedBy: requesterId,
          },
        ],
        requester: requesterId,
      });
      requestSaved = true;

      return res.status(201).json({
        success: true,
        request: formatRequest(created),
      });
    } catch (error) {
      if (uploadedPhoto?.storageKey && !requestSaved) {
        try {
          await deletePhoto(uploadedPhoto.storageKey);
        } catch (cleanupError) {
          logSafeError('Failed to clean up orphaned request photo:', cleanupError, {
            storageKey: uploadedPhoto.storageKey,
          });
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
