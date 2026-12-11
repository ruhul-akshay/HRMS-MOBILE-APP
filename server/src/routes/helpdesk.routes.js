import express from 'express';
import {
  createTicket,
  getMyTickets,
  getCompanyTickets,
  getTicketById,
  addResponse,
  updateTicketStatus,
  assignTicket,
  getHelpdeskStats,
  getHRAgents,
} from '../controllers/helpdesk.controller.js';
import { protect, authorize, requireTenant } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createTicketSchema,
  addResponseSchema,
  updateStatusSchema,
  assignTicketSchema,
  queryTicketsSchema,
} from '../validators/helpdesk.validator.js';

const router = express.Router();

router.use(protect, requireTenant);

// Employee self-service endpoints
router.post('/tickets', validate(createTicketSchema), createTicket);
router.post('/', validate(createTicketSchema), createTicket);
router.get('/tickets/my-tickets', validate(queryTicketsSchema, 'query'), getMyTickets);
router.get('/my-tickets', validate(queryTicketsSchema, 'query'), getMyTickets);
router.get('/my', validate(queryTicketsSchema, 'query'), getMyTickets);

// HR & Admin management endpoints
router.get(
  '/tickets',
  authorize('admin', 'hr', 'super_admin'),
  validate(queryTicketsSchema, 'query'),
  getCompanyTickets
);
router.get('/stats', authorize('admin', 'hr', 'super_admin'), getHelpdeskStats);
router.get('/hr-agents', authorize('admin', 'hr', 'super_admin'), getHRAgents);

// Ticket interaction endpoints
router.get('/tickets/:id', getTicketById);
router.post('/tickets/:id/responses', validate(addResponseSchema), addResponse);
router.patch(
  '/tickets/:id/status',
  authorize('admin', 'hr', 'super_admin'),
  validate(updateStatusSchema),
  updateTicketStatus
);
router.patch(
  '/tickets/:id/assign',
  authorize('admin', 'hr', 'super_admin'),
  validate(assignTicketSchema),
  assignTicket
);

export default router;
