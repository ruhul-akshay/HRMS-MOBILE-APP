import Joi from 'joi';
import { LEAVE_TYPES, LEAVE_STATUS } from '../config/constants.js';

export const applyLeaveSchema = Joi.object({
  leaveType: Joi.string().required(),
  startDate: Joi.date().required(),
  endDate: Joi.date().required(),
  reason: Joi.string().required(),
  totalDays: Joi.number().min(0.5).optional(),
  isHalfDay: Joi.boolean().optional(),
  halfDayType: Joi.string().valid('first_half', 'second_half').allow('', null).optional(),
  workHandover: Joi.string().allow('', null).optional(),
  contactDuringLeave: Joi.string().allow('', null).optional(),
  attachment: Joi.string().allow('', null).optional(),
  attachments: Joi.array().items(
    Joi.object({
      name: Joi.string().allow('', null).optional(),
      url: Joi.string().allow('', null).optional(),
      fileType: Joi.string().allow('', null).optional(),
      size: Joi.number().optional()
    }).unknown(true)
  ).optional()
}).unknown(true);

export const approveRejectSchema = Joi.object({
  status: Joi.string().valid(...Object.values(LEAVE_STATUS)).optional(),
  adminRemarks: Joi.string().allow('', null).optional(),
  remarks: Joi.string().allow('', null).optional(),
}).unknown(true);

export const querySchema = Joi.object({
  status: Joi.string().allow('', null),
  leaveType: Joi.string().allow('', null),
  search: Joi.string().allow('', null),
  employee: Joi.string().allow('', null),
  startDate: Joi.date().iso().allow('', null),
  endDate: Joi.date().iso().allow('', null),
  page: Joi.number().min(1),
  limit: Joi.number().min(1)
}).unknown(true);
