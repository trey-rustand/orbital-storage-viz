// Data flow state machine for visualizing upload/download pipelines

export const FLOW_STATES = {
  IDLE: 'idle',
  GROUND_TO_LEO: 'ground_to_leo',
  LEO_TO_MEO: 'leo_to_meo',
  MEO_TO_GEO: 'meo_to_geo',
  RELAY_HOP: 'relay_hop',
  COMPLETE: 'complete'
}

export const FLOW_TYPES = {
  UPLOAD: 'upload',
  DOWNLOAD: 'download',
  CACHE_HIT: 'cache_hit',
  CACHE_MISS: 'cache_miss'
}

// Create a new data flow
export function createDataFlow(type, sourceId, destinationId, fileSize = 0) {
  return {
    id: `flow-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type,
    sourceId,
    destinationId,
    fileSize,
    bytesTransferred: 0,
    state: FLOW_STATES.IDLE,
    path: [], // Ordered list of nodes in the path
    currentSegment: 0,
    startTime: null,
    estimatedCompletion: null,
    segments: [] // Detailed segment info
  }
}

// Calculate upload path through the orbital tiers
export function calculateUploadPath(groundStationId, targetTier = 'LEO') {
  const path = [
    { type: 'ground', id: groundStationId, label: 'Ground Station' }
  ]
  
  // For cold storage, data goes to LEO
  path.push({ type: 'leo', id: 'leo-1', label: 'LEO Cold Archive' })
  
  // If warm storage needed, replicate to MEO
  if (targetTier === 'MEO' || targetTier === 'GEO') {
    path.push({ type: 'meo', id: 'meo-1', label: 'MEO Warm Storage' })
  }
  
  // If hot cache needed, push to GEO
  if (targetTier === 'GEO') {
    path.push({ type: 'geo', id: 'geo-1', label: 'GEO Hot Cache' })
  }
  
  return path
}

// Calculate download path (depends on cache status)
export function calculateDownloadPath(groundStationId, cacheHit = true) {
  if (cacheHit) {
    // Data served directly from GEO
    return [
      { type: 'geo', id: 'geo-1', label: 'GEO Hot Cache' },
      { type: 'ground', id: groundStationId, label: 'Ground Station' }
    ]
  } else {
    // Must wait for LEO pass
    return [
      { type: 'leo', id: 'leo-1', label: 'LEO Cold Archive' },
      { type: 'relay', id: 'relay-1', label: 'Relay Satellite' },
      { type: 'ground', id: groundStationId, label: 'Ground Station' }
    ]
  }
}

// Calculate erasure coding shard distribution
export function calculateShardDistribution(dataSize, numShards = 4, numParity = 2) {
  const shardSize = Math.ceil(dataSize / numShards)
  const shards = []
  
  // Data shards
  for (let i = 0; i < numShards; i++) {
    shards.push({
      id: `shard-${i + 1}`,
      type: 'data',
      size: shardSize,
      satelliteId: `leo-${(i % 8) + 1}`,
      status: 'available'
    })
  }
  
  // Parity shards
  for (let i = 0; i < numParity; i++) {
    shards.push({
      id: `parity-${i + 1}`,
      type: 'parity',
      size: shardSize,
      satelliteId: `leo-${((numShards + i) % 8) + 1}`,
      status: 'available'
    })
  }
  
  return shards
}

// Estimate transfer time based on path and bandwidth
export function estimateTransferTime(fileSize, path, bandwidthMbps = 1000) {
  // Base transfer time
  const transferTime = (fileSize * 8) / (bandwidthMbps * 1e6) * 1000 // ms
  
  // Add latency for each hop
  const hopLatencies = {
    ground: 0,
    leo: 10,
    meo: 100,
    geo: 240,
    relay: 5
  }
  
  let totalLatency = 0
  for (const node of path) {
    totalLatency += hopLatencies[node.type] || 0
  }
  
  return {
    transferTimeMs: transferTime,
    latencyMs: totalLatency,
    totalTimeMs: transferTime + totalLatency
  }
}

// Animation helper - calculate progress along a path
export function getProgressPosition(path, progress) {
  if (path.length < 2) return null
  
  const numSegments = path.length - 1
  const segmentProgress = progress * numSegments
  const currentSegment = Math.min(Math.floor(segmentProgress), numSegments - 1)
  const segmentFraction = segmentProgress - currentSegment
  
  return {
    currentSegment,
    segmentFraction,
    fromNode: path[currentSegment],
    toNode: path[currentSegment + 1]
  }
}

// Generate animation keyframes for CZML
export function generateFlowCZML(flowId, path, startTime, duration) {
  // This would generate CZML for Cesium animation
  // Simplified for demo
  return {
    id: flowId,
    polyline: {
      positions: {
        references: path.map(p => `${p.id}#position`)
      },
      material: {
        polylineGlow: {
          glowPower: 0.25,
          color: {
            rgba: [0, 255, 136, 200]
          }
        }
      },
      width: 3
    }
  }
}

