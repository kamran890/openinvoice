import type { Request, Response } from 'express';
import { getCompanyProfile, upsertCompanyProfile } from '../services/company-profile.service.js';

export async function getCompanyProfileController(_req: Request, res: Response) {
  const profile = await getCompanyProfile();
  res.json(profile);
}

export async function putCompanyProfileController(req: Request, res: Response) {
  const profile = await upsertCompanyProfile(req.body ?? {});
  res.json(profile);
}
