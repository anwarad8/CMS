import express from 'express';
import { REQUESTER_ROLES } from '../constants.js';
import {
  cancelRequest,
  createRequest,
  assignRequest,
  getMyRequests,
  getRequestDetail,
  rejectRequest,
  reassignRequest,
  updateRequest,
  updateRequestStatus,
} from '../controllers/requestController.js';
import { authorizeRoles, protect } from '../middleware/authMiddleware.js';
import { uploadRequestPhotoMiddleware } from '../middleware/photoUploadMiddleware.js';

export function createRequestRouter({
  protectMiddleware = protect,
  uploadPhotoMiddleware = uploadRequestPhotoMiddleware,
  createHandler = createRequest,
  updateHandler = updateRequest,
  cancelHandler = cancelRequest,
  rejectHandler = rejectRequest,
  updateStatusHandler = updateRequestStatus,
} = {}) {
  const router = express.Router();

  router.post('/', protectMiddleware, uploadPhotoMiddleware, createHandler);
  router.patch(
    '/:id',
    protectMiddleware,
    authorizeRoles(...REQUESTER_ROLES),
    uploadPhotoMiddleware,
    updateHandler
  );
  router.post(
    '/:id/cancel',
    protectMiddleware,
    authorizeRoles(...REQUESTER_ROLES),
    cancelHandler
  );
  router.post('/:id/reject', protectMiddleware, authorizeRoles('admin'), rejectHandler);
  router.patch(
    '/:id/status',
    protectMiddleware,
    authorizeRoles('technician'),
    updateStatusHandler
  );
  router.get('/mine', protectMiddleware, getMyRequests);
  router.get('/:id', protectMiddleware, getRequestDetail);
  router.post('/:id/assign', protectMiddleware, authorizeRoles('admin'), assignRequest);
  router.patch('/:id/assign', protectMiddleware, authorizeRoles('admin'), assignRequest);
  router.post('/:id/reassign', protectMiddleware, authorizeRoles('admin'), reassignRequest);
  router.patch('/:id/reassign', protectMiddleware, authorizeRoles('admin'), reassignRequest);

  return router;
}

export default createRequestRouter();
