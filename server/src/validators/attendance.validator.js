import Joi from 'joi';

export const checkInSchema = Joi.object({
  workMode: Joi.string().valid('office', 'wfh', 'remote', 'work_from_home', 'hybrid').allow('', null),
  isWFH: Joi.boolean(),
  selfieImage: Joi.string().allow('', null),
  location: Joi.object({
    latitude: Joi.number().allow(null),
    longitude: Joi.number().allow(null),
    address: Joi.string().allow('', null),
    distanceMeters: Joi.number().allow(null),
    isWithinRadius: Joi.boolean().allow(null),
  }).allow(null),
  notes: Joi.string().allow('', null)
});

export const checkOutSchema = Joi.object({
  selfieImage: Joi.string().allow('', null),
  location: Joi.object({
    latitude: Joi.number().allow(null),
    longitude: Joi.number().allow(null),
    address: Joi.string().allow('', null),
    distanceMeters: Joi.number().allow(null),
    isWithinRadius: Joi.boolean().allow(null),
  }).allow(null),
  notes: Joi.string().allow('', null)
});

export const attendanceConfigSchema = Joi.object({
  companyId: Joi.string().allow('', null),
  simpleCheckInOut: Joi.boolean(),
  liveImage: Joi.boolean(),
  location: Joi.boolean(),
  locationMatching: Joi.boolean(),
  wfhRequiresHomeLocation: Joi.boolean(),
  workStartTime: Joi.string().allow('', null),
  workEndTime: Joi.string().allow('', null),
  lateGracePeriodMinutes: Joi.number().min(0).max(180),
  officeLocation: Joi.object({
    latitude: Joi.number().required(),
    longitude: Joi.number().required(),
    address: Joi.string().allow('', null),
    radiusMeters: Joi.number().min(10).max(50000).required()
  })
}).unknown(true);

export const querySchema = Joi.object({
  startDate: Joi.date(),
  endDate: Joi.date(),
  userId: Joi.string(),
  status: Joi.string(),
  page: Joi.number().min(1),
  limit: Joi.number().min(1)
});
