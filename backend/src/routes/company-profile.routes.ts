import { Router } from 'express';
import { getCompanyProfileController, putCompanyProfileController } from '../controllers/company-profile.controller.js';

export const companyProfileRouter = Router();

companyProfileRouter.get('/', getCompanyProfileController);
companyProfileRouter.put('/', putCompanyProfileController);
