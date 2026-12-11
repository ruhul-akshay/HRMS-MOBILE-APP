import Document from '../models/Document.js';
import User from '../models/User.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import realtimeHub from '../services/realtime.service.js';
import { ROLES } from '../config/constants.js';
import { getTenantFilter, resolveTenantId, assertSameTenant } from '../middleware/auth.js';

// Standard Mandatory & Recommended Compliance Documents
export const COMPLIANCE_REQUIREMENTS = [
  {
    documentType: 'aadhaar',
    title: 'Aadhaar Card / Government National ID',
    category: 'personal',
    description: 'Government issued photo identity with unique identification number (front & back)',
    isRequired: true
  },
  {
    documentType: 'pan',
    title: 'Permanent Account Number (PAN) Card',
    category: 'personal',
    description: 'Income Tax Department PAN identification for statutory payroll compliance',
    isRequired: true
  },
  {
    documentType: 'offer_letter',
    title: 'Signed Employment Offer & Agreement',
    category: 'company',
    description: 'Executed appointment letter and company non-disclosure agreement',
    isRequired: true
  },
  {
    documentType: 'degree_certificate',
    title: 'Highest Academic Degree Certificate',
    category: 'academic',
    description: 'Degree diploma or final graduation consolidated marksheet',
    isRequired: true
  },
  {
    documentType: 'bank_passbook',
    title: 'Bank Passbook / Cancelled Cheque',
    category: 'tax_payroll',
    description: 'Valid banking proof showing account number, name, and IFSC code for salary disbursement',
    isRequired: true
  },
  {
    documentType: 'relieving_letter',
    title: 'Prior Employment Relieving & Experience Letter',
    category: 'academic',
    description: 'Formal release letter and experience credential from previous employer',
    isRequired: false
  },
  {
    documentType: 'medical_fitness',
    title: 'Medical Fitness Certificate',
    category: 'medical',
    description: 'Physician certified health declaration and blood group record',
    isRequired: false
  }
];

// @desc    Upload / create employee document
// @route   POST /api/v1/documents
// @access  Authenticated (Employee / HR / Admin)
export const uploadDocument = asyncHandler(async (req, res, next) => {
  const {
    title,
    category,
    documentType,
    fileUrl,
    fileType,
    fileSize,
    expiryDate,
    description,
    userId
  } = req.body;

  if (!title) {
    return next(new ApiError(400, 'Document title is required'));
  }

  const isHRorAdmin = [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.HR].includes(req.user.role);
  // Target user: HR can specify a target user within their company; employees can only upload for themselves
  const targetUserId = (isHRorAdmin && userId) ? userId : req.user.id;
  let companyId = resolveTenantId(req);

  if (isHRorAdmin && userId) {
    const targetUser = await User.findById(targetUserId).select('_id companyId');
    if (!targetUser) return next(new ApiError(404, 'Target employee not found'));
    assertSameTenant(req, targetUser.companyId, 'Access denied: Employee belongs to another organization');
    companyId = targetUser.companyId || companyId;
  }

  const docType = documentType || 'other';

  // PERMISSION & LOCK CHECK:
  // If an employee is uploading, check whether this document type or title is already VERIFIED & LOCKED
  if (!isHRorAdmin) {
    const existingVerified = await Document.findOne({
      user: targetUserId,
      $or: [
        { documentType: docType, documentType: { $ne: 'other' } },
        { title: new RegExp(`^${title.trim()}$`, 'i') }
      ],
      status: 'verified'
    });

    if (existingVerified) {
      return next(new ApiError(403, `Upload locked: "${existingVerified.title}" has already been verified and locked by HR Administration. Verified records cannot be modified or re-uploaded.`));
    }
  }

  // Check if an existing rejected or pending document of the same type exists for replacement
  let doc;
  const existingPendingOrRejected = await Document.findOne({
    user: targetUserId,
    documentType: docType,
    documentType: { $ne: 'other' },
    status: { $in: ['pending', 'rejected'] }
  });

  const initialStatus = isHRorAdmin ? (req.body.status || 'verified') : 'pending';
  const isLocked = initialStatus === 'verified';

  if (existingPendingOrRejected && !isHRorAdmin) {
    // Re-uploading an existing unverified/rejected document
    existingPendingOrRejected.title = title.trim();
    existingPendingOrRejected.category = category || existingPendingOrRejected.category;
    existingPendingOrRejected.fileUrl = fileUrl || existingPendingOrRejected.fileUrl || 'https://example.com/doc.pdf';
    existingPendingOrRejected.fileType = fileType || existingPendingOrRejected.fileType || 'pdf';
    existingPendingOrRejected.fileSize = fileSize || existingPendingOrRejected.fileSize || '1.8 MB';
    existingPendingOrRejected.expiryDate = expiryDate || existingPendingOrRejected.expiryDate;
    existingPendingOrRejected.description = description || existingPendingOrRejected.description;
    existingPendingOrRejected.status = 'pending';
    existingPendingOrRejected.isLocked = false;
    existingPendingOrRejected.rejectionReason = ''; // Clear previous rejection reason on re-upload
    existingPendingOrRejected.uploadedBy = req.user.id;
    await existingPendingOrRejected.save();
    doc = existingPendingOrRejected;
  } else {
    // Create new document entry
    doc = await Document.create({
      user: targetUserId,
      companyId,
      title: title.trim(),
      documentType: docType,
      category: category || 'personal',
      fileUrl: fileUrl || 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
      fileType: fileType || 'pdf',
      fileSize: fileSize || '1.8 MB',
      expiryDate,
      description: description || '',
      status: initialStatus,
      isLocked: isLocked,
      uploadedBy: req.user.id,
      verifiedBy: isLocked ? req.user.id : undefined,
      verifiedAt: isLocked ? new Date() : undefined,
      verificationNotes: isLocked ? 'Directly verified by HR administrator' : ''
    });
  }

  const populatedDoc = await Document.findById(doc._id).populate('user', 'firstName lastName employeeId email');

  // Real-time synchronization
  realtimeHub.broadcastToCompany(companyId, 'document:uploaded', populatedDoc);
  realtimeHub.sendToUser(targetUserId, 'document:uploaded', populatedDoc);

  res.status(201).json(ApiResponse.success(populatedDoc, 'Document uploaded successfully', 201));
});

