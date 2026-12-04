import express from 'express';
import {
  uploadDocument,
  getMyDocuments,
  getAllDocuments,
  getUserDocuments,
  getDocumentRequirements,
  verifyDocument,
  deleteDocument
} from '../controllers/document.controller.js';
import { protect, requireTenant, managerOnly } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, requireTenant);

// Employee & Universal routes
router.post('/', uploadDocument);
router.get('/my', getMyDocuments);
router.get('/requirements', getDocumentRequirements);
router.get('/requirements/:userId', getDocumentRequirements);
router.get('/user/:userId', getUserDocuments);
router.delete('/:id', deleteDocument);

// Admin / HR routes
router.get('/', managerOnly, getAllDocuments);
router.patch('/:id/verify', managerOnly, verifyDocument);

export default router;
