import { Router } from 'express';
import { verifyJWT } from '../../middlewares/auth.middleware.js';
import { uploadFileMiddleware } from './upload.middleware.js';
import { getMediaConfig, uploadFile } from './uploads.controller.js';

const router = Router();

router.get('/media-config', getMediaConfig);
router.post('/', verifyJWT, uploadFileMiddleware, uploadFile);

export default router;
