import * as Cesium from 'cesium'
import { EARTH_RADIUS_KM, ALTITUDES } from '../data/satellites'

// Gravitational constant * Earth mass (km³/s²)
const GM = 398600.4418

// Calculate orbital velocity at altitude (km/s)
export function orbitalVelocity(altitudeKm) {
  const r = EARTH_RADIUS_KM + altitudeKm
  return Math.sqrt(GM / r)
}

// Calculate orbital period in seconds
export function orbitalPeriod(altitudeKm) {
  const r = EARTH_RADIUS_KM + altitudeKm
  return 2 * Math.PI * Math.sqrt(Math.pow(r, 3) / GM)
}

// Calculate mean motion (radians per second)
export function meanMotion(altitudeKm) {
  return 2 * Math.PI / orbitalPeriod(altitudeKm)
}

// Generate satellite position at time for circular orbit
export function getSatellitePosition(satellite, time, altitude) {
  const julianDate = Cesium.JulianDate.fromDate(time)
  const secondsFromEpoch = Cesium.JulianDate.secondsDifference(julianDate, Cesium.JulianDate.fromDate(new Date('2025-01-01T00:00:00Z')))
  
  // Get orbital parameters
  const n = meanMotion(altitude) // Mean motion
  const incRad = Cesium.Math.toRadians(satellite.inclination || 0)
  const raanRad = Cesium.Math.toRadians(satellite.raan || 0)
  
  // Calculate mean anomaly at time
  // Add phase offset based on satellite index for distribution
  const phaseOffset = (parseInt(satellite.id.split('-')[1]) - 1) * (2 * Math.PI / 8)
  const meanAnomaly = (n * secondsFromEpoch + phaseOffset) % (2 * Math.PI)
  
  // For circular orbit, true anomaly = mean anomaly
  const trueAnomaly = meanAnomaly
  
  // Calculate position in orbital plane
  const r = EARTH_RADIUS_KM + altitude
  const xOrbit = r * Math.cos(trueAnomaly)
  const yOrbit = r * Math.sin(trueAnomaly)
  
  // Rotate by inclination and RAAN
  // First rotate by inclination around x-axis
  const xInc = xOrbit
  const yInc = yOrbit * Math.cos(incRad)
  const zInc = yOrbit * Math.sin(incRad)
  
  // Then rotate by RAAN around z-axis
  const x = xInc * Math.cos(raanRad) - yInc * Math.sin(raanRad)
  const y = xInc * Math.sin(raanRad) + yInc * Math.cos(raanRad)
  const z = zInc
  
  // Convert to Cesium Cartesian3 (in meters)
  return new Cesium.Cartesian3(x * 1000, y * 1000, z * 1000)
}

// Generate GEO satellite position (stationary relative to Earth)
export function getGeoPosition(satellite) {
  const longitude = satellite.longitude || 0
  const altitude = ALTITUDES.GEO
  
  return Cesium.Cartesian3.fromDegrees(longitude, 0, altitude * 1000)
}

// Create sampled position property for animation
export function createSampledPosition(satellite, altitude, startTime, duration = 86400, samples = 360) {
  const property = new Cesium.SampledPositionProperty()
  const interval = duration / samples
  
  for (let i = 0; i <= samples; i++) {
    const time = new Date(startTime.getTime() + i * interval * 1000)
    const julianDate = Cesium.JulianDate.fromDate(time)
    const position = getSatellitePosition(satellite, time, altitude)
    property.addSample(julianDate, position)
  }
  
  property.setInterpolationOptions({
    interpolationDegree: 5,
    interpolationAlgorithm: Cesium.LagrangePolynomialApproximation
  })
  
  return property
}

// Create callback position property for real-time updates
export function createCallbackPosition(satellite, altitude) {
  return new Cesium.CallbackProperty((time) => {
    const jsTime = Cesium.JulianDate.toDate(time)
    return getSatellitePosition(satellite, jsTime, altitude)
  }, false)
}

// Calculate distance between two positions
export function getDistance(pos1, pos2) {
  return Cesium.Cartesian3.distance(pos1, pos2)
}

// Check if satellite is visible from ground station
export function isVisible(satellitePosition, stationPosition, minElevation = 10) {
  const diff = Cesium.Cartesian3.subtract(satellitePosition, stationPosition, new Cesium.Cartesian3())
  const distance = Cesium.Cartesian3.magnitude(diff)
  
  // Calculate elevation angle
  const up = Cesium.Cartesian3.normalize(stationPosition, new Cesium.Cartesian3())
  const toSat = Cesium.Cartesian3.normalize(diff, new Cesium.Cartesian3())
  const dotProduct = Cesium.Cartesian3.dot(up, toSat)
  const elevation = Cesium.Math.toDegrees(Math.asin(dotProduct))
  
  return elevation >= minElevation
}

