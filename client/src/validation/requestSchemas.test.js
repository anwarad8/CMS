import assert from 'node:assert/strict';
import test from 'node:test';
import { requestFormSchema } from './requestSchemas.js';

const requestValues = {
  title: 'Broken classroom light',
  description: 'Light is not working',
  category: 'Electrical & Lighting',
  campusArea: '4 Kilo (CNCS)',
  building: 'New Building (Graduate & CS)',
  floor: '',
  room: '',
};

test('accepts approved T-01 category and building values', () => {
  assert.equal(requestFormSchema.safeParse(requestValues).success, true);
});

test('requires a 10-character request description', () => {
  const result = requestFormSchema.safeParse({
    ...requestValues,
    description: 'Too short',
  });

  assert.equal(result.success, false);
  assert.ok(result.error.issues.some((issue) => issue.path[0] === 'description'));
});

test('requires floor and room for an approved dormitory building', () => {
  const result = requestFormSchema.safeParse({
    ...requestValues,
    building: '4 Kilo Male Dormitory - Block A',
  });

  assert.equal(result.success, false);
  assert.deepEqual(
    result.error.issues
      .filter((issue) => ['floor', 'room'].includes(issue.path[0]))
      .map((issue) => issue.path[0])
      .sort(),
    ['floor', 'room']
  );
});

test('accepts a valid JPEG or PNG photo up to 5 MB and rejects invalid files', () => {
  const validJpg = { name: 'pipe.jpg', type: 'image/jpeg', size: 1024 };
  const validPng = { name: 'light.png', type: 'image/png', size: 5 * 1024 * 1024 };
  const emptyFile = { name: 'empty.jpg', type: 'image/jpeg', size: 0 };
  const oversizeFile = { name: 'huge.png', type: 'image/png', size: 5 * 1024 * 1024 + 1 };
  const wrongMime = { name: 'anim.gif', type: 'image/gif', size: 2048 };
  const spoofedExt = { name: 'script.svg', type: 'image/jpeg', size: 2048 };

  assert.equal(requestFormSchema.safeParse({ ...requestValues, photo: [validJpg] }).success, true);
  assert.equal(requestFormSchema.safeParse({ ...requestValues, photo: [validPng] }).success, true);

  const emptyRes = requestFormSchema.safeParse({ ...requestValues, photo: [emptyFile] });
  assert.equal(emptyRes.success, false);
  assert.match(emptyRes.error.issues[0].message, /empty/i);

  const bigRes = requestFormSchema.safeParse({ ...requestValues, photo: [oversizeFile] });
  assert.equal(bigRes.success, false);
  assert.match(bigRes.error.issues[0].message, /5 MB/i);

  const wrongRes = requestFormSchema.safeParse({ ...requestValues, photo: [wrongMime] });
  assert.equal(wrongRes.success, false);
  assert.match(wrongRes.error.issues[0].message, /JPEG or PNG/i);

  const spoofRes = requestFormSchema.safeParse({ ...requestValues, photo: [spoofedExt] });
  assert.equal(spoofRes.success, false);
  assert.match(spoofRes.error.issues[0].message, /JPEG or PNG/i);
});
