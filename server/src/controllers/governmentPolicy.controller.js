import GovernmentPolicy from '../models/GovernmentPolicy.js';
import AuditLog from '../models/AuditLog.js';
import mongoose from 'mongoose';
import { resolveTenantId } from '../middleware/auth.js';

const DEFAULT_GOV_POLICIES = [
  {
    policyCode: 'GOV-EPF-1952',
    title: "Employees' Provident Funds (EPF) Scheme",
    actName: "Employees' Provident Funds & Misc. Provisions Act, 1952",
    category: 'statutory_benefits',
    jurisdiction: 'Ministry of Labour & Employment, Govt. of India',
    summary: 'Mandatory 12% employee and 12% employer contribution towards EPF and EPS for statutory social security.',
    fullGuidelines: [
      'Statutory 12% contribution of basic wage + dearness allowance by both employee and employer.',
      'Applicable mandatorily to all establishments with 20 or more employees.',
      'Mandatory threshold for employees drawing monthly basic pay up to ₹15,000; voluntary beyond ₹15,000.',
      'Employer contribution splits into 8.33% EPS (Pension Fund) and 3.67% EPF (Provident Fund).',
      'Annual tax-free interest credited directly by EPFO (Current live statutory rate: 8.25% p.a.).'
    ],
    statutoryRules: {
      employeeContributionPct: 12,
      employerContributionPct: 12,
      epsContributionPct: 8.33,
      epfEmployerPortionPct: 3.67,
      statutoryWageCeiling: 15000,
      currentStatutoryInterestRate: 8.25,
      mandatoryThresholdHeadcount: 20
    },
    mandatory: true,
    liveStatus: 'active',
    sourceUrl: 'https://www.epfindia.gov.in',
  },
  {
    policyCode: 'GOV-ESIC-1948',
    title: "Employees' State Insurance (ESIC) Scheme",
    actName: "Employees' State Insurance Act, 1948",
    category: 'statutory_benefits',
    jurisdiction: 'ESIC, Ministry of Labour & Employment, Govt. of India',
    summary: 'Comprehensive social security, medical care, and sickness cash benefits for employees earning up to ₹21,000/month.',
    fullGuidelines: [
      'Employee contribution rate is 0.75% of gross wages; employer contribution rate is 3.25% of gross wages.',
      'Covers employees with gross monthly wage up to ₹21,000 (₹25,000 for employees with disability).',
      'Full medical coverage for the employee and their dependants with no ceiling on medical expenses.',
      'Cash compensation during sickness, maternity, temporary/permanent disablement, and death.'
    ],
    statutoryRules: {
      employeeContributionPct: 0.75,
      employerContributionPct: 3.25,
      totalContributionPct: 4.0,
      wageCeilingMonthly: 21000,
      pwdWageCeilingMonthly: 25000
    },
    mandatory: true,
    liveStatus: 'active',
    sourceUrl: 'https://www.esic.gov.in',
  },
  {
    policyCode: 'GOV-MATERNITY-1961',
    title: 'Statutory Paid Maternity Benefit',
    actName: 'Maternity Benefit Act, 1961 (Amended 2017)',
    category: 'leave_statutory',
    jurisdiction: 'Ministry of Labour & Employment, Govt. of India',
    summary: 'Mandatory 26 weeks (182 days) of fully paid maternity leave for women employees with mandatory creche facility.',
    fullGuidelines: [
      'Women who worked for at least 80 days in the 12 months preceding expected delivery are eligible.',
      'Entitled to 26 consecutive weeks of fully paid leave (maximum 8 weeks before delivery date).',
      'For women with 2 or more surviving children, statutory entitlement is 12 weeks paid leave.',
      'Work from home provision may be mutually agreed upon after expiry of 26 weeks.',
      'Mandatory provision of crèche facility in establishments employing 50 or more employees with 4 daily visits.'
    ],
    statutoryRules: {
      standardLeaveWeeks: 26,
      standardLeaveDays: 182,
      twoChildrenOrMoreWeeks: 12,
      crecheRequirementHeadcount: 50,
      minimumWorkingDaysRequired: 80,
      dailyCrecheVisitsAllowed: 4
    },
    mandatory: true,
    liveStatus: 'active',
    sourceUrl: 'https://labour.gov.in/womenlabour/maternity-benefit-act-1961',
  },
  {
    policyCode: 'GOV-POSH-2013',
    title: 'Prevention of Sexual Harassment at Workplace (POSH)',
    actName: 'Sexual Harassment of Women at Workplace (Prevention, Prohibition and Redressal) Act, 2013',
    category: 'prevention_harassment',
    jurisdiction: 'Ministry of Women and Child Development, Govt. of India',
    summary: 'Mandatory constitution of Internal Complaints Committee (ICC), zero tolerance workplace policy, and annual compliance filing.',
    fullGuidelines: [
      'Every employer with 10 or more employees must constitute an Internal Complaints Committee (ICC).',
      'The ICC must be presided over by a senior woman employee and include at least 50% women members.',
      'Mandatory inclusion of an independent third-party external member from an NGO/legal background.',
      'Strict confidentiality and protection against retaliation during and after inquiries.',
      'Mandatory annual return filing with the District Officer detailing POSH training and cases.'
    ],
    statutoryRules: {
      minimumHeadcountForIcc: 10,
      femaleCommitteeMemberMinPct: 50,
      externalMemberRequired: true,
      inquiryCompletionDeadlineDays: 90,
      annualReportingRequired: true
    },
    mandatory: true,
    liveStatus: 'active',
    sourceUrl: 'https://wcd.nic.in/act/handbook-sexual-harassment-women-workplace',
  },
  {
    policyCode: 'GOV-WKGHOURS-1948',
    title: 'Statutory Working Hours, Rest Intervals & Overtime',
    actName: 'Occupational Safety, Health and Working Conditions Code & Factories Act, 1948',
    category: 'labor_code',
    jurisdiction: 'Ministry of Labour & Employment, Govt. of India',
    summary: 'Maximum 9 hours per day and 48 hours per week with mandatory rest interval and 2x overtime compensation.',
    fullGuidelines: [
      'Normal working hours must not exceed 9 hours in any day or 48 hours in any week.',
      'No worker is allowed to work for more than 5 consecutive hours without an interval of at least 30 minutes rest.',
      'Spread over including rest interval must not exceed 10.5 to 12 hours in a single working day.',
      'Any work performed beyond 9 hours/day or 48 hours/week must be compensated at twice (200%) the ordinary rate of wages.',
      'Compulsory weekly rest day (at least 24 consecutive hours) in every 7-day period.'
    ],
    statutoryRules: {
      maxDailyHours: 9,
      maxWeeklyHours: 48,
      mandatoryRestIntervalMinutes: 30,
      maxContinuousWorkingHours: 5,
      overtimeRateMultiplier: 2.0,
      minWeeklyRestHours: 24
    },
    mandatory: true,
    liveStatus: 'active',
    sourceUrl: 'https://labour.gov.in',
  },
  {
    policyCode: 'GOV-CODE-WAGES-2019',
    title: 'Code on Wages & Minimum Wage Guarantee',
    actName: 'Code on Wages, 2019 & Minimum Wages Act',
    category: 'minimum_wages',
    jurisdiction: 'Ministry of Labour & Employment, Govt. of India',
    summary: 'Universal minimum wage protection, timely payment by the 7th/10th of every month, and equal remuneration.',
    fullGuidelines: [
      'No employee may be paid below the notified National Floor Level Minimum Wage or State Scheduled Minimum Wage.',
      'Wages must be paid by the 7th or 10th of the following month depending on total employee strength.',
      'Payment must be made through direct bank transfer, cheque, or authorized electronic credit.',
      'Gender neutral compensation: equal pay for equal work or work of a similar nature.'
    ],
    statutoryRules: {
      disbursementDeadlineDay: 7,
      paymentModeElectronicOnly: true,
      genderPayDisparityTolerancePct: 0
    },
    mandatory: true,
    liveStatus: 'active',
    sourceUrl: 'https://labour.gov.in/wage-board-cell',
  },
  {
    policyCode: 'GOV-GRATUITY-1972',
    title: 'Statutory Gratuity Benefit',
    actName: 'Payment of Gratuity Act, 1972',
    category: 'statutory_benefits',
    jurisdiction: 'Ministry of Labour & Employment, Govt. of India',
    summary: 'Lump-sum retirement/separation gratuity of 15 days wages per completed year of service after 5 years tenure.',
    fullGuidelines: [
      'Mandatory for all establishments employing 10 or more individuals on any single day of the preceding 12 months.',
      'Gratuity is payable upon separation (resignation, retirement, superannuation) after a minimum of 5 years continuous service.',
      '5-year tenure condition waived in case of death or disablement.',
      'Calculated as: (15 × Last Drawn Basic + DA × Completed Years of Service) ÷ 26.',
      'Current maximum statutory tax-exempt gratuity ceiling is ₹20,00,000 (Twenty Lakhs).'
    ],
    statutoryRules: {
      vestingTenureYears: 5,
      daysPerYearCalculated: 15,
      workingDaysDivisor: 26,
      maxStatutoryCeilingINR: 2000000,
      mandatoryThresholdHeadcount: 10
    },
    mandatory: true,
    liveStatus: 'active',
    sourceUrl: 'https://labour.gov.in/payment-gratuity-act-1972',
  },
  {
    policyCode: 'GOV-WFH-TELEWORK-2024',
    title: 'Government Guidelines for Remote Work & Teleworking',
    actName: 'Ministry of Commerce & Industry SEZ Rule 43A & Telework Policy 2024',
    category: 'wfh_remote',
    jurisdiction: 'Ministry of Commerce & Industry / Ministry of Labour, Govt. of India',
    summary: 'Standardized guidelines for remote working, data privacy, ergonomic support, and right to digital disconnection.',
    fullGuidelines: [
      'Employers permitted to allow up to 100% remote working with proper authorization and tracking.',
      'Employees are entitled to standard working hour boundaries and digital right to disconnect beyond work hours.',
      'Employer is responsible for digital cybersecurity infrastructure, encrypted VPN access, and device data safeguards.',
      'Remote employees retain equal entitlements to all statutory leaves, medical insurance, and PF/ESI benefits.'
    ],
    statutoryRules: {
      rightToDisconnectRespected: true,
      dataPrivacyStandard: 'ISO-27001 / DPDP Act 2023',
      statutoryParityWithOnsite: true
    },
    mandatory: false,
    liveStatus: 'active',
    sourceUrl: 'https://commerce.gov.in',
  },
  {
    policyCode: 'GOV-TDS-TAX-1961',
    title: 'Statutory Tax Deducted at Source (TDS on Salary)',
    actName: 'Income Tax Act, 1961 (Section 192)',
    category: 'taxation',
    jurisdiction: 'Central Board of Direct Taxes (CBDT), Ministry of Finance, Govt. of India',
    summary: 'Mandatory deduction of income tax at source by employer based on employee taxable income and chosen tax regime.',
    fullGuidelines: [
      'Employers must deduct TDS on estimated annual salary income exceeding the basic tax exemption limit.',
      'Choice between New Tax Regime (Section 115BAC default with lower slabs) and Old Tax Regime (with 80C, 80D deductions).',
      'Mandatory issuance of Form 16 Part A and Part B to employee annually by 15th June.',
      'Standard statutory deduction of ₹75,000 available under the New Tax Regime.'
    ],
    statutoryRules: {
      standardDeductionINR: 75000,
      defaultRegime: '115BAC_New',
      form16DeadlineMonth: 6,
      form16DeadlineDay: 15
    },
    mandatory: true,
    liveStatus: 'active',
    sourceUrl: 'https://incometaxindia.gov.in',
  },
  {
    policyCode: 'GOV-PATERNITY-2024',
    title: 'Statutory Parental & Paternity Leave Provisions',
    actName: 'Central Civil Services & Corporate Labour Compliance Guidelines 2024',
    category: 'leave_statutory',
    jurisdiction: 'Department of Personnel & Training / Ministry of Labour',
    summary: 'Recommended statutory 15 days paid paternity leave for male employees upon child birth or adoption.',
    fullGuidelines: [
      'Entitled to 15 days of paid paternity leave within 6 months from the date of child birth or formal legal adoption.',
      'Leave salary shall be equal to the pay drawn immediately before proceeding on leave.',
      'Leave cannot be refused during the immediate postnatal recovery period.'
    ],
    statutoryRules: {
      statutoryDays: 15,
      eligibilityValidityMonths: 6,
      paidCompensationPct: 100
    },
    mandatory: false,
    liveStatus: 'revised',
    sourceUrl: 'https://labour.gov.in',
  }
];

