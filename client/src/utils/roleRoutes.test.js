import assert from 'node:assert/strict';
import test from 'node:test';
import { getDefaultRouteForRole, getNavLinksForRole } from './roleRoutes.js';

test('maps each backend role to its expected post-login route', () => {
  assert.equal(getDefaultRouteForRole('admin'), '/admin');
  assert.equal(getDefaultRouteForRole('technician'), '/technician');
  assert.equal(getDefaultRouteForRole('student'), '/new-request');
  assert.equal(getDefaultRouteForRole('staff'), '/new-request');
  assert.equal(getDefaultRouteForRole(null), '/login');
  assert.equal(getDefaultRouteForRole(undefined), '/login');
});

test('returns only role-permitted navigation links', () => {
  const adminLinks = getNavLinksForRole('admin').map((l) => l.to);
  assert.deepEqual(adminLinks, ['/admin', '/admin/assign', '/admin/workers']);

  const techLinks = getNavLinksForRole('technician').map((l) => l.to);
  assert.deepEqual(techLinks, ['/technician']);

  const studentLinks = getNavLinksForRole('student').map((l) => l.to);
  assert.deepEqual(studentLinks, ['/my-requests', '/new-request']);

  const staffLinks = getNavLinksForRole('staff').map((l) => l.to);
  assert.deepEqual(staffLinks, ['/my-requests', '/new-request']);

  assert.deepEqual(getNavLinksForRole(null), []);
});
