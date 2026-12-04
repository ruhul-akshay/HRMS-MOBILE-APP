import Joi from 'joi';

export const createUserSchema = Joi.object({
  firstName: Joi.string().required(),
  lastName: Joi.string().required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).allow('', null),
  phone: Joi.string().allow('', null),
  role: Joi.string().valid('admin', 'hr', 'manager', 'employee').default('employee'),
  department: Joi.string().allow('', null),
  designation: Joi.string().allow('', null),
  reportingManager: Joi.string().allow('', null),
  reportingManagerName: Joi.string().allow('', null),
  companyId: Joi.string().allow('', null),
  employeeId: Joi.string().allow('', null),
  employmentType: Joi.string().allow('', null),
  dateOfJoining: Joi.date(),
  dateOfBirth: Joi.date(),
  gender: Joi.string().valid('male', 'female', 'other'),
  bloodGroup: Joi.string().allow('', null),
  maritalStatus: Joi.string().allow('', null),
  nationality: Joi.string().allow('', null),
  panNumber: Joi.string().allow('', null),
  aadhaarNumber: Joi.string().allow('', null),
  uanNumber: Joi.string().allow('', null),
  esiNumber: Joi.string().allow('', null),
  workLocation: Joi.string().allow('', null),
  shiftTiming: Joi.string().allow('', null),
  grade: Joi.string().allow('', null),
  experience: Joi.string().allow('', null),
  annualSalary: Joi.number().min(0).allow(null),
  address: Joi.object({
    street: Joi.string().allow(''), city: Joi.string().allow(''), state: Joi.string().allow(''), country: Joi.string().allow(''), zipCode: Joi.string().allow('')
  }),
  emergencyContact: Joi.object({
    name: Joi.string().allow(''), relationship: Joi.string().allow(''), phone: Joi.string().allow('')
  }),
  bankDetails: Joi.object({
    bankName: Joi.string().allow(''),
    accountNumber: Joi.string().allow(''),
    ifscCode: Joi.string().allow(''),
    accountHolderName: Joi.string().allow(''),
    branchName: Joi.string().allow('')
  }),
  salary: Joi.object({
    basic: Joi.number().min(0).allow(null),
    hra: Joi.number().min(0).allow(null),
    transport: Joi.number().min(0).allow(null),
    medical: Joi.number().min(0).allow(null),
    special: Joi.number().min(0).allow(null)
  })
}).unknown(true);

export const updateUserSchema = Joi.object({
  firstName: Joi.string(),
  lastName: Joi.string(),
  email: Joi.string().email(),
  password: Joi.string().min(6).allow(''),
  phone: Joi.string().allow(''),
  role: Joi.string().valid('admin', 'hr', 'manager', 'employee'),
  department: Joi.string().allow('', null),
  designation: Joi.string().allow(''),
  reportingManager: Joi.string().allow('', null),
  reportingManagerName: Joi.string().allow(''),
  employmentType: Joi.string().valid('Full Time', 'Part Time', 'Contract', 'Intern', 'Full-Time', 'Part-Time').allow(''),
  employeeStatus: Joi.string().valid('Active', 'Inactive', 'On Leave').allow(''),
  isActive: Joi.boolean(),
  annualSalary: Joi.number().min(0),
  gender: Joi.string().valid('male', 'female', 'other'),
  dateOfBirth: Joi.date(),
  dateOfJoining: Joi.date(),
  bloodGroup: Joi.string().allow('', null),
  maritalStatus: Joi.string().allow('', null),
  nationality: Joi.string().allow('', null),
  panNumber: Joi.string().allow('', null),
  aadhaarNumber: Joi.string().allow('', null),
  uanNumber: Joi.string().allow('', null),
  esiNumber: Joi.string().allow('', null),
  workLocation: Joi.string().allow('', null),
  shiftTiming: Joi.string().allow('', null),
  grade: Joi.string().allow('', null),
  experience: Joi.string().allow('', null),
  address: Joi.object({
    street: Joi.string().allow(''),
    city: Joi.string().allow(''),
    state: Joi.string().allow(''),
    country: Joi.string().allow(''),
    zipCode: Joi.string().allow(''),
  }),
  emergencyContact: Joi.object({
    name: Joi.string().allow(''),
    relationship: Joi.string().allow(''),
    phone: Joi.string().allow(''),
  }),
  bankDetails: Joi.object({
    bankName: Joi.string().allow(''),
    accountNumber: Joi.string().allow(''),
    ifscCode: Joi.string().allow(''),
    accountHolderName: Joi.string().allow(''),
    branchName: Joi.string().allow('')
  }),
  salary: Joi.object({
    basic: Joi.number().min(0).allow(null),
    hra: Joi.number().min(0).allow(null),
    transport: Joi.number().min(0).allow(null),
    medical: Joi.number().min(0).allow(null),
    special: Joi.number().min(0).allow(null)
  }),
  avatar: Joi.string().uri().allow(''),
}).unknown(true);

export const querySchema = Joi.object({
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1),
  search: Joi.string(),
  department: Joi.string(),
  role: Joi.string(),
  status: Joi.boolean(),
  reportingManager: Joi.string(),
  myTeam: Joi.string().allow('', 'true', 'false'),
}).unknown(true);

