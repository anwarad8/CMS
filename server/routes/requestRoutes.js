import express from 'express';
import { createRequest } from '../controllers/requestController.js';
import { protect } from '../middleware/authMiddleware.js';
import { uploadRequestPhotoMiddleware } from '../middleware/photoUploadMiddleware.js';

const router = express.Router();

router.post('/', protect, uploadRequestPhotoMiddleware, createRequest);

export default router;
