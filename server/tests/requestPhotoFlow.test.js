import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import { createApp } from '../app.js';
import { CAMPUS_AREAS, BUILDINGS, CATEGORIES, PHOTO_MAX_SIZE_BYTES } from '../constants.js';
import { createRequestHandler } from '../controllers/requestController.js';
import { createProtectMiddleware } from '../middleware/authMiddleware.js';
import { uploadRequestPhotoMiddleware } from '../middleware/photoUploadMiddleware.js';
import { StorageError } from '../services/photoStorage.js';

const JPEG_SAMPLE = Buffer.concat([
  Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
  Buffer.from('valid-jpeg-bytes'),
]);

const PNG_SAMPLE = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from('valid-png-bytes'),
]);

const PDF_SAMPLE = Buffer.from('%PDF-1.7\nfake pdf content');
const GIF_SAMPLE = Buffer.from('GIF89afakegifcontent');

const VALID_AUTH_HEADER = { Authorization: 'Bearer valid-student-jwt' };

function createRequestForm({
  title = 'Maintenance issue report',
  description = 'Leaking pipe under washroom sink',
  category = CATEGORIES[0],
  campusArea = CAMPUS_AREAS[0],
  building = BUILDINGS[0],
  floor,
  room = '204',
  photo,
} = {}) {
  const form = new FormData();
  form.append('title', title);
  form.append('description', description);
  form.append('category', category);
  form.append('location[campusArea]', campusArea);
  form.append('location[building]', building);
  if (floor !== undefined) {
    form.append('location[floor]', floor);
  }
  if (room !== undefined) {
    form.append('location[room]', room);
  }
  if (photo) {
    form.append(
      'photo',
      new Blob([photo.bytes], { type: photo.mimeType }),
      photo.filename
    );
  }
  return form;
}

async function withTestServer(options, run) {
  let seq = 0;
  let docIndex = 0;
  const savedDocs = [];
  const uploadCalls = [];
  const deleteCalls = [];
  let counterCalls = 0;

  const protect = createProtectMiddleware({
    getSecret: () => 'offline-test-secret',
    verifyToken: (token) => {
      if (token !== 'valid-student-jwt') {
        throw new Error('invalid token');
      }
      return { id: 'user-student-1' };
    },
    findUserById: async (id) => ({
      _id: id,
      fullName: 'Abebe Bikila',
      email: 'abebe@aau.edu.et',
      role: 'student',
    }),
  });

  const storageService = {
    async uploadRequestPhoto(file, meta) {
      uploadCalls.push({
        originalname: file.originalname,
        mimetype: file.mimetype,
        size: file.size,
        requestId: meta?.requestId,
      });

      if (options?.onUpload) {
        return options.onUpload(file, meta);
      }

      const ext = file.detectedMimeType === 'image/png' ? '.png' : '.jpg';
      return {
        url: null,
        storageKey: `mock-key-${uploadCalls.length}${ext}`,
        mimeType: file.detectedMimeType,
        size: file.size,
        originalName: file.sanitizedOriginalName,
        uploadedAt: new Date('2026-12-29T07:00:00.000Z'),
      };
    },
    async deleteRequestPhoto(storageKey) {
      deleteCalls.push(storageKey);
      if (options?.onDelete) {
        return options.onDelete(storageKey);
      }
      return { deleted: true };
    },
  };

  const createRequest = createRequestHandler({
    generateDocId: () => {
      docIndex += 1;
      return `676f1a2b3c4d5e6f7a8b9c0${docIndex}`;
    },
    generateId: async () => {
      counterCalls += 1;
      seq += 1;
      return `REQ-2026-${String(seq).padStart(5, '0')}`;
    },
    uploadPhoto: storageService.uploadRequestPhoto,
    deletePhoto: storageService.deleteRequestPhoto,
    uploadTimeoutMs: options?.uploadTimeoutMs,
    MaintenanceRequestModel: {
      async create(payload) {
        if (options?.onCreate) {
          return options.onCreate(payload);
        }
        const doc = {
          _id: payload._id || `676f1a2b3c4d5e6f7a8b9d0${savedDocs.length + 1}`,
          ...payload,
          status: 'Submitted',
          createdAt: '2026-12-29T07:00:00.000Z',
          updatedAt: '2026-12-29T07:00:00.000Z',
        };
        savedDocs.push(doc);
        return doc;
      },
    },
  });

  const requestRouter = express.Router();
  requestRouter.post('/', protect, uploadRequestPhotoMiddleware, createRequest);

  const app = createApp({ requestRouter });
  const server = await new Promise((resolve) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    await run({ baseUrl, savedDocs, uploadCalls, deleteCalls, getCounterCalls: () => counterCalls });
  } finally {
    await new Promise((done) => server.close(done));
  }
}

