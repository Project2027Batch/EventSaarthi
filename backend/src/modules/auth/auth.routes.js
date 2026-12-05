import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { verifyJWT } from '../../middlewares/auth.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { login, logout, refresh, register } from './auth.controller.js';
import { loginSchema, refreshSchema, registerSchema } from './auth.validation.js';

const router = Router();
const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    data: null,
    message: 'Too many authentication requests'
  }
});

router.use(authRateLimit);
router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/logout', verifyJWT, logout);
router.post('/refresh', validate(refreshSchema), refresh);

export default router;
