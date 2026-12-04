/**
 * Geolocation and Distance utility functions
 */

export interface LocationCoords {
  latitude: number;
  longitude: number;
  address?: string;
}

/**
 * Calculates geodesic distance between two coordinates in meters (Haversine formula)
 */
export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3; // Earth radius in metres
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c);
}

/**
 * Formats distance in meters into human readable string
 */
export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${meters}m`;
  }
  return `${(meters / 1000).toFixed(1)}km`;
}

/**
 * Retrieves the current device GPS location with safe fallback
 */
export async function getCurrentDeviceLocation(
  fallbackCoords: { latitude: number; longitude: number; address?: string } = {
    latitude: 12.9716,
    longitude: 77.5946,
    address: 'ASTPL Corporate Office, Bangalore',
  }
): Promise<LocationCoords> {
  return new Promise((resolve) => {
    // Check if running in browser/web with geolocation API
    if (typeof window !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            address: 'Current Device Location',
          });
        },
        (error) => {
          console.warn('[Location] Geolocation error, using fallback:', error.message);
          resolve(fallbackCoords);
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 10000 }
      );
    } else {
      resolve(fallbackCoords);
    }
  });
}