test('Sprint 2 photo flow: creates a request without a photo (JSON and multipart regression check)', async () => {
  await withTestServer({}, async ({ baseUrl, savedDocs, uploadCalls, deleteCalls }) => {
    // JSON submission (Sprint 1 contract)
    const jsonRes = await fetch(`${baseUrl}/api/requests`, {
      method: 'POST',
      headers: {
        ...VALID_AUTH_HEADER,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: 'Broken desk chair',
        description: 'Broken desk chair in lecture room',
        category: CATEGORIES[2],
        location: { campusArea: CAMPUS_AREAS[0], building: BUILDINGS[1], room: '105' },
      }),
    });

    assert.equal(jsonRes.status, 201);
    const jsonBody = await jsonRes.json();
    assert.equal(jsonBody.success, true);
    assert.equal(jsonBody.request.requestId, 'REQ-2026-00001');
    assert.equal(jsonBody.request.status, 'Submitted');
    assert.equal(jsonBody.request.photo, null);
    assert.deepEqual(jsonBody.request.location, {
      campusArea: CAMPUS_AREAS[0],
      building: BUILDINGS[1],
      room: '105',
    });

    // Multipart submission without a photo file
    const multipartRes = await fetch(`${baseUrl}/api/requests`, {
      method: 'POST',
      headers: VALID_AUTH_HEADER,
      body: createRequestForm({ room: undefined }),
    });

    assert.equal(multipartRes.status, 201);
    const multipartBody = await multipartRes.json();
    assert.equal(multipartBody.success, true);
    assert.equal(multipartBody.request.requestId, 'REQ-2026-00002');
    assert.equal(multipartBody.request.photo, null);

    assert.equal(savedDocs.length, 2);
    assert.equal(uploadCalls.length, 0);
    assert.equal(deleteCalls.length, 0);
  });
});

test('Sprint 2 photo flow: creates requests with valid JPEG and valid PNG under 5 MB and returns photo metadata', async () => {
  await withTestServer({}, async ({ baseUrl, savedDocs, uploadCalls, deleteCalls }) => {
    // Valid JPEG
    const jpegRes = await fetch(`${baseUrl}/api/requests`, {
      method: 'POST',
      headers: VALID_AUTH_HEADER,
      body: createRequestForm({
        photo: { bytes: JPEG_SAMPLE, mimeType: 'image/jpeg', filename: 'pipe-leak.jpg' },
      }),
    });

    assert.equal(jpegRes.status, 201);
    const jpegBody = await jpegRes.json();
    assert.equal(jpegBody.success, true);
    assert.equal(jpegBody.request.requestId, 'REQ-2026-00001');
    assert.deepEqual(jpegBody.request.photo, {
      url: '/api/requests/676f1a2b3c4d5e6f7a8b9c01/photo',
      mimeType: 'image/jpeg',
      size: JPEG_SAMPLE.length,
      originalName: 'pipe-leak.jpg',
    });
    assert.equal('storageKey' in jpegBody.request.photo, false);

    // Valid PNG
    const pngRes = await fetch(`${baseUrl}/api/requests`, {
      method: 'POST',
      headers: VALID_AUTH_HEADER,
      body: createRequestForm({
        photo: { bytes: PNG_SAMPLE, mimeType: 'image/png', filename: 'broken-socket.png' },
      }),
    });

    assert.equal(pngRes.status, 201);
    const pngBody = await pngRes.json();
    assert.equal(pngBody.success, true);
    assert.equal(pngBody.request.requestId, 'REQ-2026-00002');
    assert.deepEqual(pngBody.request.photo, {
      url: '/api/requests/676f1a2b3c4d5e6f7a8b9c02/photo',
      mimeType: 'image/png',
      size: PNG_SAMPLE.length,
      originalName: 'broken-socket.png',
    });
    assert.equal('storageKey' in pngBody.request.photo, false);

    assert.equal(savedDocs.length, 2);
    assert.equal(savedDocs[0].photo.storageKey, 'mock-key-1.jpg');
    assert.equal(savedDocs[1].photo.storageKey, 'mock-key-2.png');
    assert.equal(uploadCalls.length, 2);
    assert.equal(deleteCalls.length, 0);
  });
});

test('Sprint 2 photo flow: rejects PDF, GIF, and spoofed .jpg files without saving or uploading', async () => {
  const invalidFiles = [
    { label: 'PDF', bytes: PDF_SAMPLE, mimeType: 'application/pdf', filename: 'report.pdf' },
    { label: 'GIF', bytes: GIF_SAMPLE, mimeType: 'image/gif', filename: 'anim.gif' },
    {
      label: 'spoofed .jpg with wrong magic bytes',
      bytes: Buffer.from('plain text disguised as jpeg'),
      mimeType: 'image/jpeg',
      filename: 'fake.jpg',
    },
  ];

  await withTestServer({}, async ({ baseUrl, savedDocs, uploadCalls, getCounterCalls }) => {
    for (const invalidFile of invalidFiles) {
      const res = await fetch(`${baseUrl}/api/requests`, {
        method: 'POST',
        headers: VALID_AUTH_HEADER,
        body: createRequestForm({ photo: invalidFile }),
      });

      assert.equal(res.status, 415, `${invalidFile.label} should return 415`);
      const body = await res.json();
      assert.equal(body.success, false);
      assert.equal(body.code, 'UNSUPPORTED_MEDIA_TYPE');
      assert.equal(body.errors.photo, 'Photo must be a JPEG or PNG image');
    }

    assert.equal(savedDocs.length, 0);
    assert.equal(uploadCalls.length, 0);
    assert.equal(getCounterCalls(), 0);
  });
});

