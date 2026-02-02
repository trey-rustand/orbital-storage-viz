// Orbital parameters for the multi-tier storage architecture

// Earth constants
export const EARTH_RADIUS_KM = 6371

// Orbital altitudes (corrected for data gravity - closer = faster retrieval)
export const ALTITUDES = {
  LEO: 800,      // Edge Cache - 800 km (~5ms latency)
  MEO: 12000,    // Regional Cache - 12,000 km (~80ms latency)
  GEO: 35786     // Origin Store - 35,786 km (~240ms latency, always available)
}

// Orbital periods (approximate, in minutes)
export const ORBITAL_PERIODS = {
  LEO: 100,     // ~100 minutes
  MEO: 720,     // ~12 hours
  GEO: 1440     // 24 hours (stationary)
}

// LEO Edge Cache Satellites (8 satellites - closest to users, fastest latency)
export const LEO_SATELLITES = [
  { id: 'leo-1', name: 'Edge Cache 1', inclination: 97.5, raan: 0, capacity: '50 PB', shardId: 1 },
  { id: 'leo-2', name: 'Edge Cache 2', inclination: 97.5, raan: 45, capacity: '50 PB', shardId: 2 },
  { id: 'leo-3', name: 'Edge Cache 3', inclination: 97.5, raan: 90, capacity: '50 PB', shardId: 3 },
  { id: 'leo-4', name: 'Edge Cache 4', inclination: 97.5, raan: 135, capacity: '50 PB', shardId: 4 },
  { id: 'leo-5', name: 'Edge Cache 5', inclination: 55, raan: 180, capacity: '50 PB', shardId: 1 },
  { id: 'leo-6', name: 'Edge Cache 6', inclination: 55, raan: 225, capacity: '50 PB', shardId: 2 },
  { id: 'leo-7', name: 'Edge Cache 7', inclination: 55, raan: 270, capacity: '50 PB', shardId: 3 },
  { id: 'leo-8', name: 'Edge Cache 8', inclination: 55, raan: 315, capacity: '50 PB', shardId: 4 }
]

// MEO Regional Cache Satellites (6 satellites - regional coverage)
export const MEO_SATELLITES = [
  { id: 'meo-1', name: 'Regional Americas', inclination: 45, raan: 0, capacity: '200 PB', region: 'Americas' },
  { id: 'meo-2', name: 'Regional Europe', inclination: 45, raan: 60, capacity: '200 PB', region: 'Europe' },
  { id: 'meo-3', name: 'Regional Asia', inclination: 45, raan: 120, capacity: '200 PB', region: 'Asia' },
  { id: 'meo-4', name: 'Regional Pacific', inclination: 45, raan: 180, capacity: '200 PB', region: 'Pacific' },
  { id: 'meo-5', name: 'Regional Indian', inclination: 45, raan: 240, capacity: '200 PB', region: 'Indian Ocean' },
  { id: 'meo-6', name: 'Regional Atlantic', inclination: 45, raan: 300, capacity: '200 PB', region: 'Atlantic' }
]

// GEO Origin Store Satellites (3 satellites - geostationary, always available)
export const GEO_SATELLITES = [
  { id: 'geo-1', name: 'Origin Americas', longitude: -100, capacity: '500 PB', region: 'Americas', coverage: 'Western Hemisphere' },
  { id: 'geo-2', name: 'Origin Europe/Africa', longitude: 10, capacity: '500 PB', region: 'Europe', coverage: 'Europe, Africa, Middle East' },
  { id: 'geo-3', name: 'Origin Asia-Pacific', longitude: 120, capacity: '500 PB', region: 'Asia-Pacific', coverage: 'Asia, Australia, Pacific' }
]

// Relay constellation (Starlink-style for inter-sat links)
export const RELAY_SATELLITES = [
  { id: 'relay-1', name: 'Relay 1', inclination: 53, raan: 0 },
  { id: 'relay-2', name: 'Relay 2', inclination: 53, raan: 30 },
  { id: 'relay-3', name: 'Relay 3', inclination: 53, raan: 60 },
  { id: 'relay-4', name: 'Relay 4', inclination: 53, raan: 90 },
  { id: 'relay-5', name: 'Relay 5', inclination: 53, raan: 120 },
  { id: 'relay-6', name: 'Relay 6', inclination: 53, raan: 150 },
  { id: 'relay-7', name: 'Relay 7', inclination: 53, raan: 180 },
  { id: 'relay-8', name: 'Relay 8', inclination: 53, raan: 210 },
  { id: 'relay-9', name: 'Relay 9', inclination: 53, raan: 240 },
  { id: 'relay-10', name: 'Relay 10', inclination: 53, raan: 270 },
  { id: 'relay-11', name: 'Relay 11', inclination: 53, raan: 300 },
  { id: 'relay-12', name: 'Relay 12', inclination: 53, raan: 330 }
]

// Get tier info for a satellite (corrected for data gravity)
export function getSatelliteTier(satellite) {
  if (satellite.id.startsWith('leo')) return { tier: 'LEO', altitude: ALTITUDES.LEO, color: '#4da6ff', label: 'Edge Cache', latency: '~5ms' }
  if (satellite.id.startsWith('meo')) return { tier: 'MEO', altitude: ALTITUDES.MEO, color: '#ff9500', label: 'Regional Cache', latency: '~80ms' }
  if (satellite.id.startsWith('geo')) return { tier: 'GEO', altitude: ALTITUDES.GEO, color: '#00ffcc', label: 'Origin Store', latency: '~240ms' }
  if (satellite.id.startsWith('relay')) return { tier: 'RELAY', altitude: 550, color: '#8866ff', label: 'Relay', latency: '~3ms' }
  return { tier: 'UNKNOWN', altitude: 0, color: '#ffffff', label: 'Unknown', latency: 'N/A' }
}

