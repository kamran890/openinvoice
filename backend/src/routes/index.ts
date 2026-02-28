import { Router } from 'express';
import { customerRouter } from './customer.routes.js';
import { invoiceRouter } from './invoice.routes.js';
import { notificationRouter } from './notification.routes.js';
import { companyProfileRouter } from './company-profile.routes.js';
import { storageRouter } from './storage.routes.js';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ ok: true });
});

apiRouter.use('/customers', customerRouter);
apiRouter.use('/invoices', invoiceRouter);
apiRouter.use('/notifications', notificationRouter);
apiRouter.use('/company-profile', companyProfileRouter);
apiRouter.use('/storage', storageRouter);
