import express from 'express';
import { protect, extractCompanyId } from '../middleware/auth.js';
import realtimeHub from '../services/realtime.service.js';

const router = express.Router();

/**
 * @desc    Establish Real-time Server-Sent Events (SSE) Stream
 * @route   GET /api/v1/realtime/stream
 * @access  Authenticated (Token in header or ?token= query param)
 */
router.get('/stream', protect, (req, res) => {
  // Set SSE Headers
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no', // Disable buffering for Nginx/proxies
  });

  res.flushHeaders?.();

  // Register client in RealtimeHub
  const companyId = extractCompanyId(req.companyId || req.user?.companyId);
  realtimeHub.addClient(companyId, req.user, res);
});

export default router;
