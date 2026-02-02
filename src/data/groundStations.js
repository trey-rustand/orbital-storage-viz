// Ground station locations for the orbital data center network

export const GROUND_STATIONS = [
  {
    id: 'gs-svalbard',
    name: 'Svalbard',
    location: 'Svalbard, Norway',
    latitude: 78.23,
    longitude: 15.39,
    region: 'Arctic',
    role: 'Polar Coverage',
    bandwidth: '10 Gbps',
    elevation: 450
  },
  {
    id: 'gs-virginia',
    name: 'Ashburn',
    location: 'Virginia, USA',
    latitude: 39.04,
    longitude: -77.49,
    region: 'North America',
    role: 'Primary Ingress',
    bandwidth: '100 Gbps',
    elevation: 95
  },
  {
    id: 'gs-california',
    name: 'Palo Alto',
    location: 'California, USA',
    latitude: 37.44,
    longitude: -122.14,
    region: 'North America',
    role: 'West Coast Hub',
    bandwidth: '100 Gbps',
    elevation: 9
  },
  {
    id: 'gs-frankfurt',
    name: 'Frankfurt',
    location: 'Germany',
    latitude: 50.11,
    longitude: 8.68,
    region: 'Europe',
    role: 'European Hub',
    bandwidth: '100 Gbps',
    elevation: 112
  },
  {
    id: 'gs-singapore',
    name: 'Singapore',
    location: 'Singapore',
    latitude: 1.35,
    longitude: 103.82,
    region: 'Asia-Pacific',
    role: 'APAC Hub',
    bandwidth: '100 Gbps',
    elevation: 15
  },
  {
    id: 'gs-sydney',
    name: 'Sydney',
    location: 'Australia',
    latitude: -33.87,
    longitude: 151.21,
    region: 'Oceania',
    role: 'Oceania Hub',
    bandwidth: '40 Gbps',
    elevation: 58
  }
]

// Minimum elevation angle for satellite visibility (degrees)
export const MIN_ELEVATION = 10

// Get station by ID
export function getStation(id) {
  return GROUND_STATIONS.find(s => s.id === id)
}

// Get stations by region
export function getStationsByRegion(region) {
  return GROUND_STATIONS.filter(s => s.region === region)
}