// @desc    Get current employee's documents
// @route   GET /api/v1/documents/my
// @access  Authenticated Employee
export const getMyDocuments = asyncHandler(async (req, res) => {
  const query = { user: req.user.id };
  if (req.companyId) query.companyId = req.companyId;
  if (req.query.category && req.query.category !== 'all') {
    query.category = req.query.category;
  }

  const documents = await Document.find(query).sort({ createdAt: -1 });
  res.status(200).json(ApiResponse.success(documents));
});

// @desc    Get all company documents (Admin/HR)
// @route   GET /api/v1/documents
// @access  Admin, HR
export const getAllDocuments = asyncHandler(async (req, res) => {
  const query = { ...getTenantFilter(req) };
  if (req.query.category && req.query.category !== 'all') query.category = req.query.category;
  if (req.query.status && req.query.status !== 'all') query.status = req.query.status;
  if (req.query.userId) query.user = req.query.userId;

  const documents = await Document.find(query)
    .populate('user', 'firstName lastName employeeId designation email avatar department')
    .populate('verifiedBy', 'firstName lastName employeeId')
    .sort({ createdAt: -1 });

  res.status(200).json(ApiResponse.success(documents));
});

// @desc    Get documents for a specific user (Admin / HR / Manager / Self)
// @route   GET /api/v1/documents/user/:userId
// @access  Authenticated
export const getUserDocuments = asyncHandler(async (req, res, next) => {
  const { userId } = req.params;
  const targetUser = await User.findById(userId).select('_id companyId reportingManager');
  if (!targetUser) return next(new ApiError(404, 'Employee not found'));
  assertSameTenant(req, targetUser.companyId, 'Access denied: Employee belongs to another organization');

  const isSelf = req.user.id === userId || req.user._id?.toString() === userId;
  const isHRorAdmin = [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.HR].includes(req.user.role);

  if (!isSelf && !isHRorAdmin) {
    // Check if reporting manager
    if (targetUser.reportingManager?.toString() !== req.user.id) {
      return next(new ApiError(403, 'Access denied: You are not authorized to view these employee documents'));
    }
  }

  const tenantFilter = getTenantFilter(req);
  const documents = await Document.find({ user: userId, ...tenantFilter })
    .populate('verifiedBy', 'firstName lastName employeeId')
    .sort({ createdAt: -1 });

  res.status(200).json(ApiResponse.success(documents));
});

