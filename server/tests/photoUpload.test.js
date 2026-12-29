import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import express from 'express';
import {
  ALLOWED_PHOTO_EXTENSIONS,
  ALLOWED_PHOTO_MIME_TYPES,
  PHOTO_FIELD_NAME,
  PHOTO_MAX_SIZE_BYTES,
} from '../constants.js';
import {
  createPhotoUploadMiddleware,
  detectImageMimeType,
  sanitizeOriginalName,
} from '../middleware/photoUploadMiddleware.js';
import {
  StorageError,
  createLocalPhotoStorage,
  createPhotoStorageService,
} from '../services/photoStorage.js';

const JPEG_BUFFER = Buffer.concat([
  Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
  Buffer.from('fake-jpeg-body'),
]);

const PNG_BUFFER = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from('fake-png-body'),
]);

async function startTestServer(app) {
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        baseUrl: `http://127.0.0.1:${port}`,
        close: () => new Promise((done) => server.close(done)),
      });
    });
  });
}

function buildTestApp() {
  const app = express();
  app.use(express.json());
  app.post('/upload', createPhotoUploadMiddleware(), (req, res) => {
    res.status(200).json({
      success: true,
      hasFile: Boolean(req.file),
      file: req.file
        ? {
            originalname: req.file.originalname,
            mimetype: req.file.mimetype,
            detectedMimeType: req.file.detectedMimeType,
            size: req.file.size,
          }
        : null,
      body: req.body,
    });
  });
  return app;
}

// --- constants & helpers ---

test('upload constants match Sprint 2 contract', () => {
  assert.equal(PHOTO_FIELD_NAME, 'photo');
  assert.equal(PHOTO_MAX_SIZE_BYTES, 5 * 1024 * 1024);
  assert.deepEqual(ALLOWED_PHOTO_MIME_TYPES, ['image/jpeg', 'image/png']);
  assert.deepEqual(ALLOWED_PHOTO_EXTENSIONS, ['.jpg', '.jpeg', '.png']);
});

test('detectImageMimeType validates JPEG and PNG magic bytes', () => {
  assert.equal(detectImageMimeType(JPEG_BUFFER), 'image/jpeg');
  assert.equal(detectImageMimeType(PNG_BUFFER), 'image/png');
  assert.equal(detectImageMimeType(Buffer.from('<svg></svg>')), null);
  assert.equal(detectImageMimeType(Buffer.from([0x89, 0x50, 0x4e, 0x47])), null);
  assert.equal(detectImageMimeType(Buffer.alloc(0)), null);
});

test('sanitizeOriginalName strips directories and control characters', () => {
  assert.equal(sanitizeOriginalName('..\\..\\etc\\passwd.jpg', '.jpg'), 'passwd.jpg');
  assert.equal(sanitizeOriginalName('/tmp/dir/leak\0photo.png', '.png'), 'leakphoto.png');
  assert.equal(sanitizeOriginalName('   ', '.jpg'), 'photo.jpg');
});

// --- upload middleware HTTP tests ---

