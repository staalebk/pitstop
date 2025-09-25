// Track data for the racing application
// Each track has a name, centroid coordinates, zoom level, detection radius (in degrees), and rotation

export type TrackData = {
  name: string;
  centroid: {
    lat: number;
    lng: number;
  };
  zoomLevel: number;
  detectionRadiusKm: number;
  rotation: number; // Degrees to rotate the map (0 = North up, 90 = East up, etc.)
};

// List of known racing tracks
export const tracks: TrackData[] = [
  {
    name: "Mantorp Park",
    centroid: {
      lat: 58.37013,
      lng: 15.28284,
    },
    zoomLevel: 15,
    detectionRadiusKm: 10,
    rotation: 20,
  },
  {
    name: "Gotland Ring",
    centroid: {
      lat: 57.8371,
      lng: 18.829874,
    },
    zoomLevel: 15,
    detectionRadiusKm: 10,
    rotation: 15,
  },
  {
    name: "Tierp Arena",
    centroid: {
      lat: 60.3381,
      lng: 17.4269,
    },
    zoomLevel: 15,
    detectionRadiusKm: 10,
    rotation: 74,
  },
  {
    name: "Vålerbanen",
    centroid: {
      lat: 60.7041,
      lng: 11.8121,
    },
    zoomLevel: 14,
    detectionRadiusKm: 10,
    rotation: 57,
  },
  {
    name: "Kinnekulle Ring",
    centroid: {
      lat: 58.5464,
      lng: 13.3996,
    },
    zoomLevel: 14,
    detectionRadiusKm: 10,
    rotation: 32,
  },
];

/**
 * Calculate distance between two geographic coordinates in kilometers
 * Using the Haversine formula
 */
export function calculateDistanceInKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) *
      Math.cos(deg2rad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c; // Distance in km
  return distance;
}

function deg2rad(deg: number): number {
  return deg * (Math.PI / 180);
}

/**
 * Detect if the car is at a known track based on its coordinates
 * Returns the track data if found, null otherwise
 */
export function detectTrack(lat: number, lng: number): TrackData | null {
  for (const track of tracks) {
    const distance = calculateDistanceInKm(
      lat,
      lng,
      track.centroid.lat,
      track.centroid.lng,
    );

    // If car is within the detection radius, we found a track
    if (distance <= track.detectionRadiusKm) {
      return track;
    }
  }

  return null;
}