// @desc    Get compliance document requirements with verification/lock status
// @route   GET /api/v1/documents/requirements/:userId?
// @access  Authenticated
export const getDocumentRequirements = asyncHandler(async (req, res, next) => {
  const targetUserId = req.params.userId || req.user.id;
  const isSelf = req.user.id === targetUserId || req.user._id?.toString() === targetUserId;
  const isHRorAdmin = [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.HR].includes(req.user.role);

  const targetUser = await User.findById(targetUserId).select('_id companyId reportingManager');
  if (!targetUser) return next(new ApiError(404, 'Employee not found'));
  assertSameTenant(req, targetUser.companyId, 'Access denied: Employee belongs to another organization');

  if (!isSelf && !isHRorAdmin && targetUser.reportingManager?.toString() !== req.user.id) {
    return next(new ApiError(403, 'Access denied: You are not authorized to view these compliance requirements'));
  }

  const tenantFilter = getTenantFilter(req);
  const userDocuments = await Document.find({ user: targetUserId, ...tenantFilter });

  const checklist = COMPLIANCE_REQUIREMENTS.map((reqItem) => {
    const existingDoc = userDocuments.find(
      d => d.documentType === reqItem.documentType || d.title.toLowerCase().includes(reqItem.title.toLowerCase())
    );

    const isVerified = existingDoc?.status === 'verified';
    const isLocked = isVerified || existingDoc?.isLocked === true;

    return {
      ...reqItem,
      document: existingDoc || null,
      status: existingDoc ? existingDoc.status : 'missing',
      isVerified,
      isLocked,
      canUpload: !isLocked, // Lock upload option once verified!
      rejectionReason: existingDoc?.rejectionReason || ''
    };
  });

  res.status(200).json(ApiResponse.success(checklist, 'Compliance requirements status'));
});

// @desc    Verify or reject document
// @route   PATCH /api/v1/documents/:id/verify
// @access  Admin, HR
export const verifyDocument = asyncHandler(async (req, res, next) => {
  const { status, notes, rejectionReason } = req.body;
  const doc = await Document.findById(req.params.id).populate('user', 'firstName lastName email companyId');
  if (!doc) return next(new ApiError(404, 'Document not found'));
  assertSameTenant(req, doc.companyId || doc.user?.companyId, 'Access denied: Document belongs to another organization');

  const newStatus = status || 'verified';
  doc.status = newStatus;
  doc.verifiedBy = req.user.id;
  doc.verifiedAt = new Date();

  if (newStatus === 'verified') {
    doc.isLocked = true; // Lock upload/delete for employee
    doc.verificationNotes = notes || 'Verified and approved by HR Administration';
    doc.rejectionReason = '';
  } else if (newStatus === 'rejected') {
    doc.isLocked = false; // Unlock so employee can re-upload with correction!
    doc.rejectionReason = rejectionReason || notes || 'Document verification was rejected by HR. Please re-upload.';
    doc.verificationNotes = notes || '';
  } else {
    // Reset to pending
    doc.isLocked = false;
  }

  await doc.save();

  // Real-time synchronization
  const companyId = doc.companyId || req.companyId || req.user.companyId;
  realtimeHub.broadcastToCompany(companyId, 'document:verified', doc);
  realtimeHub.sendToUser(doc.user?._id || doc.user, 'document:verified', doc);

  res.status(200).json(ApiResponse.success(doc, `Document status updated to ${doc.status} (${doc.isLocked ? 'Locked' : 'Unlocked'})`));
});

// @desc    Delete document
// @route   DELETE /api/v1/documents/:id
// @access  Employee (own, if not verified) or Admin / HR
export const deleteDocument = asyncHandler(async (req, res, next) => {
  const doc = await Document.findById(req.params.id);
  if (!doc) return next(new ApiError(404, 'Document not found'));
  assertSameTenant(req, doc.companyId, 'Access denied: Document belongs to another organization');

  const isHRorAdmin = [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.HR].includes(req.user.role);
  const isOwner = doc.user.toString() === req.user.id;

  if (!isOwner && !isHRorAdmin) {
    return next(new ApiError(403, 'Not authorized to delete this document'));
  }

  // LOCK CHECK:
  // If an employee attempts to delete a verified document, strictly block it!
  if (!isHRorAdmin && (doc.status === 'verified' || doc.isLocked)) {
    return next(new ApiError(403, 'Action locked: Verified compliance documents cannot be deleted or modified by employees. Contact HR administration if corrections are required.'));
  }

  await Document.findByIdAndDelete(req.params.id);

  // Real-time synchronization
  const companyId = doc.companyId || req.companyId || req.user.companyId;
  realtimeHub.broadcastToCompany(companyId, 'document:deleted', { id: req.params.id, userId: doc.user });
  realtimeHub.sendToUser(doc.user, 'document:deleted', { id: req.params.id, userId: doc.user });

  res.status(200).json(ApiResponse.success(null, 'Document deleted successfully'));
});
