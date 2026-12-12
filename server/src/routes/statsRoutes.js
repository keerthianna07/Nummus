import { Router } from 'express';
import asyncHandler from '../utils/asyncHandler.js';
import { getDashboardStats } from '../controllers/statsController.js';
const router = Router();
router.get('/', asyncHandler(getDashboardStats));
export default router;
