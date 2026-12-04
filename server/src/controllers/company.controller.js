import Company from '../models/Company.js';
import User from '../models/User.js';
import Attendance from '../models/Attendance.js';
import Leave from '../models/Leave.js';
import Plan from '../models/Plan.js';
import AuditLog from '../models/AuditLog.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { ROLES, BILLING_MODELS, COMPANY_STATUS } from '../config/constants.js';

// @desc    Get all companies
// @route   GET /api/v1/companies
// @access  Super Admin
export const getCompanies = asyncHandler(async (req, res) => {
  const { status, plan, search, page = 1, limit = 20 } = req.query;
  const query = {};
  if (status) query.status = status;
  if (plan) query.plan = plan;
  if (search) query.name = { $regex: search, $options: 'i' };

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [companies, total] = await Promise.all([
    Company.find(query)
      .populate('createdBy', 'firstName lastName email')
      .populate('planId')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit)),
    Company.countDocuments(query)
  ]);

  // Attach employee count per company
  const companyIds = companies.map(c => c._id);
  const empCounts = await User.aggregate([
    { $match: { companyId: { $in: companyIds }, role: { $ne: ROLES.SUPER_ADMIN } } },
    { $group: { _id: '$companyId', count: { $sum: 1 } } }
  ]);
  const countMap = {};
  empCounts.forEach(e => { countMap[e._id.toString()] = e.count; });

  const enriched = companies.map(c => {
    const obj = c.toObject();
    return {
      ...obj,
      maxEmployees: obj.subscription?.maxEmployees || obj.planId?.maxEmployees || 50,
      employeeCount: countMap[c._id.toString()] || 0
    };
  });

  res.status(200).json(ApiResponse.success({ companies: enriched, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) }));
});

// @desc    Get single company
// @route   GET /api/v1/companies/:id
// @access  Super Admin
export const getCompany = asyncHandler(async (req, res, next) => {
  const company = await Company.findById(req.params.id)
    .populate('createdBy', 'firstName lastName email')
    .populate('planId');
  if (!company) return next(new ApiError(404, 'Company not found'));

  const [empCount, adminCount, pendingLeaves] = await Promise.all([
    User.countDocuments({ companyId: company._id, isActive: true }),
    User.countDocuments({ companyId: company._id, role: { $in: [ROLES.ADMIN, ROLES.HR] } }),
    Leave.countDocuments({ companyId: company._id, status: 'pending' })
  ]);

  const companyObj = company.toObject();
  res.status(200).json(ApiResponse.success({
    ...companyObj,
    maxEmployees: companyObj.subscription?.maxEmployees || companyObj.planId?.maxEmployees || 50,
    stats: { employeeCount: empCount, adminCount, pendingLeaves }
  }));
});

import EmailService from '../services/email.service.js';

