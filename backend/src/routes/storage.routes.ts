import { Router } from 'express';
import { getStoredPdf } from '../controllers/storage.controller.js';

export const storageRouter = Router();

storageRouter.get('/:key', getStoredPdf);
