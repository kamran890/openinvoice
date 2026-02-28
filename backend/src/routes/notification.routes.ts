import { Router } from 'express';
import { getNotifications } from '../controllers/notification.controller.js';

export const notificationRouter = Router();

notificationRouter.get('/', getNotifications);
