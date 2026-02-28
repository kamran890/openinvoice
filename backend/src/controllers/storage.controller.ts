import type { Request, Response } from 'express';
import { getPdfObject } from '../services/storage.service.js';

export async function getStoredPdf(req: Request, res: Response) {
  const key = String(req.params.key ?? '');
  const file = await getPdfObject(decodeURIComponent(key));
  if (!file) {
    res.status(404).json({ error: 'Stored object not found' });
    return;
  }
  res.setHeader('Content-Type', 'application/pdf');
  res.send(file);
}
