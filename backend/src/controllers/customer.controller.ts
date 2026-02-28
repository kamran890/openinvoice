import type { Request, Response } from 'express';
import { createCustomer, getCustomerStats, listCustomers, updateCustomer } from '../services/customer.service.js';

export async function postCustomer(req: Request, res: Response) {
  const created = await createCustomer(req.body);
  res.status(201).json(created);
}

export async function getCustomers(req: Request, res: Response) {
  if (typeof req.query.page === 'undefined' && typeof req.query.pageSize === 'undefined') {
    const legacy = await listCustomers(1, 200);
    res.json(legacy.items);
    return;
  }
  const page = Number(req.query.page ?? 1);
  const pageSize = Number(req.query.pageSize ?? 20);
  const data = await listCustomers(Math.max(page, 1), Math.max(Math.min(pageSize, 100), 1));
  res.json(data);
}

export async function putCustomer(req: Request, res: Response) {
  const updated = await updateCustomer(req.params.id, req.body ?? {});
  res.json(updated);
}

export async function getCustomerStatsController(_req: Request, res: Response) {
  const stats = await getCustomerStats();
  res.json(stats);
}
