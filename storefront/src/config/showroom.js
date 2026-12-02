/**
 * Showroom contact details shown in the header menu, footer, Contact, About and Home.
 * Demo placeholders (no real showroom exists); keep the "(demo)" labels so nobody mistakes them for real details.
 * Location (owner decision 2026-12-01): a public landmark, the Teen Talwar memorial roundabout in Clifton, Karachi.
 * Coordinates verified against OpenStreetMap (memorial node 3677499728): 24.8338179 N, 67.0336660 E.
 */
export const SHOWROOM = {
  name: 'AutoEdge Showroom',
  address: 'Near Teen Talwar, Clifton, Karachi (demo)',
  phone: '(555) 123-4567 (demo)',
  hours: 'Mon–Sat: 9 AM – 7 PM, Sun: 10 AM – 5 PM (demo)',
  location: { lat: 24.8338179, lng: 67.033666, zoom: 16 },
  mapNote: 'Demo location, not a real showroom',
};

const { lat, lng } = SHOWROOM.location;
/** OpenStreetMap directions to the demo location (opens in a new tab). */
export const DIRECTIONS_URL = `https://www.openstreetmap.org/directions?to=${lat}%2C${lng}#map=17/${lat}/${lng}`;