test('photo upload middleware accepts valid JPEG, PNG, omitted photo, and JSON requests', async () => {
  const srv = await startTestServer(buildTestApp());

  try {
    // Valid JPEG
    const jpegForm = new FormData();
    jpegForm.append('title', 'Leaking sink');
    jpegForm.append('location[building]', 'New Building (Graduate & CS)');
    jpegForm.append(
      'photo',
      new Blob([JPEG_BUFFER], { type: 'image/jpeg' }),
      'sink-leak.jpg'
    );
    const jpegRes = await fetch(`${srv.baseUrl}/upload`, { method: 'POST', body: jpegForm });
    assert.equal(jpegRes.status, 200);
    const jpegBody = await jpegRes.json();
    assert.equal(jpegBody.hasFile, true);
    assert.equal(jpegBody.file.mimetype, 'image/jpeg');
    assert.equal(jpegBody.file.originalname, 'sink-leak.jpg');
    assert.equal(jpegBody.body.location.building, 'New Building (Graduate & CS)');

    // Valid PNG
    const pngForm = new FormData();
    pngForm.append('photo', new Blob([PNG_BUFFER], { type: 'image/png' }), 'broken.PNG');
    const pngRes = await fetch(`${srv.baseUrl}/upload`, { method: 'POST', body: pngForm });
    assert.equal(pngRes.status, 200);
    const pngBody = await pngRes.json();
    assert.equal(pngBody.file.mimetype, 'image/png');
    assert.equal(pngBody.file.size, PNG_BUFFER.length);

    // Multipart without photo
    const noPhotoForm = new FormData();
    noPhotoForm.append('title', 'No photo attached');
    const noPhotoRes = await fetch(`${srv.baseUrl}/upload`, { method: 'POST', body: noPhotoForm });
    assert.equal(noPhotoRes.status, 200);
    assert.equal((await noPhotoRes.json()).hasFile, false);

    // Plain JSON request passes through untouched
    const jsonRes = await fetch(`${srv.baseUrl}/upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'JSON only' }),
    });
    assert.equal(jsonRes.status, 200);
    const jsonBody = await jsonRes.json();
    assert.equal(jsonBody.hasFile, false);
    assert.equal(jsonBody.body.title, 'JSON only');
  } finally {
    await srv.close();
  }
});

test('photo upload middleware rejects oversized file with 413 FILE_TOO_LARGE', async () => {
  const srv = await startTestServer(buildTestApp());

  try {
    const oversized = Buffer.concat([
      Buffer.from([0xff, 0xd8, 0xff]),
      Buffer.alloc(PHOTO_MAX_SIZE_BYTES - 2),
    ]);
    assert.equal(oversized.length, PHOTO_MAX_SIZE_BYTES + 1);

    const form = new FormData();
    form.append('photo', new Blob([oversized], { type: 'image/jpeg' }), 'too-big.jpg');

    const res = await fetch(`${srv.baseUrl}/upload`, { method: 'POST', body: form });
    assert.equal(res.status, 413);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.equal(body.code, 'FILE_TOO_LARGE');
    assert.equal(body.errors.photo, 'Photo must be 5 MB or smaller');
  } finally {
    await srv.close();
  }
});

test('photo upload middleware rejects invalid MIME types and spoofed magic bytes with 415', async () => {
  const srv = await startTestServer(buildTestApp());

  try {
    // Disallowed MIME type (SVG)
    const svgForm = new FormData();
    svgForm.append('photo', new Blob([Buffer.from('<svg></svg>')], { type: 'image/svg+xml' }), 'x.svg');
    const svgRes = await fetch(`${srv.baseUrl}/upload`, { method: 'POST', body: svgForm });
    assert.equal(svgRes.status, 415);
    const svgBody = await svgRes.json();
    assert.equal(svgBody.success, false);
    assert.equal(svgBody.code, 'UNSUPPORTED_MEDIA_TYPE');
    assert.ok(svgBody.errors.photo);

    // Renamed plain text masquerading as JPEG
    const spoofForm = new FormData();
    spoofForm.append(
      'photo',
      new Blob([Buffer.from('not really a jpeg file')], { type: 'image/jpeg' }),
      'fake.jpg'
    );
    const spoofRes = await fetch(`${srv.baseUrl}/upload`, { method: 'POST', body: spoofForm });
    assert.equal(spoofRes.status, 415);
    const spoofBody = await spoofRes.json();
    assert.equal(spoofBody.code, 'UNSUPPORTED_MEDIA_TYPE');

    // Real PNG bytes renamed to .jpg with image/jpeg header
    const mismatchForm = new FormData();
    mismatchForm.append(
      'photo',
      new Blob([PNG_BUFFER], { type: 'image/jpeg' }),
      'actually-png.jpg'
    );
    const mismatchRes = await fetch(`${srv.baseUrl}/upload`, { method: 'POST', body: mismatchForm });
    assert.equal(mismatchRes.status, 415);
  } finally {
    await srv.close();
  }
});

test('photo upload middleware rejects empty files, multiple files, and wrong field names with 400', async () => {
  const srv = await startTestServer(buildTestApp());

  try {
    // Empty (0-byte) file
    const emptyForm = new FormData();
    emptyForm.append('photo', new Blob([], { type: 'image/jpeg' }), 'empty.jpg');
    const emptyRes = await fetch(`${srv.baseUrl}/upload`, { method: 'POST', body: emptyForm });
    assert.equal(emptyRes.status, 400);
    const emptyBody = await emptyRes.json();
    assert.equal(emptyBody.code, 'VALIDATION_ERROR');
    assert.equal(emptyBody.errors.photo, 'Photo file cannot be empty');

    // Two files under 'photo'
    const multiForm = new FormData();
    multiForm.append('photo', new Blob([JPEG_BUFFER], { type: 'image/jpeg' }), 'one.jpg');
    multiForm.append('photo', new Blob([JPEG_BUFFER], { type: 'image/jpeg' }), 'two.jpg');
    const multiRes = await fetch(`${srv.baseUrl}/upload`, { method: 'POST', body: multiForm });
    assert.equal(multiRes.status, 400);
    const multiBody = await multiRes.json();
    assert.equal(multiBody.code, 'VALIDATION_ERROR');
    assert.ok(multiBody.errors.photo.includes('Only one photo'));

    // Unexpected field name
    const wrongFieldForm = new FormData();
    wrongFieldForm.append('image', new Blob([JPEG_BUFFER], { type: 'image/jpeg' }), 'one.jpg');
    const wrongFieldRes = await fetch(`${srv.baseUrl}/upload`, { method: 'POST', body: wrongFieldForm });
    assert.equal(wrongFieldRes.status, 400);
    const wrongFieldBody = await wrongFieldRes.json();
    assert.equal(wrongFieldBody.code, 'VALIDATION_ERROR');
    assert.ok(wrongFieldBody.errors.photo);
  } finally {
    await srv.close();
  }
});

// --- storage service tests ---

test('local photo storage uploads and deletes files using opaque server-generated keys', async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cms-photo-test-'));

  try {
    const storage = createLocalPhotoStorage({
      uploadDir: tempDir,
      generateId: () => 'fixed-uuid-1',
    });

    const metadata = await storage.uploadRequestPhoto(
      {
        buffer: JPEG_BUFFER,
        mimetype: 'image/jpeg',
        originalname: '../dir/sink.jpg',
      },
      { requestId: '676f1a2b3c4d5e6f7a8b9c0d' }
    );

    assert.equal(metadata.storageKey, 'fixed-uuid-1.jpg');
    assert.equal(metadata.url, '/api/requests/676f1a2b3c4d5e6f7a8b9c0d/photo');
    assert.equal(metadata.mimeType, 'image/jpeg');
    assert.equal(metadata.size, JPEG_BUFFER.length);
    assert.equal(metadata.originalName, 'sink.jpg');
    assert.ok(metadata.uploadedAt instanceof Date);

    const savedBytes = await fs.readFile(path.join(tempDir, 'fixed-uuid-1.jpg'));
    assert.deepEqual(savedBytes, JPEG_BUFFER);

    const deleted = await storage.deleteRequestPhoto('fixed-uuid-1.jpg');
    assert.deepEqual(deleted, { deleted: true });

    const deletedAgain = await storage.deleteRequestPhoto('fixed-uuid-1.jpg');
    assert.deepEqual(deletedAgain, { deleted: false });
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});

test('local photo storage rejects path traversal keys and maps FS errors to 502/503', async () => {
  const storage = createLocalPhotoStorage({
    uploadDir: path.join(os.tmpdir(), 'cms-photo-unused'),
    fsImpl: {
      async mkdir() {},
      async writeFile() {
        const err = new Error('Disk full');
        err.code = 'ENOSPC';
        throw err;
      },
      async unlink() {
        const err = new Error('Unexpected I/O');
        err.code = 'EIO';
        throw err;
      },
    },
  });

  await assert.rejects(
    storage.deleteRequestPhoto('../secret.txt'),
    (err) => err instanceof StorageError && err.statusCode === 400
  );

  await assert.rejects(
    storage.uploadRequestPhoto({
      buffer: PNG_BUFFER,
      mimetype: 'image/png',
      originalname: 'pipe.png',
    }),
    (err) =>
      err instanceof StorageError &&
      err.statusCode === 503 &&
      err.code === 'SERVICE_UNAVAILABLE'
  );

  await assert.rejects(
    storage.deleteRequestPhoto('abc.png'),
    (err) =>
      err instanceof StorageError &&
      err.statusCode === 502 &&
      err.code === 'PHOTO_STORAGE_ERROR'
  );
});

test('createPhotoStorageService supports swapping adapters and rejects unknown provider with 503', async () => {
  const calls = [];
  const customAdapter = {
    async uploadRequestPhoto(file) {
      calls.push(file.originalname);
      return { storageKey: 'remote-1', url: 'https://storage.example/remote-1' };
    },
    async deleteRequestPhoto(key) {
      calls.push(`delete:${key}`);
      return { deleted: true };
    },
  };

  const service = createPhotoStorageService({
    provider: 'custom',
    adapters: { custom: customAdapter },
  });

  const uploaded = await service.uploadRequestPhoto({ originalname: 'ok.jpg' });
  assert.equal(uploaded.storageKey, 'remote-1');
  await service.deleteRequestPhoto('remote-1');
  assert.deepEqual(calls, ['ok.jpg', 'delete:remote-1']);

  const unknownService = createPhotoStorageService({ provider: 's3' });
  await assert.rejects(
    unknownService.uploadRequestPhoto({ buffer: JPEG_BUFFER, mimetype: 'image/jpeg' }),
    (err) => err instanceof StorageError && err.statusCode === 503
  );
});
