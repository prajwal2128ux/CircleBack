const CITY_COORDS = {
  bengaluru: { city: 'Bengaluru', country: 'India', lat: 12.9716, lng: 77.5946 },
  bangalore: { city: 'Bengaluru', country: 'India', lat: 12.9716, lng: 77.5946 },
  mumbai: { city: 'Mumbai', country: 'India', lat: 19.076, lng: 72.8777 },
  delhi: { city: 'New Delhi', country: 'India', lat: 28.6139, lng: 77.209 },
  'new delhi': { city: 'New Delhi', country: 'India', lat: 28.6139, lng: 77.209 },
  hyderabad: { city: 'Hyderabad', country: 'India', lat: 17.385, lng: 78.4867 },
  chennai: { city: 'Chennai', country: 'India', lat: 13.0827, lng: 80.2707 },
  pune: { city: 'Pune', country: 'India', lat: 18.5204, lng: 73.8567 },
  kolkata: { city: 'Kolkata', country: 'India', lat: 22.5726, lng: 88.3639 },
  'san francisco': { city: 'San Francisco', country: 'United States', lat: 37.7749, lng: -122.4194 },
  'new york': { city: 'New York', country: 'United States', lat: 40.7128, lng: -74.006 },
  seattle: { city: 'Seattle', country: 'United States', lat: 47.6062, lng: -122.3321 },
  austin: { city: 'Austin', country: 'United States', lat: 30.2672, lng: -97.7431 },
  boston: { city: 'Boston', country: 'United States', lat: 42.3601, lng: -71.0589 },
  chicago: { city: 'Chicago', country: 'United States', lat: 41.8781, lng: -87.6298 },
  london: { city: 'London', country: 'United Kingdom', lat: 51.5072, lng: -0.1276 },
  manchester: { city: 'Manchester', country: 'United Kingdom', lat: 53.4808, lng: -2.2426 },
  berlin: { city: 'Berlin', country: 'Germany', lat: 52.52, lng: 13.405 },
  munich: { city: 'Munich', country: 'Germany', lat: 48.1351, lng: 11.582 },
  paris: { city: 'Paris', country: 'France', lat: 48.8566, lng: 2.3522 },
  toronto: { city: 'Toronto', country: 'Canada', lat: 43.6532, lng: -79.3832 },
  vancouver: { city: 'Vancouver', country: 'Canada', lat: 49.2827, lng: -123.1207 },
  singapore: { city: 'Singapore', country: 'Singapore', lat: 1.3521, lng: 103.8198 },
  tokyo: { city: 'Tokyo', country: 'Japan', lat: 35.6762, lng: 139.6503 },
  sydney: { city: 'Sydney', country: 'Australia', lat: -33.8688, lng: 151.2093 },
  melbourne: { city: 'Melbourne', country: 'Australia', lat: -37.8136, lng: 144.9631 },
  dubai: { city: 'Dubai', country: 'UAE', lat: 25.2048, lng: 55.2708 },
  amsterdam: { city: 'Amsterdam', country: 'Netherlands', lat: 52.3676, lng: 4.9041 },
  zurich: { city: 'Zurich', country: 'Switzerland', lat: 47.3769, lng: 8.5417 },
  'sao paulo': { city: 'Sao Paulo', country: 'Brazil', lat: -23.5505, lng: -46.6333 },
  nairobi: { city: 'Nairobi', country: 'Kenya', lat: -1.2921, lng: 36.8219 },
  'cape town': { city: 'Cape Town', country: 'South Africa', lat: -33.9249, lng: 18.4241 },
};

const COUNTRY_COORDS = {
  india: { country: 'India', lat: 20.5937, lng: 78.9629 },
  usa: { country: 'United States', lat: 37.0902, lng: -95.7129 },
  'united states': { country: 'United States', lat: 37.0902, lng: -95.7129 },
  uk: { country: 'United Kingdom', lat: 55.3781, lng: -3.436 },
  'united kingdom': { country: 'United Kingdom', lat: 55.3781, lng: -3.436 },
  canada: { country: 'Canada', lat: 56.1304, lng: -106.3468 },
  germany: { country: 'Germany', lat: 51.1657, lng: 10.4515 },
  france: { country: 'France', lat: 46.2276, lng: 2.2137 },
  singapore: { country: 'Singapore', lat: 1.3521, lng: 103.8198 },
  japan: { country: 'Japan', lat: 36.2048, lng: 138.2529 },
  australia: { country: 'Australia', lat: -25.2744, lng: 133.7751 },
  uae: { country: 'UAE', lat: 23.4241, lng: 53.8478 },
  netherlands: { country: 'Netherlands', lat: 52.1326, lng: 5.2913 },
  switzerland: { country: 'Switzerland', lat: 46.8182, lng: 8.2275 },
  brazil: { country: 'Brazil', lat: -14.235, lng: -51.9253 },
  kenya: { country: 'Kenya', lat: -0.0236, lng: 37.9062 },
  'south africa': { country: 'South Africa', lat: -30.5595, lng: 22.9375 },
};

function resolveGeo(user) {
  let city = (user.city || '').trim();
  let country = (user.country || '').trim();
  let lat = typeof user.latitude === 'number' ? user.latitude : null;
  let lng = typeof user.longitude === 'number' ? user.longitude : null;

  const rawLoc = (user.location || '').trim();
  if ((!city || !country) && rawLoc) {
    const parts = rawLoc.split(',').map((p) => p.trim()).filter(Boolean);
    if (!city && parts[0]) city = parts[0];
    if (!country && parts.length > 1) country = parts[parts.length - 1];
  }

  const cityKey = city.toLowerCase();
  const countryKey = country.toLowerCase();
  const locLower = rawLoc.toLowerCase();

  if (lat === null || lng === null) {
    if (CITY_COORDS[cityKey]) {
      const m = CITY_COORDS[cityKey];
      lat = m.lat;
      lng = m.lng;
      country = country || m.country;
      city = m.city;
    } else {
      for (const [k, v] of Object.entries(CITY_COORDS)) {
        if (locLower.includes(k)) {
          lat = v.lat;
          lng = v.lng;
          city = city || v.city;
          country = country || v.country;
          break;
        }
      }
    }
  }

  if ((lat === null || lng === null) && countryKey && COUNTRY_COORDS[countryKey]) {
    const c = COUNTRY_COORDS[countryKey];
    lat = c.lat;
    lng = c.lng;
    country = c.country;
  }

  if (COUNTRY_COORDS[countryKey]) {
    country = COUNTRY_COORDS[countryKey].country;
  }

  return { city, country, latitude: lat, longitude: lng };
}

module.exports = { resolveGeo, CITY_COORDS, COUNTRY_COORDS };
