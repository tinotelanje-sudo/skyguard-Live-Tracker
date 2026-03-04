import axios from 'axios';

// OpenSky Network API (Free for educational use)
const OPENSKY_URL = 'https://opensky-network.org/api/states/all';

export const fetchLiveFlights = async (bounds?: { lamin: number, lomin: number, lamax: number, lomax: number }) => {
  try {
    const params = bounds ? {
      lamin: bounds.lamin,
      lomin: bounds.lomin,
      lamax: bounds.lamax,
      lomax: bounds.lomax
    } : {};
    
    const response = await axios.get(OPENSKY_URL, { params });
    const states = response.data.states || [];
    
    // Map OpenSky format to our RadarObject format
    return states.slice(0, 50).map((s: any) => ({
      id: s[0], // icao24
      name: s[1]?.trim() || `FLIGHT-${s[0].toUpperCase()}`, // callsign
      type: 'commercial_plane',
      lat: s[6],
      lng: s[5],
      altitude: s[7] || 0,
      speed: s[9] * 1.94384 || 0, // m/s to knots
      heading: s[10] || 0,
      status: 'normal',
      signalStrength: 100,
      origin: s[2] // country
    }));
  } catch (error) {
    console.error("Error fetching flight data:", error);
    return [];
  }
};

// Simulated AIS Data (Real AIS APIs are mostly paid)
// We will generate realistic maritime data based on major ports
export const fetchLiveShips = async () => {
  // Simulating real-time movement for a few "real" ships
  const ports = [
    { name: 'Port Klang', lat: 3.00, lng: 101.35 },
    { name: 'Singapore Port', lat: 1.26, lng: 103.83 },
    { name: 'Penang Port', lat: 5.41, lng: 100.34 }
  ];
  
  return [
    { id: 'ship-01', name: 'MAERSK ADRIATIC', type: 'ship', lat: 2.85, lng: 101.20, speed: 12, altitude: 0, heading: 145, status: 'normal', signalStrength: 85 },
    { id: 'ship-02', name: 'EVER GIVEN II', type: 'ship', lat: 1.15, lng: 103.90, speed: 8, altitude: 0, heading: 270, status: 'normal', signalStrength: 90 },
    { id: 'ship-03', name: 'MSC JOANNA', type: 'ship', lat: 5.50, lng: 100.20, speed: 18, altitude: 0, heading: 320, status: 'normal', signalStrength: 75 },
    { id: 'ship-04', name: 'COSCO SHIPPING', type: 'ship', lat: 3.10, lng: 101.50, speed: 14, altitude: 0, heading: 10, status: 'suspicious', signalStrength: 60 }
  ];
};
