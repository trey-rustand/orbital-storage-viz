// Constellation configurations for different storage architectures

// Standard LEO cold storage constellation
export const LEO_COLD_CONSTELLATION = {
  name: 'Cold Archive Constellation',
  type: 'LEO',
  altitude: 800,
  planes: 2,
  satellitesPerPlane: 4,
  inclination: 97.5, // Sun-synchronous
  phasing: 'Walker Delta',
  capacity: {
    total: '4 EB',
    perSatellite: '500 PB'
  },
  redundancy: {
    type: 'erasure-coding',
    dataShards: 4,
    parityShards: 2
  }
}

// MEO warm storage constellation
export const MEO_WARM_CONSTELLATION = {
  name: 'Warm Storage Constellation',
  type: 'MEO',
  altitude: 12000,
  planes: 2,
  satellitesPerPlane: 3,
  inclination: 45,
  phasing: 'Walker Star',
  capacity: {
    total: '600 PB',
    perSatellite: '100 PB'
  },
  purpose: 'Frequently accessed data, regional caching'
}

// GEO hot cache constellation
export const GEO_HOT_CONSTELLATION = {
  name: 'Hot Cache Constellation',
  type: 'GEO',
  altitude: 35786,
  satellites: 3,
  spacing: 120, // degrees between satellites
  capacity: {
    total: '30 PB',
    perSatellite: '10 PB'
  },
  purpose: 'Edge caching, instant global access',
  latency: '~240ms round-trip'
}

// Relay constellation (inspired by Starlink)
export const RELAY_CONSTELLATION = {
  name: 'Relay Network',
  type: 'LEO',
  altitude: 550,
  planes: 1,
  satellitesPerPlane: 12,
  inclination: 53,
  links: {
    type: 'optical-crosslink',
    bandwidth: '100 Gbps',
    neighbors: 4 // Each satellite connects to 4 neighbors
  },
  purpose: 'Inter-satellite data routing when ground stations unavailable'
}

// Full constellation summary
export const CONSTELLATION_SUMMARY = {
  totalSatellites: 29, // 8 LEO + 6 MEO + 3 GEO + 12 Relay
  totalCapacity: '4.63 EB',
  groundStations: 6,
  coverage: 'Global',
  architecture: 'Multi-tier hierarchical storage',
  tiers: [
    {
      name: 'Hot Tier (GEO)',
      description: 'Edge cache for frequently accessed data',
      latency: '240ms',
      capacity: '30 PB'
    },
    {
      name: 'Warm Tier (MEO)', 
      description: 'Regional storage for medium-frequency access',
      latency: '100ms',
      capacity: '600 PB'
    },
    {
      name: 'Cold Tier (LEO)',
      description: 'Archival storage with erasure coding',
      latency: '20ms (when visible)',
      capacity: '4 EB'
    }
  ]
}

// Generate Walker constellation positions
export function generateWalkerConstellation(numPlanes, satsPerPlane, inclination, altitude) {
  const satellites = []
  
  for (let plane = 0; plane < numPlanes; plane++) {
    const raan = (360 / numPlanes) * plane
    
    for (let sat = 0; sat < satsPerPlane; sat++) {
      const meanAnomaly = (360 / satsPerPlane) * sat + (360 / (numPlanes * satsPerPlane)) * plane
      
      satellites.push({
        id: `sat-${plane}-${sat}`,
        plane,
        slot: sat,
        inclination,
        raan,
        meanAnomaly,
        altitude
      })
    }
  }
  
  return satellites
}

