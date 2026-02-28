import { Router } from 'express';
import { getCustomerStatsController, getCustomers, postCustomer, putCustomer } from '../controllers/customer.controller.js';

export const customerRouter = Router();

customerRouter.get('/', getCustomers);
customerRouter.get('/stats', getCustomerStatsController);
customerRouter.post('/', postCustomer);
customerRouter.put('/:id', putCustomer);
