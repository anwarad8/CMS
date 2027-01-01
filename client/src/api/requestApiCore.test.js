import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCreateRequestFormData,
  buildCreateRequestPayload,
  buildEditRequestPayload,
  buildEditRequestFormData,
  createRequestApi,
} from './requestApiCore.js';

const formValues = {
  title: 'Broken light',
  description: 'The light in the hallway is not working.',
  category: 'Electrical & Lighting',
  campusArea: '4 Kilo (CNCS)',
  building: 'New Building (Graduate & CS)',
  floor: '2',
  room: '204',
  photo: [],
};

test('builds the API payload without UI-only fields or the deferred photo', () => {
  assert.deepEqual(buildCreateRequestPayload(formValues), {
    title: 'Broken light',
    description: 'The light in the hallway is not working.',
    category: 'Electrical & Lighting',
    location: {
      campusArea: '4 Kilo (CNCS)',
      building: 'New Building (Graduate & CS)',
      floor: '2',
      room: '204',
    },
  });
});

test('omits empty optional location fields', () => {
  assert.deepEqual(
    buildCreateRequestPayload({ ...formValues, floor: '', room: '' }).location,
    {
      campusArea: '4 Kilo (CNCS)',
      building: 'New Building (Graduate & CS)',
    }
  );
});

test('posts the payload and returns the server-created request', async () => {
  const expectedRequest = { requestId: 'REQ-2026-00001' };
  const calls = [];
  const api = createRequestApi({
    async post(path, payload) {
      calls.push({ path, payload });
      return { data: { success: true, request: expectedRequest } };
    },
  });

  const request = await api.createRequest(formValues);

  assert.equal(request, expectedRequest);
  assert.deepEqual(calls, [
    { path: '/requests', payload: buildCreateRequestPayload(formValues) },
  ]);
});

test('rejects a success response without a request ID', async () => {
  const api = createRequestApi({
    async post() {
      return { data: { success: true, request: {} } };
    },
  });

  await assert.rejects(api.createRequest(formValues), /did not return a request ID/);
});

test('builds the JSON payload for editing a request', () => {
  assert.deepEqual(buildEditRequestPayload(formValues), {
    title: 'Broken light',
    description: 'The light in the hallway is not working.',
    category: 'Electrical & Lighting',
    location: {
      campusArea: '4 Kilo (CNCS)',
      building: 'New Building (Graduate & CS)',
      floor: '2',
      room: '204',
    },
  });
});

test('builds bracket-notation multipart data for photo edits', () => {
  const file = new Blob(['photo'], { type: 'image/png' });
  const values = { ...formValues, photo: [file] };
  const formData = buildEditRequestFormData(values, { removePhoto: false });

  assert.equal(formData.get('title'), 'Broken light');
  assert.equal(formData.get('location[campusArea]'), '4 Kilo (CNCS)');
  assert.equal(formData.get('location[building]'), 'New Building (Graduate & CS)');
  assert.equal(formData.get('photo').type, 'image/png');
  assert.equal(formData.get('removePhoto'), null);
});

test('supports removing an existing photo while editing text fields', () => {
  const formData = buildEditRequestFormData(formValues, { removePhoto: true });
  assert.equal(formData.get('removePhoto'), 'true');
  assert.equal(formData.get('photo'), null);
});

test('lists, reads, edits, and cancels own requests through the contract routes', async () => {
  const calls = [];
  const api = createRequestApi({
    async get(path, options) {
      calls.push({ method: 'get', path, options });
      if (
        path === '/requests/mine' ||
        path === '/requests' ||
        path === '/requests/assigned'
      ) {
        return {
          data: {
            success: true,
            requests: [],
            pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
          },
        };
      }
      return { data: { success: true, request: { id: 'request-1', status: 'Submitted' } } };
    },
    async patch(path, payload) {
      calls.push({ method: 'patch', path, payload });
      return { data: { success: true, request: { id: 'request-1', status: 'Submitted' } } };
    },
    async post(path, payload) {
      calls.push({ method: 'post', path, payload });
      return { data: { success: true, request: { id: 'request-1', status: 'Cancelled' } } };
    },
  });

  await api.listMyRequests();
  await api.listAdminRequests();
  await api.listWorkerAssignedRequests();
  await api.getMyRequest('request-1');
  await api.editMyRequest('request-1', formValues);
  await api.cancelMyRequest('request-1');

  assert.deepEqual(calls.map(({ method, path }) => ({ method, path })), [
    { method: 'get', path: '/requests/mine' },
    { method: 'get', path: '/requests' },
    { method: 'get', path: '/requests/assigned' },
    { method: 'get', path: '/requests/request-1' },
    { method: 'patch', path: '/requests/request-1' },
    { method: 'post', path: '/requests/request-1/cancel' },
  ]);
});

test('builds FormData with bracket-notation location keys and photo on create', async () => {
  const file = new Blob(['jpeg-bytes'], { type: 'image/jpeg' });
  const values = { ...formValues, photo: [file] };
  const formData = buildCreateRequestFormData(values);

  assert.equal(formData.get('title'), 'Broken light');
  assert.equal(formData.get('location[campusArea]'), '4 Kilo (CNCS)');
  assert.equal(formData.get('location[building]'), 'New Building (Graduate & CS)');
  assert.equal(formData.get('photo').type, 'image/jpeg');

  let sentBody = null;
  const api = createRequestApi({
    async post(_path, payload) {
      sentBody = payload;
      return { data: { success: true, request: { id: 'req-1', requestId: 'REQ-2026-00002' } } };
    },
  });

  await api.createRequest(values);
  assert.equal(sentBody instanceof FormData, true);
});

test('fetches protected photo blob normalizing /api prefix', async () => {
  const calls = [];
  const sampleBlob = new Blob(['img'], { type: 'image/png' });
  const api = createRequestApi({
    async get(path, options) {
      calls.push({ path, options });
      return { data: sampleBlob };
    },
  });

  const blob = await api.fetchRequestPhoto('676f1a2b3c4d5e6f7a8b9c0d', '/api/requests/676f1a2b3c4d5e6f7a8b9c0d/photo');
  assert.equal(blob, sampleBlob);
  assert.deepEqual(calls, [
    { path: '/requests/676f1a2b3c4d5e6f7a8b9c0d/photo', options: { responseType: 'blob' } },
  ]);
});
