import path from 'node:path';
import multer from 'multer';
import {
  ALLOWED_PHOTO_EXTENSIONS,
  ALLOWED_PHOTO_MIME_TYPES,
  PHOTO_FIELD_NAME,
  PHOTO_MAX_SIZE_BYTES,
} from '../constants.js';

const JPEG_MAGIC = [0xff, 0xd8, 0xff];
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const MIME_BY_EXTENSION = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
};

const BUSBOY_PARSE_ERROR_PATTERNS = [
  'boundary not found',
  'malformed part header',
  'unexpected end of form',
  'missing content-type',
  'invalid boundary',
];

export class PhotoUploadError extends Error {
  constructor({ statusCode, code, message, errors }) {
    super(message);
    this.name = 'PhotoUploadError';
    this.statusCode = statusCode;
    this.code = code;
    this.errors = errors;
  }
}

export function detectImageMimeType(buffer) {
  if (!Buffer.isBuffer(buffer)) {
    return null;
  }

  if (
    buffer.length >= JPEG_MAGIC.length &&
    JPEG_MAGIC.every((byte, idx) => buffer[idx] === byte)
  ) {
    return 'image/jpeg';
  }

  if (
    buffer.length >= PNG_MAGIC.length &&
    PNG_MAGIC.every((byte, idx) => buffer[idx] === byte)
  ) {
    return 'image/png';
  }

  return null;
}

export function sanitizeOriginalName(name, fallbackExt = '.jpg') {
  const raw = typeof name === 'string' ? name : '';
  const withoutPaths = path.basename(raw.replace(/\\/g, '/'));
  // Remove null bytes and ASCII control characters before trimming.
  const cleaned = withoutPaths
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim();

  if (!cleaned || cleaned === '.' || cleaned === '..') {
    return `photo${fallbackExt}`;
  }

  if (cleaned.length <= 255) {
    return cleaned;
  }

  const ext = path.extname(cleaned);
  const safeExt = ext.length <= 10 ? ext : fallbackExt;
  return `${cleaned.slice(0, 255 - safeExt.length)}${safeExt}`;
}

function createUnsupportedTypeError(fieldName) {
  const message = 'Photo must be a JPEG or PNG image';
  return new PhotoUploadError({
    statusCode: 415,
    code: 'UNSUPPORTED_MEDIA_TYPE',
    message,
    errors: { [fieldName]: message },
  });
}

function hasAllowedDeclaredTypeAndExtension(file) {
  const declaredMime = String(file?.mimetype ?? '').trim().toLowerCase();
  const ext = path.extname(String(file?.originalname ?? '').trim()).toLowerCase();

  if (!ALLOWED_PHOTO_MIME_TYPES.includes(declaredMime)) {
    return { valid: false, declaredMime, ext };
  }

  if (!ALLOWED_PHOTO_EXTENSIONS.includes(ext)) {
    return { valid: false, declaredMime, ext };
  }

  if (MIME_BY_EXTENSION[ext] !== declaredMime) {
    return { valid: false, declaredMime, ext };
  }

  return { valid: true, declaredMime, ext };
}

export function validateUploadedPhoto(
  file,
  { fieldName = PHOTO_FIELD_NAME, maxFileSizeBytes = PHOTO_MAX_SIZE_BYTES } = {}
) {
  if (!file) {
    return null;
  }

  const size = Buffer.isBuffer(file.buffer) ? file.buffer.length : Number(file.size ?? 0);
  if (size === 0 || !Buffer.isBuffer(file.buffer)) {
    const message = 'Photo file cannot be empty';
    throw new PhotoUploadError({
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Validation failed',
      errors: { [fieldName]: message },
    });
  }

  if (size > maxFileSizeBytes || Number(file.size ?? 0) > maxFileSizeBytes) {
    const message = 'Photo must be 5 MB or smaller';
    throw new PhotoUploadError({
      statusCode: 413,
      code: 'FILE_TOO_LARGE',
      message,
      errors: { [fieldName]: message },
    });
  }

  const { valid, declaredMime, ext } = hasAllowedDeclaredTypeAndExtension(file);
  if (!valid) {
    throw createUnsupportedTypeError(fieldName);
  }

  const detectedMime = detectImageMimeType(file.buffer);
  if (!detectedMime || detectedMime !== declaredMime) {
    throw createUnsupportedTypeError(fieldName);
  }

  const sanitizedName = sanitizeOriginalName(file.originalname, ext);

  return {
    ...file,
    originalname: sanitizedName,
    sanitizedOriginalName: sanitizedName,
    mimetype: detectedMime,
    detectedMimeType: detectedMime,
    size: file.buffer.length,
  };
}

export function mapUploadError(error, fieldName = PHOTO_FIELD_NAME) {
  if (!error) {
    return null;
  }

  if (error instanceof PhotoUploadError) {
    return {
      statusCode: error.statusCode,
      body: {
        success: false,
        code: error.code,
        message: error.message,
        errors: error.errors,
      },
    };
  }

  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      const message = 'Photo must be 5 MB or smaller';
      return {
        statusCode: 413,
        body: {
          success: false,
          code: 'FILE_TOO_LARGE',
          message,
          errors: { [fieldName]: message },
        },
      };
    }

    if (error.code === 'LIMIT_FILE_COUNT' || error.code === 'LIMIT_UNEXPECTED_FILE') {
      return {
        statusCode: 400,
        body: {
          success: false,
          code: 'VALIDATION_ERROR',
          message: 'Validation failed',
          errors: {
            [fieldName]: `Only one photo may be attached using the '${fieldName}' field`,
          },
        },
      };
    }

    return {
      statusCode: 400,
      body: {
        success: false,
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        errors: {
          [fieldName]: 'Invalid file upload payload',
        },
      },
    };
  }

  const message = String(error?.message ?? '').toLowerCase();
  if (BUSBOY_PARSE_ERROR_PATTERNS.some((pattern) => message.includes(pattern))) {
    return {
      statusCode: 400,
      body: {
        success: false,
        code: 'VALIDATION_ERROR',
        message: 'Invalid multipart/form-data request',
        errors: {
          [fieldName]: 'Could not parse uploaded file',
        },
      },
    };
  }

  return null;
}

export function createPhotoUploadMiddleware({
  fieldName = PHOTO_FIELD_NAME,
  maxFileSizeBytes = PHOTO_MAX_SIZE_BYTES,
  multerImpl = multer,
} = {}) {
  const uploader = multerImpl({
    storage: multerImpl.memoryStorage(),
    limits: {
      fileSize: maxFileSizeBytes,
      files: 1,
    },
    fileFilter(_req, file, cb) {
      const { valid } = hasAllowedDeclaredTypeAndExtension(file);
      if (!valid) {
        return cb(createUnsupportedTypeError(fieldName), false);
      }

      return cb(null, true);
    },
  }).single(fieldName);

  return function uploadPhotoMiddleware(req, res, next) {
    uploader(req, res, (err) => {
      if (err) {
        const mapped = mapUploadError(err, fieldName);
        if (mapped) {
          return res.status(mapped.statusCode).json(mapped.body);
        }

        return next(err);
      }

      if (!req.file) {
        return next();
      }

      try {
        req.file = validateUploadedPhoto(req.file, { fieldName, maxFileSizeBytes });
        return next();
      } catch (validationError) {
        const mapped = mapUploadError(validationError, fieldName);
        if (mapped) {
          return res.status(mapped.statusCode).json(mapped.body);
        }

        return next(validationError);
      }
    });
  };
}

export const uploadRequestPhotoMiddleware = createPhotoUploadMiddleware();