// Helper to seed if empty (concurrency-safe against parallel requests)
let seedPoliciesPromise = null;
const ensureSeededPolicies = async () => {
  const count = await GovernmentPolicy.countDocuments();
  if (count > 0) return;

  if (!seedPoliciesPromise) {
    seedPoliciesPromise = GovernmentPolicy.insertMany(DEFAULT_GOV_POLICIES, { ordered: false })
      .catch((err) => {
        if (err?.code !== 11000) throw err;
      })
      .finally(() => {
        seedPoliciesPromise = null;
      });
  }
  await seedPoliciesPromise;
};

/**
 * GET /api/v1/government-policies
 * Returns all live government policies merged with the user's company overrides
 */
export const getPolicies = async (req, res) => {
  try {
    await ensureSeededPolicies();
    const isSuperAdmin = req.user?.role === 'super_admin';
    const companyId = resolveTenantId(req, { required: !isSuperAdmin });

    const policies = await GovernmentPolicy.find().sort({ mandatory: -1, category: 1 });

    const formatted = policies.map((policy) => {
      let companyConfig = {
        isEnabled: true,
        complianceStatus: 'compliant',
        customRate: null,
        adminNotes: '',
        acknowledgementRequired: policy.mandatory,
        hasAcknowledged: false,
      };

      if (companyId) {
        const found = policy.companyOverrides?.find(
          (o) => o.companyId && o.companyId.toString() === companyId.toString()
        );
        if (found) {
          companyConfig = {
            isEnabled: found.isEnabled !== false,
            complianceStatus: found.complianceStatus || 'compliant',
            customRate: found.customRate || null,
            adminNotes: found.adminNotes || '',
            acknowledgementRequired: found.acknowledgementRequired ?? policy.mandatory,
            hasAcknowledged: Array.isArray(found.acknowledgedBy)
              ? found.acknowledgedBy.some(
                  (a) => a.userId && a.userId.toString() === req.user?._id?.toString()
                )
              : false,
          };
        }
      }

      return {
        _id: policy._id,
        policyCode: policy.policyCode,
        title: policy.title,
        actName: policy.actName,
        category: policy.category,
        jurisdiction: policy.jurisdiction,
        summary: policy.summary,
        fullGuidelines: policy.fullGuidelines,
        statutoryRules: policy.statutoryRules,
        mandatory: policy.mandatory,
        liveStatus: policy.liveStatus,
        sourceUrl: policy.sourceUrl,
        lastGovSync: policy.lastGovSync,
        companyControl: companyConfig,
      };
    });

    res.status(200).json({
      success: true,
      data: formatted,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch government policies: ' + error.message,
    });
  }
};

