<script setup>
import { onMounted, onUnmounted, inject, watch } from 'vue'
import * as Cesium from 'cesium'
import { TIER_COLORS } from '../utils/cesiumConfig'
import { ALTITUDES } from '../data/satellites'
import { useSimulationStore } from '../stores/simulation'

const viewer = inject('viewer')
const simulation = useSimulationStore()

const EARTH_RADIUS = 6371000 // meters

let rings = []
let labels = []

onMounted(() => {
  if (viewer.value) {
    createOrbitalRings()
  }
})

onUnmounted(() => {
  removeRings()
})

watch(() => viewer.value, (v) => {
  if (v) {
    createOrbitalRings()
  }
})

// Watch tier visibility to show/hide corresponding rings
watch(() => simulation.tierVisibility, (visibility) => {
  updateRingVisibility(visibility)
}, { deep: true })

function createOrbitalRings() {
  if (!viewer.value) return
  
  // LEO Ring - 800 km (pass altitude in km, will be converted in createRing)
  createRing('LEO', ALTITUDES.LEO, TIER_COLORS.LEO, 'LEO: 800 km')
  
  // MEO Ring - 12,000 km
  createRing('MEO', ALTITUDES.MEO, TIER_COLORS.MEO, 'MEO: 12,000 km')
  
  // GEO Ring - 35,786 km
  createRing('GEO', ALTITUDES.GEO, TIER_COLORS.GEO, 'GEO: 35,786 km')
}

function createRing(tier, altitudeKm, color, labelText) {
  // altitudeKm is in kilometers, convert to meters
  const altitudeMeters = altitudeKm * 1000
  const radius = EARTH_RADIUS + altitudeMeters
  
  // Create ring as an ellipse on the equatorial plane
  const positions = []
  for (let i = 0; i <= 360; i += 2) {
    const radians = Cesium.Math.toRadians(i)
    const x = radius * Math.cos(radians)
    const y = radius * Math.sin(radians)
    positions.push(new Cesium.Cartesian3(x, y, 0))
  }
  
  // Transform positions to Earth-centered coordinates
  const ring = viewer.value.entities.add({
    id: `orbital-ring-${tier}`,
    name: `${tier} Orbital Ring`,
    polyline: {
      positions: Cesium.Cartesian3.fromDegreesArrayHeights(
        generateRingPositions(altitudeKm)
      ),
      width: tier === 'GEO' ? 3 : 2,
      material: new Cesium.PolylineDashMaterialProperty({
        color: color.withAlpha(0.6),
        dashLength: tier === 'LEO' ? 8 : 16
      }),
      clampToGround: false
    },
    properties: {
      tier: tier,
      type: 'orbitalRing'
    }
  })
  rings.push(ring)
  
  // Add altitude label at one point on the ring
  const labelPosition = Cesium.Cartesian3.fromDegrees(0, 0, altitudeMeters)
  const label = viewer.value.entities.add({
    id: `orbital-label-${tier}`,
    position: labelPosition,
    label: {
      text: labelText,
      font: '14px Orbitron',
      fillColor: color,
      outlineColor: Cesium.Color.BLACK,
      outlineWidth: 3,
      style: Cesium.LabelStyle.FILL_AND_OUTLINE,
      horizontalOrigin: Cesium.HorizontalOrigin.LEFT,
      pixelOffset: new Cesium.Cartesian2(10, 0),
      scaleByDistance: new Cesium.NearFarScalar(1e6, 1, 1e8, 0.3),
      translucencyByDistance: new Cesium.NearFarScalar(5e6, 1, 1e8, 0.2)
    },
    point: {
      pixelSize: 6,
      color: color,
      outlineColor: Cesium.Color.WHITE,
      outlineWidth: 1
    },
    properties: {
      tier: tier,
      type: 'orbitalLabel'
    }
  })
  labels.push(label)
}

function generateRingPositions(altitudeKm) {
  // Generate positions for a ring at the equator at given altitude
  // altitudeKm is in kilometers, Cesium expects meters
  const altitudeMeters = altitudeKm * 1000
  const positions = []
  for (let lon = -180; lon <= 180; lon += 5) {
    positions.push(lon, 0, altitudeMeters) // lon, lat, alt in meters
  }
  return positions
}

function updateRingVisibility(visibility) {
  rings.forEach(ring => {
    const tier = ring.properties?.tier?.getValue()
    if (tier) {
      ring.show = visibility[tier] !== false
    }
  })
  
  labels.forEach(label => {
    const tier = label.properties?.tier?.getValue()
    if (tier) {
      label.show = visibility[tier] !== false
    }
  })
}

function removeRings() {
  rings.forEach(ring => {
    viewer.value?.entities.remove(ring)
  })
  labels.forEach(label => {
    viewer.value?.entities.remove(label)
  })
  rings = []
  labels = []
}
</script>

<template>
  <!-- Orbital rings are rendered in Cesium, no HTML needed -->
  <div></div>
</template>

