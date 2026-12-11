import CompanyFeature from '../models/CompanyFeature.js';
import Feature from '../models/Feature.js';
import { ApiError } from '../utils/ApiError.js';
import { extractCompanyId } from './auth.js';

// In-memory cache: { 'companyId:featureKey': { enabled, ts } }
const featureCache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

export const invalidateFeatureCache = (companyId) => {
  const cid = extractCompanyId(companyId);
  const prefix = String(cid) + ':';
  for (const key of featureCache.keys()) {
    if (key.startsWith(prefix)) featureCache.delete(key);
  }
};

export const isFeatureEnabled = async (companyId, featureKey) => {
  const cid = extractCompanyId(companyId);
  // Super admin / no company context → always allow
  if (!cid || !featureKey) return true;

  const cacheKey = `${cid}:${featureKey}`;
  const cached = featureCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL) return cached.enabled;

  try {
    const feature = await Feature.findOne({ key: featureKey }).lean();
    if (feature?.isCritical) {
      featureCache.set(cacheKey, { enabled: true, ts: Date.now() });
      return true;
    }

    const override = await CompanyFeature.findOne({ companyId: cid, featureKey }).lean();
    const enabled = override ? override.isEnabled : (feature?.defaultEnabled ?? true);
    featureCache.set(cacheKey, { enabled, ts: Date.now() });
    return enabled;
  } catch (e) {
    console.error('[FeatureToggle] cache check error:', e.message);
    return true; // Fail open to avoid lockouts
  }
};

/**
 * Express middleware factory.
 * Usage: router.post('/leaves', protect, requireFeature('leave.apply'), applyLeave)
 */
export const requireFeature = (featureKey) => async (req, res, next) => {
  if (req.user?.role === 'super_admin') return next();

  const companyId = extractCompanyId(req.companyId || req.user?.companyId);
  const enabled = await isFeatureEnabled(companyId, featureKey);
  if (!enabled) {
    return next(new ApiError(403, `The "${featureKey}" feature is currently disabled for your organization. Contact your administrator.`));
  }
  next();
};