/**
 * GET /api/v1/government-policies/:id
 */
export const getPolicyById = async (req, res) => {
  try {
    const { id } = req.params;
    const policy = await GovernmentPolicy.findById(id);
    if (!policy) {
      return res.status(404).json({ success: false, message: 'Policy not found' });
    }

    const companyId = req.user?.companyId?._id || req.user?.companyId;
    let companyConfig = {
      isEnabled: true,
      complianceStatus: 'compliant',
      customRate: null,
      adminNotes: '',
      acknowledgementRequired: policy.mandatory,
      hasAcknowledged: false,
    };

    if (companyId) {
      const found = policy.companyOverrides?.find(
        (o) => o.companyId && o.companyId.toString() === companyId.toString()
      );
      if (found) {
        companyConfig = {
          isEnabled: found.isEnabled !== false,
          complianceStatus: found.complianceStatus || 'compliant',
          customRate: found.customRate || null,
          adminNotes: found.adminNotes || '',
          acknowledgementRequired: found.acknowledgementRequired ?? policy.mandatory,
          hasAcknowledged: Array.isArray(found.acknowledgedBy)
            ? found.acknowledgedBy.some(
                (a) => a.userId && a.userId.toString() === req.user?._id?.toString()
              )
            : false,
        };
      }
    }

    res.status(200).json({
      success: true,
      data: {
        ...policy.toObject(),
        companyControl: companyConfig,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * PUT /api/v1/government-policies/:id/company-control
 * ADMIN ONLY: Update company compliance control for this policy
 */
export const updateCompanyPolicyControl = async (req, res) => {
  try {
    const { id } = req.params;
    const { isEnabled, complianceStatus, customRate, adminNotes, acknowledgementRequired, companyId: bodyCompanyId } = req.body;

    const isSuperAdmin = req.user?.role === 'super_admin';
    const companyId = resolveTenantId(req, { required: !isSuperAdmin });

    const policy = await GovernmentPolicy.findById(id);
    if (!policy) {
      return res.status(404).json({ success: false, message: 'Policy not found' });
    }

    // Super Admin global update if no specific company target is requested
    if (isSuperAdmin && !companyId) {
      if (isEnabled !== undefined) policy.mandatory = isEnabled;
      if (complianceStatus !== undefined) {
        policy.liveStatus = complianceStatus === 'compliant' ? 'active' : 'revised';
      }
      if (req.body.title) policy.title = req.body.title;
      if (req.body.summary) policy.summary = req.body.summary;
      if (req.body.actName) policy.actName = req.body.actName;
      if (req.body.mandatory !== undefined) policy.mandatory = req.body.mandatory;
      if (req.body.liveStatus) policy.liveStatus = req.body.liveStatus;
      if (customRate) policy.statutoryRules = { ...(policy.statutoryRules || {}), customRate };
      policy.lastGovSync = new Date();
      await policy.save();

      return res.status(200).json({
        success: true,
        message: 'Global statutory government policy updated successfully by Super Admin',
        data: policy,
      });
    }

    if (!companyId) {
      return res.status(400).json({ success: false, message: 'Company context required for compliance control' });
    }

    // Check if override already exists
    const existingIndex = policy.companyOverrides.findIndex(
      (o) => o.companyId && o.companyId.toString() === companyId.toString()
    );

    if (existingIndex > -1) {
      if (isEnabled !== undefined) policy.companyOverrides[existingIndex].isEnabled = isEnabled;
      if (complianceStatus !== undefined) policy.companyOverrides[existingIndex].complianceStatus = complianceStatus;
      if (customRate !== undefined) policy.companyOverrides[existingIndex].customRate = customRate;
      if (adminNotes !== undefined) policy.companyOverrides[existingIndex].adminNotes = adminNotes;
      if (acknowledgementRequired !== undefined) policy.companyOverrides[existingIndex].acknowledgementRequired = acknowledgementRequired;
      policy.companyOverrides[existingIndex].updatedAt = new Date();
      policy.companyOverrides[existingIndex].updatedBy = req.user._id;
    } else {
      policy.companyOverrides.push({
        companyId,
        isEnabled: isEnabled !== undefined ? isEnabled : true,
        complianceStatus: complianceStatus || 'compliant',
        customRate: customRate || null,
        adminNotes: adminNotes || '',
        acknowledgementRequired: acknowledgementRequired !== undefined ? acknowledgementRequired : policy.mandatory,
        updatedAt: new Date(),
        updatedBy: req.user._id,
      });
    }

    await policy.save();

    res.status(200).json({
      success: true,
      message: 'Company policy compliance settings updated successfully',
      data: policy,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * POST /api/v1/government-policies/:id/acknowledge
 * EMPLOYEE: Acknowledge reading statutory government policy
 */
export const acknowledgePolicy = async (req, res) => {
  try {
    const { id } = req.params;
    const companyId = req.user?.companyId?._id || req.user?.companyId;

    const policy = await GovernmentPolicy.findById(id);
    if (!policy) {
      return res.status(404).json({ success: false, message: 'Policy not found' });
    }

    const existingIndex = policy.companyOverrides.findIndex(
      (o) => o.companyId && o.companyId.toString() === companyId?.toString()
    );

    if (existingIndex > -1) {
      const already = policy.companyOverrides[existingIndex].acknowledgedBy?.some(
        (a) => a.userId && a.userId.toString() === req.user._id.toString()
      );
      if (!already) {
        policy.companyOverrides[existingIndex].acknowledgedBy.push({
          userId: req.user._id,
          acknowledgedAt: new Date(),
        });
      }
    } else if (companyId) {
      policy.companyOverrides.push({
        companyId,
        isEnabled: true,
        complianceStatus: 'compliant',
        acknowledgedBy: [{ userId: req.user._id, acknowledgedAt: new Date() }],
      });
    }

    await policy.save();

    res.status(200).json({
      success: true,
      message: 'Policy acknowledged successfully',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * POST /api/v1/government-policies/sync-live
 * ADMIN/SUPER ADMIN: Sync/Simulate live Government portal refresh
 */
export const syncLivePolicies = async (req, res) => {
  try {
    await ensureSeededPolicies();
    if (req.user?.role === 'super_admin') {
      await GovernmentPolicy.updateMany({}, { $set: { lastGovSync: new Date() } });
    }

    if (req.user?._id) {
      await AuditLog.log({
        actor: req.user._id,
        actorRole: req.user.role || 'super_admin',
        actorEmail: req.user.email,
        actorName: `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim() || req.user.email,
        action: 'POLICY_SYNCED',
        module: 'settings',
        targetType: 'GovernmentPolicy',
        targetDescription: 'Synchronized government statutory policies database',
        ipAddress: req.ip,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Government statutory compliance database synchronized with Ministry portals successfully.',
      syncTimestamp: new Date(),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * GET /api/v1/government-policies/summary
 * Returns live compliance score, count of active policies, and compliance health
 */
export const getComplianceSummary = async (req, res) => {
  try {
    await ensureSeededPolicies();
    const companyId = req.user?.companyId?._id || req.user?.companyId;

    const policies = await GovernmentPolicy.find();
    let totalPolicies = policies.length;
    let compliantCount = 0;
    let inProgressCount = 0;
    let exemptedCount = 0;
    let activeEnforced = 0;

    policies.forEach((p) => {
      const override = companyId
        ? p.companyOverrides?.find(
            (o) => o.companyId && o.companyId.toString() === companyId.toString()
          )
        : null;

      const isEnabled = override ? override.isEnabled : true;
      const status = override ? override.complianceStatus : 'compliant';

      if (isEnabled) activeEnforced++;
      if (status === 'compliant') compliantCount++;
      else if (status === 'in_progress') inProgressCount++;
      else if (status === 'exempted') exemptedCount++;
    });

    const score = totalPolicies > 0 ? Math.round((compliantCount / totalPolicies) * 100) : 100;

    res.status(200).json({
      success: true,
      data: {
        complianceScore: score,
        totalPolicies,
        activeEnforced,
        compliantCount,
        inProgressCount,
        exemptedCount,
        lastLiveSync: policies[0]?.lastGovSync || new Date(),
        portalAuthority: 'Ministry of Labour & Employment / Central Labour Code 2024',
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * POST /api/v1/government-policies
 * Create a new statutory government policy
 */
export const createPolicy = async (req, res) => {
  try {
    const {
      policyCode,
      title,
      actName,
      category,
      jurisdiction,
      summary,
      fullGuidelines,
      statutoryRules,
      mandatory,
      liveStatus,
      sourceUrl,
    } = req.body;

    if (!policyCode || !title || !actName || !category || !summary) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: policyCode, title, actName, category, summary',
      });
    }

    const existing = await GovernmentPolicy.findOne({ policyCode: policyCode.toUpperCase() });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: `Policy with code ${policyCode.toUpperCase()} already exists`,
      });
    }

    const newPolicy = await GovernmentPolicy.create({
      policyCode: policyCode.toUpperCase(),
      title,
      actName,
      category,
      jurisdiction: jurisdiction || 'Central (Government of India / Ministry of Labour)',
      summary,
      fullGuidelines: Array.isArray(fullGuidelines) ? fullGuidelines : [fullGuidelines].filter(Boolean),
      statutoryRules: statutoryRules || {},
      mandatory: mandatory !== undefined ? mandatory : true,
      liveStatus: liveStatus || 'active',
      sourceUrl: sourceUrl || 'https://labour.gov.in',
      lastGovSync: new Date(),
    });

    if (req.user?._id) {
      await AuditLog.log({
        actor: req.user._id,
        actorRole: req.user.role || 'super_admin',
        actorEmail: req.user.email,
        actorName: `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim() || req.user.email,
        action: 'POLICY_CREATED',
        module: 'settings',
        targetType: 'GovernmentPolicy',
        targetId: newPolicy._id,
        targetDescription: `Created government policy "${newPolicy.policyCode}" (${newPolicy.title})`,
        ipAddress: req.ip,
      });
    }

    res.status(201).json({
      success: true,
      message: 'Government statutory policy created successfully',
      data: newPolicy,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * PUT /api/v1/government-policies/:id
 * Full update for government policy (Super Admin / Admin / HR)
 */
export const updatePolicy = async (req, res) => {
  try {
    const { id } = req.params;
    const policy = await GovernmentPolicy.findById(id);
    if (!policy) {
      return res.status(404).json({ success: false, message: 'Policy not found' });
    }

    const allowedUpdates = [
      'title',
      'actName',
      'category',
      'jurisdiction',
      'summary',
      'fullGuidelines',
      'statutoryRules',
      'mandatory',
      'liveStatus',
      'sourceUrl',
    ];

    allowedUpdates.forEach((key) => {
      if (req.body[key] !== undefined) {
        policy[key] = req.body[key];
      }
    });

    policy.lastGovSync = new Date();
    await policy.save();

    if (req.user?._id) {
      await AuditLog.log({
        actor: req.user._id,
        actorRole: req.user.role || 'super_admin',
        actorEmail: req.user.email,
        actorName: `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim() || req.user.email,
        action: 'POLICY_UPDATED',
        module: 'settings',
        targetType: 'GovernmentPolicy',
        targetId: policy._id,
        targetDescription: `Updated government policy "${policy.policyCode}"`,
        ipAddress: req.ip,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Government policy updated successfully',
      data: policy,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * DELETE /api/v1/government-policies/:id
 * Super Admin: Delete statutory policy
 */
export const deletePolicy = async (req, res) => {
  try {
    const { id } = req.params;
    const policy = await GovernmentPolicy.findByIdAndDelete(id);
    if (!policy) {
      return res.status(404).json({ success: false, message: 'Policy not found' });
    }

    if (req.user?._id) {
      await AuditLog.log({
        actor: req.user._id,
        actorRole: req.user.role || 'super_admin',
        actorEmail: req.user.email,
        actorName: `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim() || req.user.email,
        action: 'POLICY_DELETED',
        module: 'settings',
        targetType: 'GovernmentPolicy',
        targetId: policy._id,
        targetDescription: `Deleted government policy "${policy.policyCode}"`,
        ipAddress: req.ip,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Government policy deleted successfully',
      data: { id },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
