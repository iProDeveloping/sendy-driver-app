// Google Places autocomplete via the web service (no CORS on native).
// Requires the "Places API" enabled on EXPO_PUBLIC_GOOGLE_MAPS_API_KEY, and the
// key must NOT be restricted to Android/iOS apps only (web-service calls need
// "None" or an IP/HTTP-referrer restriction).

const KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;

export interface PlacePrediction {
  place_id: string;
  description: string;
}

export interface PlaceDetails {
  address: string;
  lat?: number;
  lng?: number;
}

export function newSessionToken(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

export async function fetchPlacePredictions(
  input: string,
  sessionToken?: string
): Promise<PlacePrediction[]> {
  if (!KEY || input.trim().length < 3) return [];
  try {
    const url =
      `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(input)}` +
      `&key=${KEY}&components=country:us${sessionToken ? `&sessiontoken=${sessionToken}` : ''}`;
    const res = await fetch(url);
    const json = await res.json();
    if (json.status !== 'OK' && json.status !== 'ZERO_RESULTS') {
      console.warn('[places] autocomplete failed:', json.status, json.error_message ?? '');
      return [];
    }
    return (json.predictions ?? []).map((p: any) => ({
      place_id: p.place_id,
      description: p.description as string,
    }));
  } catch (e) {
    console.warn('[places] autocomplete threw:', e);
    return [];
  }
}

export async function fetchPlaceDetails(
  placeId: string,
  sessionToken?: string
): Promise<PlaceDetails | null> {
  if (!KEY) return null;
  try {
    const url =
      `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}` +
      `&fields=formatted_address,geometry&key=${KEY}${sessionToken ? `&sessiontoken=${sessionToken}` : ''}`;
    const res = await fetch(url);
    const json = await res.json();
    if (json.status !== 'OK') {
      console.warn('[places] details failed:', json.status);
      return null;
    }
    return {
      address: json.result?.formatted_address,
      lat: json.result?.geometry?.location?.lat,
      lng: json.result?.geometry?.location?.lng,
    };
  } catch (e) {
    console.warn('[places] details threw:', e);
    return null;
  }
}
