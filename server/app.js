import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import requestRoutes from './routes/requestRoutes.js';
import { mapUploadError } from './middleware/photoUploadMiddleware.js';
import { StorageError } from './services/photoStorage.js';

export function createApp({
  authRouter = authRoutes,
  requestRouter = requestRoutes,
} = {}) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/', (req, res) => {
    res.send('CMS API is running');
  });

  app.use('/api/auth', authRouter);
  app.use('/api/requests', requestRouter);

  app.use((error, req, res, next) => {
    if (res.headersSent) {
      return next(error);
    }

    const mappedUploadError = mapUploadError(error);
    if (mappedUploadError) {
      return res.status(mappedUploadError.statusCode).json(mappedUploadError.body);
    }

    if (error instanceof StorageError) {
      return res.status(error.statusCode).json({
        success: false,
        code: error.code,
        message: error.message,
        ...(error.statusCode < 500 ? { errors: { photo: error.message } } : {}),
      });
    }

    if (error?.type === 'entity.parse.failed') {
      return res.status(400).json({
        success: false,
        code: 'VALIDATION_ERROR',
        message: 'Invalid JSON payload',
      });
    }

    if (error?.type === 'entity.too.large') {
      return res.status(413).json({
        success: false,
        code: 'FILE_TOO_LARGE',
        message: 'Request payload is too large',
      });
    }

    console.error('Unhandled server error:', {
      name: error?.name,
      code: error?.code,
      message: error?.message,
    });

    return res.status(500).json({
      success: false,
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Internal server error',
    });
  });

  return app;
}
