import Joi from 'joi';
import { TICKET_STATUS, TICKET_PRIORITY, TICKET_CATEGORIES } from '../config/constants.js';

export const createTicketSchema = Joi.object({
  category: Joi.string()
    .valid(...Object.values(TICKET_CATEGORIES))
    .default(TICKET_CATEGORIES.GENERAL),
  priority: Joi.string()
    .valid(...Object.values(TICKET_PRIORITY))
    .default(TICKET_PRIORITY.MEDIUM),
  subject: Joi.string().trim().min(3).max(200).required().messages({
    'string.empty': 'Subject cannot be empty',
    'string.min': 'Subject must be at least 3 characters',
    'any.required': 'Subject is required',
  }),
  description: Joi.string().trim().min(5).required().messages({
    'string.empty': 'Description cannot be empty',
    'string.min': 'Description must be at least 5 characters',
    'any.required': 'Description is required',
  }),
  attachments: Joi.array()
    .items(
      Joi.object({
        name: Joi.string().required(),
        url: Joi.string().required(),
        fileType: Joi.string().allow('', null),
        size: Joi.number().allow(null),
      })
    )
    .allow(null),
});

export const addResponseSchema = Joi.object({
  message: Joi.string().trim().min(1).required().messages({
    'string.empty': 'Message cannot be empty',
    'any.required': 'Response message is required',
  }),
  attachments: Joi.array()
    .items(
      Joi.object({
        name: Joi.string().required(),
        url: Joi.string().required(),
        fileType: Joi.string().allow('', null),
        size: Joi.number().allow(null),
      })
    )
    .allow(null),
});

export const updateStatusSchema = Joi.object({
  status: Joi.string()
    .valid(...Object.values(TICKET_STATUS))
    .required()
    .messages({
      'any.only': 'Invalid ticket status value',
      'any.required': 'Status is required',
    }),
  resolutionNotes: Joi.string().allow('', null),
});

export const assignTicketSchema = Joi.object({
  assignedTo: Joi.string().required().messages({
    'any.required': 'Assignee user ID is required',
  }),
});

export const queryTicketsSchema = Joi.object({
  status: Joi.string().allow('', null),
  category: Joi.string().allow('', null),
  priority: Joi.string().allow('', null),
  assignedTo: Joi.string().allow('', null),
  search: Joi.string().allow('', null),
  page: Joi.number().min(1).default(1),
  limit: Joi.number().min(1).max(100).default(10),
  companyId: Joi.string().allow('', null),
});