// @desc    Create company
// @route   POST /api/v1/companies
// @access  Super Admin
export const createCompany = asyncHandler(async (req, res, next) => {
  const { name, planId } = req.body;
  if (!name) return next(new ApiError(400, 'Company name is required'));

  const slug = (req.body.slug || name).toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') + '-' + Date.now();
  
  const existing = await Company.findOne({ name: { $regex: new RegExp(`^${name}$`, 'i') } });
  if (existing) return next(new ApiError(409, 'Company with this name already exists'));

  let planObj = null;
  if (planId) {
    planObj = await Plan.findById(planId);
  } else if (req.body.plan) {
    planObj = await Plan.findOne({
      $or: [
        { code: req.body.plan.toLowerCase() },
        { name: { $regex: new RegExp(req.body.plan, 'i') } }
      ]
    });
  }

  const contactPersonName = (req.body.contactPersonName || req.body.contactName || `${req.body.contactFirstName || ''} ${req.body.contactLastName || ''}`).trim();
  const contactPersonEmail = (req.body.contactEmail || req.body.adminEmail || req.body.email || '').trim().toLowerCase();
  const contactPersonPhone = (req.body.contactPhone || req.body.phone || '').trim();

  let formattedWebsite = req.body.website ? req.body.website.trim() : undefined;
  if (formattedWebsite && !formattedWebsite.startsWith('http://') && !formattedWebsite.startsWith('https://')) {
    formattedWebsite = `https://${formattedWebsite}`;
  }

  const companyData = {
    ...req.body,
    slug,
    website: formattedWebsite,
    phone: contactPersonPhone || req.body.phone,
    email: contactPersonEmail || req.body.email,
    contactPerson: {
      name: contactPersonName || req.body.adminFirstName || 'Client Representative',
      firstName: req.body.contactFirstName || req.body.adminFirstName || (contactPersonName ? contactPersonName.split(' ')[0] : 'Admin'),
      lastName: req.body.contactLastName || req.body.adminLastName || (contactPersonName ? contactPersonName.split(' ').slice(1).join(' ') : 'Representative'),
      email: contactPersonEmail,
      phone: contactPersonPhone,
      designation: req.body.contactDesignation || 'Client Representative / Primary Admin'
    },
    address: req.body.address || {
      city: req.body.city || undefined,
      state: req.body.state || undefined,
      country: req.body.country || 'India',
      street: req.body.street || undefined,
    },
    status: req.body.status || (planObj ? COMPANY_STATUS.ACTIVE : COMPANY_STATUS.TRIAL),
    isActive: req.body.status ? req.body.status === 'active' : true,
    createdBy: req.user._id
  };

  if (planObj) {
    companyData.plan = planObj.name;
    companyData.planId = planObj._id;
    companyData.billingModel = planObj.billingModel;
    companyData.features = { ...companyData.features, ...planObj.features };
    companyData.subscription = {
      planName: planObj.name,
      billingModel: planObj.billingModel,
      billingCycle: planObj.billingCycle,
      price: planObj.price,
      pricePerUser: planObj.billingModel.startsWith('per_user') ? planObj.price : 0,
      maxEmployees: Number(req.body.maxEmployees) || planObj.maxEmployees || 10,
      startDate: new Date(),
      endDate: planObj.billingCycle === 'one_time' || planObj.billingCycle === 'lifetime'
        ? null
        : new Date(Date.now() + (planObj.billingCycle === 'yearly' ? 365 : 30) * 24 * 60 * 60 * 1000),
      amountPaid: planObj.price,
      billingStatus: 'active'
    };
  } else if (req.body.maxEmployees) {
    companyData.subscription = {
      planName: req.body.plan || 'Custom Plan',
      maxEmployees: Number(req.body.maxEmployees) || 50,
      billingStatus: 'active',
    };
  }

  const company = await Company.create(companyData);

  // Auto-create Client Admin User Account & Dispatch Credentials Email
  const adminEmail = (req.body.adminEmail || req.body.email || '').trim().toLowerCase();
  let createdAdmin = null;

  if (adminEmail) {
    const rawPassword = req.body.adminPassword || req.body.password || '123456';
    const adminFirstName = req.body.adminFirstName || (req.body.contactName ? req.body.contactName.split(' ')[0] : 'Admin');
    const adminLastName = req.body.adminLastName || (req.body.contactName ? req.body.contactName.split(' ').slice(1).join(' ') : (name || 'User'));

    let adminUser = await User.findOne({ email: adminEmail });
    if (!adminUser) {
      adminUser = await User.create({
        employeeId: `ADM-${Date.now().toString().slice(-4)}`,
        firstName: adminFirstName,
        lastName: adminLastName || 'Admin',
        email: adminEmail,
        password: rawPassword,
        role: ROLES.ADMIN,
        companyId: company._id,
        designation: 'Company Administrator',
        phone: req.body.phone || '+91 98765 00000',
        isActive: true
      });
    } else {
      adminUser.companyId = company._id;
      adminUser.role = ROLES.ADMIN;
      adminUser.password = rawPassword;
      await adminUser.save();
    }

    company.email = adminEmail;
    await company.save();

    createdAdmin = {
      id: adminUser._id,
      email: adminUser.email,
      firstName: adminUser.firstName,
      lastName: adminUser.lastName,
      role: adminUser.role,
      tempPassword: rawPassword
    };

    // Send Welcome Email with all credentials & portal login URL
    const portalUrl = process.env.CLIENT_URL || 'http://localhost:5173/login';
    EmailService.sendWelcome({
      to: adminEmail,
      name: `${adminFirstName} ${adminLastName}`.trim(),
      loginUrl: portalUrl,
      tempPassword: rawPassword,
      companyName: company.name,
      role: 'Company Administrator'
    }).catch(err => console.error('[createCompany] Error dispatching admin welcome email:', err.message));
  }

  await AuditLog.log({
    companyId: company._id,
    actor: req.user?._id,
    actorName: `${req.user?.firstName || ''} ${req.user?.lastName || ''}`.trim() || 'Super Admin',
    actorRole: req.user?.role || 'super_admin',
    action: 'COMPANY_CREATED',
    module: 'company',
    targetDescription: `Provisioned tenant "${company.name}" (${company.plan || 'starter'})`,
    ipAddress: req.ip || '',
  }).catch(() => {});

  res.status(201).json(ApiResponse.success(
    { company, admin: createdAdmin },
    `Company "${company.name}" registered successfully. Admin account created and welcome email dispatched.`,
    201
  ));
});

