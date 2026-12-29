import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ALLOWED_PHOTO_MIME_TYPES,
  PHOTO_MAX_SIZE_BYTES,
} from '../constants.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_ROOT = path.resolve(__dirname, '..');

const STORAGE_UNAVAILABLE_CODES = new Set([
  'ENOSPC',
  'ENOENT',
  'EACCES',
  'EPERM',
  'EROFS',
  'ETIMEDOUT',
  'EAGAIN',
  'ENFILE',
  'EMFILE',
]);

const EXTENSION_BY_MIME_TYPE = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
};

export class StorageError extends Error {
  constructor({
    statusCode = 502,
    code = 'PHOTO_STORAGE_ERROR',
    message = 'Could not store the photo right now. Your request was not saved. Please try again.',
    cause,
  } = {}) {
    super(message, cause ? { cause } : undefined);
    this.name = 'StorageError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function resolveUploadDir(configuredDir = process.env.UPLOAD_DIR) {
  const trimmed = typeof configuredDir === 'string' ? configuredDir.trim() : '';
  if (!trimmed) {
    return path.join(SERVER_ROOT, 'uploads', 'requests');
  }

  return path.isAbsolute(trimmed)
    ? path.resolve(trimmed)
    : path.resolve(SERVER_ROOT, trimmed);
}

function sanitizeDisplayFilename(name, fallbackExt) {
  const raw = typeof name === 'string' ? name : '';
  const withoutPaths = path.basename(raw.replace(/\\/g, '/'));
  // Strip null bytes and ASCII control characters before trimming.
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

function mapStorageFsError(error, action = 'store') {
  if (error instanceof StorageError) {
    return error;
  }

  if (STORAGE_UNAVAILABLE_CODES.has(error?.code)) {
    return new StorageError({
      statusCode: 503,
      code: 'SERVICE_UNAVAILABLE',
      message:
        action === 'delete'
          ? 'Photo storage is temporarily unavailable. Please try again later.'
          : 'Photo storage is temporarily unavailable. Your request was not saved. Please try again.',
      cause: error,
    });
  }

  return new StorageError({
    statusCode: 502,
    code: 'PHOTO_STORAGE_ERROR',
    message:
      action === 'delete'
        ? 'Could not delete the photo right now. Please try again.'
        : 'Could not store the photo right now. Your request was not saved. Please try again.',
    cause: error,
  });
}

function assertValidStorageKey(storageKey) {
  if (typeof storageKey !== 'string') {
    throw new StorageError({
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Invalid photo storage key',
    });
  }

  const trimmed = storageKey.trim();
  if (
    !trimmed ||
    trimmed === '.' ||
    trimmed === '..' ||
    trimmed.includes('\0') ||
    trimmed.includes('/') ||
    trimmed.includes('\\') ||
    trimmed.includes('..') ||
    path.basename(trimmed) !== trimmed
  ) {
    throw new StorageError({
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Invalid photo storage key',
    });
  }

  return trimmed;
}

function resolveContainedPath(baseDir, storageKey) {
  const safeKey = assertValidStorageKey(storageKey);
  const resolvedBase = path.resolve(baseDir);
  const targetPath = path.resolve(resolvedBase, safeKey);

  if (!targetPath.startsWith(`${resolvedBase}${path.sep}`)) {
    throw new StorageError({
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Invalid photo storage key',
    });
  }

  return targetPath;
}

/**
 * Private local-disk storage adapter (default for SRS NFR-11.2 and NFR-12.9).
 * Files are written outside any public static mount so NFR-12.4 access control
 * is enforced via GET /api/requests/:id/photo.
 */
export function createLocalPhotoStorage({
  uploadDir,
  getUploadDir = () => uploadDir ?? resolveUploadDir(),
  fsImpl = fs,
  generateId = () => crypto.randomUUID(),
} = {}) {
  async function uploadRequestPhoto(file, { requestId } = {}) {
    if (!file || !Buffer.isBuffer(file.buffer)) {
      throw new StorageError({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        message: 'A valid photo file buffer is required',
      });
    }

    if (file.buffer.length === 0) {
      throw new StorageError({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        message: 'Photo file cannot be empty',
      });
    }

    if (file.buffer.length > PHOTO_MAX_SIZE_BYTES) {
      throw new StorageError({
        statusCode: 413,
        code: 'FILE_TOO_LARGE',
        message: 'Photo must be 5 MB or smaller',
      });
    }

    const mimeType = file.detectedMimeType ?? file.mimetype;
    if (!ALLOWED_PHOTO_MIME_TYPES.includes(mimeType)) {
      throw new StorageError({
        statusCode: 415,
        code: 'UNSUPPORTED_MEDIA_TYPE',
        message: 'Photo must be a JPEG or PNG image',
      });
    }

    const extension = EXTENSION_BY_MIME_TYPE[mimeType];
    const storageKey = `${generateId()}${extension}`;
    const targetDir = getUploadDir();
    const targetPath = resolveContainedPath(targetDir, storageKey);
    const originalName = sanitizeDisplayFilename(
      file.sanitizedOriginalName ?? file.originalname,
      extension
    );

    try {
      await fsImpl.mkdir(targetDir, { recursive: true });
      await fsImpl.writeFile(targetPath, file.buffer, { flag: 'wx' });
    } catch (error) {
      throw mapStorageFsError(error, 'store');
    }

    const url = requestId ? `/api/requests/${requestId}/photo` : null;

    return {
      url,
      storageKey,
      mimeType,
      size: file.buffer.length,
      originalName,
      uploadedAt: new Date(),
    };
  }

  async function deleteRequestPhoto(storageKey) {
    if (!storageKey) {
      return { deleted: false };
    }

    const targetDir = getUploadDir();
    const targetPath = resolveContainedPath(targetDir, storageKey);

    try {
      await fsImpl.unlink(targetPath);
      return { deleted: true };
    } catch (error) {
      if (error?.code === 'ENOENT') {
        return { deleted: false };
      }

      throw mapStorageFsError(error, 'delete');
    }
  }

  return { uploadRequestPhoto, deleteRequestPhoto };
}

/**
 * Creates a swappable storage service selected by PHOTO_STORAGE_PROVIDER.
 * Pass custom `adapters` (e.g. `{ s3: s3Adapter }`) to plug in remote object storage
 * without changing callers.
 */
export function createPhotoStorageService({
  provider,
  getProvider = () => (provider ?? process.env.PHOTO_STORAGE_PROVIDER ?? 'local').trim().toLowerCase(),
  adapters = {},
} = {}) {
  const registeredAdapters = {
    local: createLocalPhotoStorage(),
    ...adapters,
  };

  function getActiveAdapter() {
    const activeProvider = getProvider() || 'local';
    const adapter = registeredAdapters[activeProvider];

    if (!adapter) {
      throw new StorageError({
        statusCode: 503,
        code: 'SERVICE_UNAVAILABLE',
        message: 'Photo storage is temporarily unavailable. Your request was not saved. Please try again.',
      });
    }

    return adapter;
  }

  return {
    async uploadRequestPhoto(file, options) {
      return getActiveAdapter().uploadRequestPhoto(file, options);
    },
    async deleteRequestPhoto(storageKey) {
      return getActiveAdapter().deleteRequestPhoto(storageKey);
    },
  };
}

const defaultPhotoStorage = createPhotoStorageService();

export const { uploadRequestPhoto, deleteRequestPhoto } = defaultPhotoStorage;
