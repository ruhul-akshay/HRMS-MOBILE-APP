import assert from 'assert';
import { checkInSchema, attendanceConfigSchema } from '../src/validators/attendance.validator.js';
import { WORK_MODES } from '../src/config/constants.js';

console.log('===============================================================');
console.log('   ATTENDANCE ENGINE: OFFICE, WFH & HYBRID LOGIC TEST SUITE    ');
console.log('===============================================================\n');

let passedCount = 0;
let failedCount = 0;

function runTest(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passedCount++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
    failedCount++;
  }
}

// 1. Haversine Distance Formula
function calculateDistanceMeters(lat1, lon1, lat2, lon2) {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return null;
  const R = 6371e3;
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

// 2. Normalization Function
function normalizeWorkMode(raw) {
  if (!raw) return 'office';
  const str = String(raw).toLowerCase();
  if (str.includes('hybrid')) return 'hybrid';
  if (str.includes('wfh') || str.includes('home') || str.includes('remote')) return 'wfh';
  return 'office';
}

// 3. Schedule Evaluator
function evaluateSchedule(user, dayName) {
  const assignedMode = normalizeWorkMode(user.workMode);
  const scheduledOfficeDays = user.hybridSchedule?.officeDays || ['Monday', 'Wednesday'];
  let isScheduledOfficeDay = true;
  let effectiveTodayMode = 'office';

  if (assignedMode === 'hybrid') {
    isScheduledOfficeDay = scheduledOfficeDays.includes(dayName);
    effectiveTodayMode = isScheduledOfficeDay ? 'office' : 'wfh';
  } else if (assignedMode === 'wfh') {
    isScheduledOfficeDay = false;
    effectiveTodayMode = 'wfh';
  } else {
    isScheduledOfficeDay = true;
    effectiveTodayMode = 'office';
  }

  return { assignedMode, effectiveTodayMode, isScheduledOfficeDay };
}

// 4. Geofence Check Simulator
function simulateGeofenceCheck({
  effectiveMode,
  userLocation,
  config,
  userHomeLocation,
}) {
  let targetType = 'office';
  let targetCoords = null;
  let allowedRadius = 200;

  if (effectiveMode === 'office') {
    if (!config.locationMatching) {
      return { allowed: true, reason: 'Geofencing not enforced by company' };
    }
    targetType = 'office';
    targetCoords = config.officeLocation;
    allowedRadius = config.officeLocation?.radiusMeters || 200;

    if (!userLocation?.latitude || !userLocation?.longitude) {
      return { allowed: false, error: 'GPS location required for office check-in' };
    }
    const dist = calculateDistanceMeters(
      userLocation.latitude,
      userLocation.longitude,
      targetCoords.latitude,
      targetCoords.longitude
    );
    if (dist > allowedRadius) {
      return {
        allowed: false,
        error: `Outside office geofence (${dist}m away, permitted: ${allowedRadius}m)`,
        distanceMeters: dist,
      };
    }
    return { allowed: true, targetType, distanceMeters: dist };
  } else {
    // WFH Mode
    targetType = 'home';
    if (!config.wfhRequiresHomeLocation) {
      return { allowed: true, targetType: 'unrestricted' };
    }

    if (!userHomeLocation?.latitude || !userHomeLocation?.longitude) {
      return { allowed: false, error: 'No home location registered. Please register your WFH address.' };
    }
    if (!userHomeLocation.isApproved) {
      return { allowed: false, error: 'WFH home location is awaiting HR verification.' };
    }

    allowedRadius = userHomeLocation.radiusMeters || 200;
    if (!userLocation?.latitude || !userLocation?.longitude) {
      return { allowed: false, error: 'GPS location required for WFH check-in' };
    }
    const dist = calculateDistanceMeters(
      userLocation.latitude,
      userLocation.longitude,
      userHomeLocation.latitude,
      userHomeLocation.longitude
    );
    if (dist > allowedRadius) {
      return {
        allowed: false,
        error: `Outside approved home radius (${dist}m away, permitted: ${allowedRadius}m)`,
        distanceMeters: dist,
      };
    }
    return { allowed: true, targetType, distanceMeters: dist };
  }
}

// ─── SUITE EXECUTION ────────────────────────────────────────────────────────

console.log('[SUITE 1] Work Mode Constants & Normalization');

runTest('WORK_MODES constant includes HYBRID', () => {
  assert.strictEqual(WORK_MODES.HYBRID, 'hybrid');
  assert.strictEqual(WORK_MODES.OFFICE, 'office');
  assert.strictEqual(WORK_MODES.WFH, 'wfh');
});

runTest('normalizeWorkMode handles synonyms and cases', () => {
  assert.strictEqual(normalizeWorkMode('hybrid'), 'hybrid');
  assert.strictEqual(normalizeWorkMode('Hybrid Work'), 'hybrid');
  assert.strictEqual(normalizeWorkMode('wfh'), 'wfh');
  assert.strictEqual(normalizeWorkMode('work_from_home'), 'wfh');
  assert.strictEqual(normalizeWorkMode('remote'), 'wfh');
  assert.strictEqual(normalizeWorkMode('office'), 'office');
  assert.strictEqual(normalizeWorkMode(null), 'office');
  assert.strictEqual(normalizeWorkMode(undefined), 'office');
});

console.log('\n[SUITE 2] Hybrid Work Schedule Resolution');

runTest('Office employee always resolves to office on any day', () => {
  const user = { workMode: 'office' };
  const resMon = evaluateSchedule(user, 'Monday');
  const resSun = evaluateSchedule(user, 'Sunday');
  assert.strictEqual(resMon.effectiveTodayMode, 'office');
  assert.strictEqual(resMon.isScheduledOfficeDay, true);
  assert.strictEqual(resSun.effectiveTodayMode, 'office');
  assert.strictEqual(resSun.isScheduledOfficeDay, true);
});

runTest('WFH employee always resolves to wfh on any day', () => {
  const user = { workMode: 'wfh' };
  const resMon = evaluateSchedule(user, 'Monday');
  const resWed = evaluateSchedule(user, 'Wednesday');
  assert.strictEqual(resMon.effectiveTodayMode, 'wfh');
  assert.strictEqual(resMon.isScheduledOfficeDay, false);
  assert.strictEqual(resWed.effectiveTodayMode, 'wfh');
  assert.strictEqual(resWed.isScheduledOfficeDay, false);
});

runTest('Hybrid employee with [Monday, Wednesday] resolves correctly per day', () => {
  const user = {
    workMode: 'hybrid',
    hybridSchedule: { officeDays: ['Monday', 'Wednesday'], minOfficeDaysPerWeek: 2 },
  };

  const mon = evaluateSchedule(user, 'Monday');
  assert.strictEqual(mon.effectiveTodayMode, 'office', 'Monday should be office');
  assert.strictEqual(mon.isScheduledOfficeDay, true);

  const tue = evaluateSchedule(user, 'Tuesday');
  assert.strictEqual(tue.effectiveTodayMode, 'wfh', 'Tuesday should be wfh');
  assert.strictEqual(tue.isScheduledOfficeDay, false);

  const wed = evaluateSchedule(user, 'Wednesday');
  assert.strictEqual(wed.effectiveTodayMode, 'office', 'Wednesday should be office');
  assert.strictEqual(wed.isScheduledOfficeDay, true);

  const thu = evaluateSchedule(user, 'Thursday');
  assert.strictEqual(thu.effectiveTodayMode, 'wfh', 'Thursday should be wfh');
  assert.strictEqual(thu.isScheduledOfficeDay, false);
});

console.log('\n[SUITE 3] Geodesic Distance & Geofencing Accuracy');

const officeCoords = { latitude: 12.9716, longitude: 77.5946, radiusMeters: 200 };
const homeCoords = { latitude: 12.9352, longitude: 77.6245, radiusMeters: 150 };

runTest('Distance returns 0 for exact match', () => {
  const d = calculateDistanceMeters(12.9716, 77.5946, 12.9716, 77.5946);
  assert.strictEqual(d, 0);
});

runTest('Distance accurately identifies nearby device within 50m', () => {
  // ~50m north: +0.00045 deg lat
  const d = calculateDistanceMeters(12.9716, 77.5946, 12.97205, 77.5946);
  assert.ok(d >= 40 && d <= 60, `Distance ${d}m is within expected ~50m`);
});

runTest('Distance accurately identifies device 5km away', () => {
  const d = calculateDistanceMeters(officeCoords.latitude, officeCoords.longitude, homeCoords.latitude, homeCoords.longitude);
  assert.ok(d >= 4000 && d <= 6000, `Distance ${d}m is roughly 5km`);
});

console.log('\n[SUITE 4] Geofencing Enforcement Rules');

const configEnforced = {
  locationMatching: true,
  wfhRequiresHomeLocation: true,
  officeLocation: officeCoords,
};

runTest('Office worker checking in inside office radius is ALLOWED', () => {
  const res = simulateGeofenceCheck({
    effectiveMode: 'office',
    userLocation: { latitude: 12.9718, longitude: 77.5948 }, // ~30m
    config: configEnforced,
  });
  assert.strictEqual(res.allowed, true);
  assert.strictEqual(res.targetType, 'office');
});

runTest('Office worker checking in 5km away from office is BLOCKED', () => {
  const res = simulateGeofenceCheck({
    effectiveMode: 'office',
    userLocation: { latitude: homeCoords.latitude, longitude: homeCoords.longitude },
    config: configEnforced,
  });
  assert.strictEqual(res.allowed, false);
  assert.ok(res.error.includes('Outside office geofence'));
});

runTest('WFH worker without registered home location is BLOCKED', () => {
  const res = simulateGeofenceCheck({
    effectiveMode: 'wfh',
    userLocation: { latitude: 12.9352, longitude: 77.6245 },
    config: configEnforced,
    userHomeLocation: null,
  });
  assert.strictEqual(res.allowed, false);
  assert.ok(res.error.includes('No home location registered'));
});

runTest('WFH worker with unapproved home location is BLOCKED', () => {
  const res = simulateGeofenceCheck({
    effectiveMode: 'wfh',
    userLocation: { latitude: 12.9352, longitude: 77.6245 },
    config: configEnforced,
    userHomeLocation: { ...homeCoords, isApproved: false },
  });
  assert.strictEqual(res.allowed, false);
  assert.ok(res.error.includes('awaiting HR verification'));
});

runTest('WFH worker checking in inside approved home location is ALLOWED', () => {
  const res = simulateGeofenceCheck({
    effectiveMode: 'wfh',
    userLocation: { latitude: 12.9353, longitude: 77.6246 }, // ~15m
    config: configEnforced,
    userHomeLocation: { ...homeCoords, isApproved: true },
  });
  assert.strictEqual(res.allowed, true);
  assert.strictEqual(res.targetType, 'home');
});

runTest('WFH worker checking in outside approved home radius is BLOCKED', () => {
  const res = simulateGeofenceCheck({
    effectiveMode: 'wfh',
    userLocation: { latitude: officeCoords.latitude, longitude: officeCoords.longitude }, // 5km away
    config: configEnforced,
    userHomeLocation: { ...homeCoords, isApproved: true },
  });
  assert.strictEqual(res.allowed, false);
  assert.ok(res.error.includes('Outside approved home radius'));
});

runTest('Hybrid worker on office day is enforced against Office geofence', () => {
  const hybridUser = {
    workMode: 'hybrid',
    hybridSchedule: { officeDays: ['Monday'], minOfficeDaysPerWeek: 1 },
  };
  const { effectiveTodayMode } = evaluateSchedule(hybridUser, 'Monday');
  assert.strictEqual(effectiveTodayMode, 'office');

  // If at home, blocked by office geofence
  const res = simulateGeofenceCheck({
    effectiveMode: effectiveTodayMode,
    userLocation: { latitude: homeCoords.latitude, longitude: homeCoords.longitude },
    config: configEnforced,
    userHomeLocation: { ...homeCoords, isApproved: true },
  });
  assert.strictEqual(res.allowed, false);
  assert.ok(res.error.includes('Outside office geofence'));
});

runTest('Hybrid worker on remote day is enforced against Home geofence', () => {
  const hybridUser = {
    workMode: 'hybrid',
    hybridSchedule: { officeDays: ['Monday'], minOfficeDaysPerWeek: 1 },
  };
  const { effectiveTodayMode } = evaluateSchedule(hybridUser, 'Tuesday');
  assert.strictEqual(effectiveTodayMode, 'wfh');

  // If at home, allowed by home geofence
  const res = simulateGeofenceCheck({
    effectiveMode: effectiveTodayMode,
    userLocation: { latitude: homeCoords.latitude, longitude: homeCoords.longitude },
    config: configEnforced,
    userHomeLocation: { ...homeCoords, isApproved: true },
  });
  assert.strictEqual(res.allowed, true);
  assert.strictEqual(res.targetType, 'home');
});

console.log('\n[SUITE 5] Joi Schemas Validation');

runTest('attendanceConfigSchema accepts wfhRequiresHomeLocation and officeLocation', () => {
  const validData = {
    simpleCheckInOut: true,
    liveImage: true,
    location: true,
    locationMatching: true,
    wfhRequiresHomeLocation: true,
    officeLocation: {
      latitude: 12.9716,
      longitude: 77.5946,
      address: 'ASTPL Headquarters',
      radiusMeters: 250,
    },
  };
  const { error, value } = attendanceConfigSchema.validate(validData);
  assert.strictEqual(error, undefined);
  assert.strictEqual(value.wfhRequiresHomeLocation, true);
});

runTest('checkInSchema accepts workMode="hybrid"', () => {
  const { error } = checkInSchema.validate({
    workMode: 'hybrid',
    location: { latitude: 12.9716, longitude: 77.5946 },
  });
  assert.strictEqual(error, undefined);
});

runTest('checkInSchema accepts workMode="office" and "wfh"', () => {
  const resOffice = checkInSchema.validate({ workMode: 'office' });
  const resWfh = checkInSchema.validate({ workMode: 'wfh' });
  assert.strictEqual(resOffice.error, undefined);
  assert.strictEqual(resWfh.error, undefined);
});

console.log('\n===============================================================');
console.log(`TOTAL TESTS: ${passedCount + failedCount}`);
console.log(`PASSED:      ${passedCount}`);
console.log(`FAILED:      ${failedCount}`);
console.log(`SUCCESS RATE: ${Math.round((passedCount / (passedCount + failedCount)) * 100)}%`);
console.log('===============================================================');

if (failedCount > 0) {
  process.exit(1);
}
