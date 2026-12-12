import { Router } from 'express';
import * as controller from '../controllers/itemController.js';
import validateRequest from '../middleware/validateRequest.js';
import asyncHandler from '../utils/asyncHandler.js';
import { itemValidation, handleValidation, idValidation, listValidation } from '../validators/itemValidators.js';

const router = Router();
router.get('/', listValidation, validateRequest, asyncHandler(controller.list));
router.post('/seed', asyncHandler(controller.seed));
router.post('/', itemValidation, validateRequest, asyncHandler(controller.create));
router.get('/:id', idValidation, validateRequest, asyncHandler(controller.getOne));
router.put('/:id', idValidation, itemValidation, validateRequest, asyncHandler(controller.update));
router.delete('/:id', idValidation, validateRequest, asyncHandler(controller.remove));
router.patch('/:id/handle', idValidation, handleValidation, validateRequest, asyncHandler(controller.handle));
export default router;
