import type { Request, Response } from 'express';
import { listNotifications } from '../services/notification.service.js';

export async function getNotifications(req: Request, res: Response) {
  const limit = Number(req.query.limit ?? 20);
  const data = await listNotifications(Math.max(1, Math.min(limit, 100)));
  res.json(data);
}
