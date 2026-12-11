import express from 'express';
import { getAllHolidays, getHolidayById, createHoliday, updateHoliday, deleteHoliday } from '../controllers/holiday.controller.js';
import { protect, authorize, requireTenant } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, requireTenant);

router.route('/')
  .get(getAllHolidays)
  .post(authorize('admin', 'hr'), createHoliday);

router.route('/:id')
  .get(getHolidayById)
  .put(authorize('admin', 'hr'), updateHoliday)
  .delete(authorize('admin', 'hr'), deleteHoliday);

export default router;