// @desc    Update company
// @route   PUT /api/v1/companies/:id
// @access  Super Admin
export const updateCompany = asyncHandler(async (req, res, next) => {
  const updatePayload = { ...req.body };
  if (req.body.maxEmployees !== undefined) {
    updatePayload['subscription.maxEmployees'] = Number(req.body.maxEmployees);
  }
  const company = await Company.findByIdAndUpdate(req.params.id, updatePayload, { new: true, runValidators: true })
    .populate('planId');
  if (!company) return next(new ApiError(404, 'Company not found'));
  const obj = company.toObject();
  res.status(200).json(ApiResponse.success({
    ...obj,
    maxEmployees: obj.subscription?.maxEmployees || obj.planId?.maxEmployees || 50,
  }, 'Company updated successfully'));
});

// @desc    Assign or customize subscription plan for a company
// @route   POST /api/v1/companies/:id/assign-plan
// @access  Super Admin
export const assignPlanToCompany = asyncHandler(async (req, res, next) => {
  const {
    planId,
    billingModel,
    price,
    pricePerUser,
    maxEmployees,
    startDate,
    endDate,
    features,
    amountPaid,
    paymentMethod,
    autoRenew
  } = req.body;

  const company = await Company.findById(req.params.id);
  if (!company) return next(new ApiError(404, 'Company not found'));

  let selectedPlan = null;
  if (planId) {
    selectedPlan = await Plan.findById(planId);
  } else if (req.body.planCode || req.body.planName) {
    const lookup = (req.body.planCode || req.body.planName).trim();
    selectedPlan = await Plan.findOne({
      $or: [
        { code: lookup.toLowerCase() },
        { name: { $regex: new RegExp(`^${lookup.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } }
      ]
    });
  }

  const planName = selectedPlan ? selectedPlan.name : (req.body.planName || company.plan || 'Custom Plan');
  const finalBillingModel = billingModel || (selectedPlan ? selectedPlan.billingModel : company.billingModel);
  const finalPrice = price !== undefined ? price : (selectedPlan ? selectedPlan.price : 0);
  const finalMaxEmployees = maxEmployees !== undefined ? maxEmployees : (selectedPlan ? selectedPlan.maxEmployees : 20);

  company.plan = planName;
  if (selectedPlan) company.planId = selectedPlan._id;
  company.billingModel = finalBillingModel;

  if (features) {
    company.features = { ...company.features.toObject(), ...features };
  } else if (selectedPlan) {
    company.features = { ...company.features.toObject(), ...selectedPlan.features };
  }

  const start = startDate ? new Date(startDate) : new Date();
  let end = endDate ? new Date(endDate) : null;
  if (!end && finalBillingModel !== 'one_time' && finalBillingModel !== 'free') {
    const isYearly = finalBillingModel === 'yearly' || finalBillingModel === 'per_user_yearly';
    end = new Date(start.getTime() + (isYearly ? 365 : 30) * 24 * 60 * 60 * 1000);
  }

  company.subscription = {
    planName,
    billingModel: finalBillingModel,
    billingCycle: finalBillingModel.includes('yearly') ? 'yearly' : finalBillingModel === 'one_time' ? 'one_time' : 'monthly',
    price: finalPrice,
    pricePerUser: pricePerUser !== undefined ? pricePerUser : (finalBillingModel.startsWith('per_user') ? finalPrice : 0),
    maxEmployees: finalMaxEmployees,
    startDate: start,
    endDate: end,
    amountPaid: amountPaid !== undefined ? amountPaid : finalPrice,
    billingStatus: 'active',
    autoRenew: autoRenew !== undefined ? autoRenew : true,
    paymentMethod: paymentMethod || 'Bank Transfer'
  };

  await company.save();

  await AuditLog.log({
    companyId: company._id,
    actor: req.user?._id,
    actorName: `${req.user?.firstName || ''} ${req.user?.lastName || ''}`.trim() || 'Super Admin',
    actorRole: req.user?.role || 'super_admin',
    action: 'PLAN_ASSIGNED',
    module: 'subscription',
    targetDescription: `Assigned "${planName}" (${finalMaxEmployees} seats) to ${company.name}`,
    ipAddress: req.ip || '',
  }).catch(() => {});

  res.status(200).json(ApiResponse.success(company, `Subscription plan '${planName}' assigned to ${company.name}`));
});

// @desc    Get current company's subscription details (reflected to HR/Admin)
// @route   GET /api/v1/companies/my/subscription
// @access  Admin, HR
export const getMySubscription = asyncHandler(async (req, res, next) => {
  const companyId = req.companyId;
  if (!companyId) return next(new ApiError(400, 'Company context missing'));

  const company = await Company.findById(companyId).populate('planId');
  if (!company) return next(new ApiError(404, 'Company not found'));

  const [activeEmployeeCount, availablePlans] = await Promise.all([
    User.countDocuments({ companyId, isActive: true, role: { $ne: ROLES.SUPER_ADMIN } }),
    Plan.find({ isActive: true }).sort({ sortOrder: 1, price: 1 })
  ]);

  // Calculate days remaining
  let daysRemaining = null;
  let isExpired = false;
  if (company.subscription?.endDate) {
    const diff = new Date(company.subscription.endDate) - new Date();
    daysRemaining = Math.ceil(diff / (1000 * 60 * 60 * 24));
    isExpired = daysRemaining < 0;
  }

  const maxEmployees = company.subscription?.maxEmployees || 10;
  const seatUsagePercent = maxEmployees > 0 ? Math.min(100, Math.round((activeEmployeeCount / maxEmployees) * 100)) : 100;

  res.status(200).json(ApiResponse.success({
    company: {
      _id: company._id,
      name: company.name,
      email: company.email,
      logo: company.logo,
      status: company.status
    },
    subscription: company.subscription,
    plan: company.planId || { name: company.plan, billingModel: company.billingModel },
    features: company.features,
    usage: {
      activeEmployees: activeEmployeeCount,
      maxEmployees,
      availableSeats: Math.max(0, maxEmployees - activeEmployeeCount),
      seatUsagePercent,
      isNearLimit: maxEmployees > 0 && (activeEmployeeCount / maxEmployees) >= 0.85
    },
    validity: {
      daysRemaining,
      isExpired,
      isOneTime: company.subscription?.billingModel === 'one_time' || company.subscription?.billingCycle === 'one_time'
    },
    availableUpgradePlans: availablePlans
  }));
});

// @desc    Toggle company status (activate/deactivate)
// @route   PATCH /api/v1/companies/:id/status
// @access  Super Admin
export const toggleCompanyStatus = asyncHandler(async (req, res, next) => {
  const company = await Company.findById(req.params.id);
  if (!company) return next(new ApiError(404, 'Company not found'));
  company.status = company.status === 'active' ? 'inactive' : 'active';
  company.isActive = company.status === 'active';
  await company.save();

  await AuditLog.log({
    companyId: company._id,
    actor: req.user?._id,
    actorName: `${req.user?.firstName || ''} ${req.user?.lastName || ''}`.trim() || 'Super Admin',
    actorRole: req.user?.role || 'super_admin',
    action: company.status === 'active' ? 'COMPANY_ACTIVATED' : 'COMPANY_SUSPENDED',
    module: 'company',
    targetDescription: `${company.name} status set to ${company.status}`,
    ipAddress: req.ip || '',
  }).catch(() => {});

  res.status(200).json(ApiResponse.success(company, `Company ${company.status}`));
});

// @desc    Delete company
// @route   DELETE /api/v1/companies/:id
// @access  Super Admin
export const deleteCompany = asyncHandler(async (req, res, next) => {
  const company = await Company.findById(req.params.id);
  if (!company) return next(new ApiError(404, 'Company not found'));
  await Company.findByIdAndDelete(req.params.id);

  await AuditLog.log({
    companyId: null,
    actor: req.user?._id,
    actorName: `${req.user?.firstName || ''} ${req.user?.lastName || ''}`.trim() || 'Super Admin',
    actorRole: req.user?.role || 'super_admin',
    action: 'COMPANY_DELETED',
    module: 'company',
    targetDescription: `Deleted tenant "${company.name}"`,
    ipAddress: req.ip || '',
  }).catch(() => {});

  res.status(200).json(ApiResponse.success(null, 'Company deleted'));
});

// @desc    Create first admin for a company
// @route   POST /api/v1/companies/:id/admin
// @access  Super Admin
export const createCompanyAdmin = asyncHandler(async (req, res, next) => {
  const company = await Company.findById(req.params.id);
  if (!company) return next(new ApiError(404, 'Company not found'));

  const { firstName, lastName, email, password, role = ROLES.ADMIN } = req.body;
  if (!firstName || !email || !password) return next(new ApiError(400, 'firstName, email, and password are required'));

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) return next(new ApiError(409, 'Email already exists'));

  const count = await User.countDocuments({ companyId: company._id });
  const employeeId = `${company.slug.toUpperCase().slice(0, 4)}-${(count + 1).toString().padStart(4, '0')}`;

  const user = await User.create({
    firstName,
    lastName: lastName || '',
    email: email.toLowerCase(),
    password,
    role: [ROLES.ADMIN, ROLES.HR].includes(role) ? role : ROLES.ADMIN,
    companyId: company._id,
    employeeId,
    designation: role === ROLES.HR ? 'HR Manager' : 'System Administrator',
    isActive: true
  });

  const userData = user.toObject();
  delete userData.password;
  res.status(201).json(ApiResponse.success(userData, `${role} user created for ${company.name}`, 201));
});
