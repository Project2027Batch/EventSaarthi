import './config/loadEnv.js';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { resolveCorsOrigin } from './config/cors.js';
import { getCdnRewritePairs, rewriteS3UrlsInText } from './config/s3.js';
import authRoutes from './modules/auth/auth.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';
import vendorsRoutes from './modules/vendors/vendors.routes.js';
import usersRoutes from './modules/users/users.routes.js';
import enquiriesRoutes from './modules/enquiries/enquiries.routes.js';
import quotesRoutes from './modules/quotes/quotes.routes.js';
import bookingsRoutes from './modules/bookings/bookings.routes.js';
import paymentsRoutes from './modules/payments/payments.routes.js';
import messagesRoutes from './modules/messages/messages.routes.js';
import workspacesRoutes from './modules/workspaces/workspaces.routes.js';
import reviewsRoutes from './modules/reviews/reviews.routes.js';
import uploadsRoutes from './modules/uploads/uploads.routes.js';
import notificationsRoutes from './modules/notifications/notifications.routes.js';
import callbacksRoutes from './modules/callbacks/callbacks.routes.js';
import showcaseRoutes from './modules/showcase/showcase.routes.js';
import { categoriesRouter, servicesRouter } from './modules/catalog/catalog.routes.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { ApiResponse } from './utils/ApiResponse.js';

const app = express();

app.set('trust proxy', 1);
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  })
);
app.use(cors({
  origin: resolveCorsOrigin(),
  credentials: true
}));
app.use(express.json({
  limit: '100kb',
  verify: (req, res, buffer) => {
    req.rawBody = buffer.toString('utf8');
  }
}));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use((req, res, next) => {
  if (getCdnRewritePairs().length === 0) {
    return next();
  }
  const originalSend = res.send.bind(res);
  res.send = (body) => {
    const contentType = String(res.getHeader('content-type') || '');
    if (typeof body === 'string' && contentType.includes('application/json')) {
      return originalSend(rewriteS3UrlsInText(body));
    }
    return originalSend(body);
  };
  return next();
});

app.get('/health', (req, res) => {
  res.status(200).json(new ApiResponse(200, { status: 'ok' }, 'Service is healthy'));
});
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/categories', categoriesRouter);
app.use('/api/v1/services', servicesRouter);
app.use('/api/v1/vendors', vendorsRoutes);
app.use('/api/v1/users', usersRoutes);
app.use('/api/v1/enquiries', enquiriesRoutes);
app.use('/api/v1/quotes', quotesRoutes);
app.use('/api/v1/bookings', bookingsRoutes);
app.use('/api/v1/payments', paymentsRoutes);
app.use('/api/v1/messages', messagesRoutes);
app.use('/api/v1/workspaces', workspacesRoutes);
app.use('/api/v1/reviews', reviewsRoutes);
app.use('/api/v1/uploads', uploadsRoutes);
app.use('/api/v1/notifications', notificationsRoutes);
app.use('/api/v1/callbacks', callbacksRoutes);
app.use('/api/v1/showcase', showcaseRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
