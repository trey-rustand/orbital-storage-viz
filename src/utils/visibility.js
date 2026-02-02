import * as Cesium from 'cesium'
import { EARTH_RADIUS_KM } from '../data/satellites'
import { MIN_ELEVATION } from '../data/groundStations'

// Calculate elevation angle from ground station to satellite
export function calculateElevation(stationPosition, satellitePosition) {
  // Vector from station to satellite
  const diff = Cesium.Cartesian3.subtract(
    satellitePosition, 
    stationPosition, 
    new Cesium.Cartesian3()
  )
  
  // Get local "up" vector at station (normalized position vector)
  const up = Cesium.Cartesian3.normalize(stationPosition, new Cesium.Cartesian3())
  
  // Get direction to satellite
  const toSat = Cesium.Cartesian3.normalize(diff, new Cesium.Cartesian3())
  
  // Dot product gives cos of angle from local horizontal
  const dotProduct = Cesium.Cartesian3.dot(up, toSat)
  
  // Convert to elevation angle in degrees
  const elevation = Cesium.Math.toDegrees(Math.asin(dotProduct))
  
  return elevation
}

// Check if satellite is visible from ground station
export function isVisibleFrom(stationPosition, satellitePosition, minElevation = MIN_ELEVATION) {
  const elevation = calculateElevation(stationPosition, satellitePosition)
  return elevation >= minElevation
}

// Calculate distance between two Cartesian3 positions
export function getDistanceKm(pos1, pos2) {
  return Cesium.Cartesian3.distance(pos1, pos2) / 1000
}

// Calculate range (slant distance) from station to satellite
export function getRange(stationPosition, satellitePosition) {
  return getDistanceKm(stationPosition, satellitePosition)
}

// Calculate azimuth from ground station to satellite
export function calculateAzimuth(stationPosition, satellitePosition, stationCartographic) {
  // Transform to local ENU (East-North-Up) frame
  const transform = Cesium.Transforms.eastNorthUpToFixedFrame(stationPosition)
  const inverseTransform = Cesium.Matrix4.inverseTransformation(transform, new Cesium.Matrix4())
  
  // Get satellite position in local frame
  const localSatPosition = Cesium.Matrix4.multiplyByPoint(
    inverseTransform, 
    satellitePosition, 
    new Cesium.Cartesian3()
  )
  
  // Azimuth is angle from North (y-axis) measured clockwise
  const azimuth = Cesium.Math.toDegrees(Math.atan2(localSatPosition.x, localSatPosition.y))
  
  // Normalize to 0-360
  return (azimuth + 360) % 360
}

// Predict next pass of a satellite over a ground station
export function predictNextPass(satellite, groundStation, currentTime, maxHours = 24) {
  // Simplified pass prediction
  // In production, use satellite.js with TLE data
  
  const passes = []
  const stepMinutes = 1
  const maxSteps = (maxHours * 60) / stepMinutes
  
  let inPass = false
  let passStart = null
  let maxElevation = 0
  let maxElevationTime = null
  
  for (let i = 0; i < maxSteps; i++) {
    const time = new Date(currentTime.getTime() + i * stepMinutes * 60 * 1000)
    // Would calculate position here with actual orbital mechanics
    // For demo, we'll simulate periodic passes
  }
  
  return passes
}

// Calculate footprint radius for a satellite at given altitude
export function getFootprintRadiusKm(altitudeKm, minElevation = 0) {
  const R = EARTH_RADIUS_KM
  const h = altitudeKm
  
  // Angular radius from satellite nadir where elevation equals minElevation
  const elevRad = Cesium.Math.toRadians(minElevation)
  const rho = Math.asin(R / (R + h) * Math.cos(elevRad))
  const lambda = Math.PI / 2 - elevRad - rho
  
  // Convert to km on Earth's surface
  return R * lambda
}

// Generate footprint circle coordinates
export function getFootprintCircle(satellitePosition, altitudeKm, minElevation = 10, numPoints = 36) {
  const footprintRadius = getFootprintRadiusKm(altitudeKm, minElevation)
  
  // Get satellite's ground position (nadir point)
  const cartographic = Cesium.Cartographic.fromCartesian(satellitePosition)
  const centerLon = Cesium.Math.toDegrees(cartographic.longitude)
  const centerLat = Cesium.Math.toDegrees(cartographic.latitude)
  
  const positions = []
  const angularRadius = footprintRadius / EARTH_RADIUS_KM // in radians
  
  for (let i = 0; i <= numPoints; i++) {
    const bearing = (i / numPoints) * 2 * Math.PI
    
    // Calculate point at given bearing and distance
    const lat1 = Cesium.Math.toRadians(centerLat)
    const lon1 = Cesium.Math.toRadians(centerLon)
    
    const lat2 = Math.asin(
      Math.sin(lat1) * Math.cos(angularRadius) +
      Math.cos(lat1) * Math.sin(angularRadius) * Math.cos(bearing)
    )
    
    const lon2 = lon1 + Math.atan2(
      Math.sin(bearing) * Math.sin(angularRadius) * Math.cos(lat1),
      Math.cos(angularRadius) - Math.sin(lat1) * Math.sin(lat2)
    )
    
    positions.push(Cesium.Cartesian3.fromDegrees(
      Cesium.Math.toDegrees(lon2),
      Cesium.Math.toDegrees(lat2),
      0
    ))
  }
  
  return positions
}

// Calculate link budget (simplified)
export function calculateLinkBudget(rangeKm, frequency = 'Ka') {
  // Free space path loss
  const frequencyHz = frequency === 'Ka' ? 30e9 : 12e9 // Ka-band or Ku-band
  const c = 299792458 // Speed of light
  const wavelength = c / frequencyHz
  
  const fspl = 20 * Math.log10(4 * Math.PI * rangeKm * 1000 / wavelength)
  
  return {
    freeSpaceLoss: fspl.toFixed(1),
    estimatedLatencyMs: (rangeKm * 2 / 300).toFixed(1) // Round trip at speed of light
  }
}