test('Sprint 2 photo flow: rejects files larger than 5 MB with 413 without saving or uploading', async () => {
  const oversizedJpeg = Buffer.concat([
    Buffer.from([0xff, 0xd8, 0xff]),
    Buffer.alloc(PHOTO_MAX_SIZE_BYTES - 2),
  ]);
  assert.equal(oversizedJpeg.length, PHOTO_MAX_SIZE_BYTES + 1);

  await withTestServer({}, async ({ baseUrl, savedDocs, uploadCalls, getCounterCalls }) => {
    const res = await fetch(`${baseUrl}/api/requests`, {
      method: 'POST',
      headers: VALID_AUTH_HEADER,
      body: createRequestForm({
        photo: { bytes: oversizedJpeg, mimeType: 'image/jpeg', filename: 'oversized.jpg' },
      }),
    });

    assert.equal(res.status, 413);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.equal(body.code, 'FILE_TOO_LARGE');
    assert.equal(body.errors.photo, 'Photo must be 5 MB or smaller');
    assert.equal(savedDocs.length, 0);
    assert.equal(uploadCalls.length, 0);
    assert.equal(getCounterCalls(), 0);
  });
});

test('Sprint 2 photo flow: aborts request creation and returns 502/503 when storage upload fails', async () => {
  // Storage backend error -> 502 PHOTO_STORAGE_ERROR
  await withTestServer(
    {
      onUpload: async () => {
        throw new StorageError({
          statusCode: 502,
          code: 'PHOTO_STORAGE_ERROR',
          message:
            'Could not store the photo right now. Your request was not saved. Please try again.',
        });
      },
    },
    async ({ baseUrl, savedDocs, uploadCalls, deleteCalls, getCounterCalls }) => {
      const res = await fetch(`${baseUrl}/api/requests`, {
        method: 'POST',
        headers: VALID_AUTH_HEADER,
        body: createRequestForm({
          photo: { bytes: JPEG_SAMPLE, mimeType: 'image/jpeg', filename: 'leak.jpg' },
        }),
      });

      assert.equal(res.status, 502);
      const body = await res.json();
      assert.equal(body.success, false);
      assert.equal(body.code, 'PHOTO_STORAGE_ERROR');
      assert.ok(body.message.includes('not saved'));
      assert.equal('stack' in body, false);
      assert.equal(uploadCalls.length, 1);
      assert.equal(savedDocs.length, 0);
      assert.equal(deleteCalls.length, 0);
      assert.equal(getCounterCalls(), 0);
    }
  );

  // Storage unavailable/timeout -> 503 SERVICE_UNAVAILABLE
  await withTestServer(
    {
      onUpload: async () => {
        const timeoutErr = new Error('Storage request timed out');
        timeoutErr.code = 'ETIMEDOUT';
        throw timeoutErr;
      },
    },
    async ({ baseUrl, savedDocs, uploadCalls, getCounterCalls }) => {
      const res = await fetch(`${baseUrl}/api/requests`, {
        method: 'POST',
        headers: VALID_AUTH_HEADER,
        body: createRequestForm({
          photo: { bytes: PNG_SAMPLE, mimeType: 'image/png', filename: 'leak.png' },
        }),
      });

      assert.equal(res.status, 503);
      const body = await res.json();
      assert.equal(body.success, false);
      assert.equal(body.code, 'SERVICE_UNAVAILABLE');
      assert.equal('stack' in body, false);
      assert.equal(uploadCalls.length, 1);
      assert.equal(savedDocs.length, 0);
      assert.equal(getCounterCalls(), 0);
    }
  );
});

test('Sprint 2 photo flow: calls deleteRequestPhoto to clean up orphan when MongoDB save fails after upload', async () => {
  await withTestServer(
    {
      onCreate: async () => {
        throw new Error('Simulated MongoDB write failure');
      },
    },
    async ({ baseUrl, savedDocs, uploadCalls, deleteCalls }) => {
      const res = await fetch(`${baseUrl}/api/requests`, {
        method: 'POST',
        headers: VALID_AUTH_HEADER,
        body: createRequestForm({
          photo: { bytes: JPEG_SAMPLE, mimeType: 'image/jpeg', filename: 'orphan.jpg' },
        }),
      });

      assert.equal(res.status, 500);
      const body = await res.json();
      assert.deepEqual(body, {
        success: false,
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Internal server error',
      });
      assert.equal(uploadCalls.length, 1);
      assert.deepEqual(deleteCalls, ['mock-key-1.jpg']);
      assert.equal(savedDocs.length, 0);
    }
  );
});
