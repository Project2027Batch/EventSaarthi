import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { validate } from '../../middlewares/validate.middleware.js';
import { createCallbackRequest } from './callbacks.controller.js';
import { createCallbackSchema } from './callbacks.validation.js';

const router = Router();
const callbackRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    data: null,
    message: 'Too many call requests. Please wait a few minutes before trying again.'
  }
});

router.post('/', callbackRateLimit, validate(createCallbackSchema), createCallbackRequest);

export default router;
