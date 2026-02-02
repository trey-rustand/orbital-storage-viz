<script setup>
import { ref, onMounted, onUnmounted, watch, inject } from 'vue'
import * as Cesium from 'cesium'
import { createViewer, TIER_COLORS, SATELLITE_SIZES } from '../utils/cesiumConfig'
import { LEO_SATELLITES, MEO_SATELLITES, GEO_SATELLITES, RELAY_SATELLITES, ALTITUDES, getSatelliteTier } from '../data/satellites'
import { GROUND_STATIONS } from '../data/groundStations'
import { createCallbackPosition, getGeoPosition, isVisible } from '../utils/orbitPropagator'
import { useSimulationStore } from '../stores/simulation'

const props = defineProps({
  showLinks: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['viewer-ready', 'entity-selected', 'click-empty'])

const containerRef = ref(null)
const viewer = ref(null)
const simulation = useSimulationStore()

// Entity collections
const satellites = ref([])
const groundStations = ref([])
const dataLinks = ref([])

onMounted(() => {
  initViewer()
})

onUnmounted(() => {
  if (viewer.value) {
    viewer.value.destroy()
  }
})

function initViewer() {
  viewer.value = createViewer(containerRef.value)
  emit('viewer-ready', viewer.value)
  
  // Add all orbital layers
  addLEOSatellites()
  addMEOSatellites()
  addGEOSatellites()
  addRelaySatellites()
  addGroundStations()
  
  // Setup click handler
  setupClickHandler()
  
  // Start visibility checking
  startVisibilityLoop()
}

function addLEOSatellites() {
  LEO_SATELLITES.forEach(sat => {
    const entity = viewer.value.entities.add({
      id: sat.id,
      name: sat.name,
      position: createCallbackPosition(sat, ALTITUDES.LEO),
      billboard: {
        image: '/icons/satellite-leo.svg',
        width: 20,
        height: 20,
        scaleByDistance: new Cesium.NearFarScalar(1e6, 1.5, 5e7, 0.3),
        translucencyByDistance: new Cesium.NearFarScalar(1e6, 1, 8e7, 0.2)
      },
      label: {
        text: sat.name,
        font: '11px Orbitron',
        fillColor: TIER_COLORS.LEO,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 2,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        verticalOrigin: Cesium.VerticalOrigin.TOP,
        pixelOffset: new Cesium.Cartesian2(0, 20),
        scaleByDistance: new Cesium.NearFarScalar(1e6, 1, 3e7, 0),
        translucencyByDistance: new Cesium.NearFarScalar(1e6, 1, 3e7, 0)
      },
      properties: {
        type: 'satellite',
        tier: 'LEO',
        ...sat
      }
    })
    satellites.value.push(entity)
  })
}

function addMEOSatellites() {
  MEO_SATELLITES.forEach(sat => {
    const entity = viewer.value.entities.add({
      id: sat.id,
      name: sat.name,
      position: createCallbackPosition(sat, ALTITUDES.MEO),
      billboard: {
        image: '/icons/satellite-meo.svg',
        width: 24,
        height: 24,
        scaleByDistance: new Cesium.NearFarScalar(1e6, 1.5, 8e7, 0.4),
        translucencyByDistance: new Cesium.NearFarScalar(1e6, 1, 1e8, 0.3)
      },
      label: {
        text: sat.name,
        font: '12px Orbitron',
        fillColor: TIER_COLORS.MEO,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 2,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        verticalOrigin: Cesium.VerticalOrigin.TOP,
        pixelOffset: new Cesium.Cartesian2(0, 24),
        scaleByDistance: new Cesium.NearFarScalar(1e6, 1, 5e7, 0),
        translucencyByDistance: new Cesium.NearFarScalar(1e6, 1, 5e7, 0)
      },
      properties: {
        type: 'satellite',
        tier: 'MEO',
        ...sat
      }
    })
    satellites.value.push(entity)
  })
}

function addGEOSatellites() {
  GEO_SATELLITES.forEach(sat => {
    const position = getGeoPosition(sat)
    
    const entity = viewer.value.entities.add({
      id: sat.id,
      name: sat.name,
      position,
      billboard: {
        image: '/icons/satellite-geo.svg',
        width: 32,
        height: 32,
        scaleByDistance: new Cesium.NearFarScalar(1e6, 1.5, 1e8, 0.6),
        translucencyByDistance: new Cesium.NearFarScalar(1e6, 1, 1.5e8, 0.4)
      },
      label: {
        text: sat.name,
        font: '13px Orbitron',
        fillColor: TIER_COLORS.GEO,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 2,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        verticalOrigin: Cesium.VerticalOrigin.TOP,
        pixelOffset: new Cesium.Cartesian2(0, 32),
        scaleByDistance: new Cesium.NearFarScalar(1e6, 1, 8e7, 0.5)
      },
      properties: {
        type: 'satellite',
        tier: 'GEO',
        ...sat
      }
    })
    satellites.value.push(entity)
  })
}

function addRelaySatellites() {
  RELAY_SATELLITES.forEach(sat => {
    const entity = viewer.value.entities.add({
      id: sat.id,
      name: sat.name,
      position: createCallbackPosition(sat, 550), // Starlink altitude
      point: {
        pixelSize: SATELLITE_SIZES.RELAY,
        color: TIER_COLORS.RELAY,
        outlineColor: Cesium.Color.WHITE.withAlpha(0.3),
        outlineWidth: 1,
        scaleByDistance: new Cesium.NearFarScalar(1e6, 1.5, 1e8, 0.3)
      },
      properties: {
        type: 'satellite',
        tier: 'RELAY',
        ...sat
      }
    })
    satellites.value.push(entity)
  })
}

function addGroundStations() {
  GROUND_STATIONS.forEach(station => {
    const position = Cesium.Cartesian3.fromDegrees(
      station.longitude,
      station.latitude,
      station.elevation
    )
    
    const entity = viewer.value.entities.add({
      id: station.id,
      name: station.name,
      position,
      point: {
        pixelSize: 10,
        color: TIER_COLORS.GROUND,
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND
      },
      label: {
        text: station.name,
        font: '11px Space Mono',
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 2,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        verticalOrigin: Cesium.VerticalOrigin.TOP,
        pixelOffset: new Cesium.Cartesian2(0, 12),
        scaleByDistance: new Cesium.NearFarScalar(1e5, 1, 1e7, 0),
        translucencyByDistance: new Cesium.NearFarScalar(1e5, 1, 1e7, 0)
      },
      properties: {
        type: 'groundStation',
        ...station
      }
    })
    groundStations.value.push(entity)
  })
}

function addOrbitPath(satellite, altitude, color) {
  // Create orbit path for visualization
  const positions = []
  const startTime = new Date()
  const period = altitude === ALTITUDES.LEO ? 5400 : 43200 // seconds
  
  for (let i = 0; i <= 360; i += 5) {
    const time = new Date(startTime.getTime() + (i / 360) * period * 1000)
    const pos = createCallbackPosition(satellite, altitude)
    // We'll use the current position for path indication
  }
  
  // Add as a polyline entity showing orbital plane
  viewer.value.entities.add({
    id: `orbit-${satellite.id}`,
    polyline: {
      positions: new Cesium.CallbackProperty(() => {
        const points = []
        const now = viewer.value.clock.currentTime
        const jsNow = Cesium.JulianDate.toDate(now)
        
        for (let i = 0; i < 360; i += 10) {
          const futureTime = new Date(jsNow.getTime() + (i / 360) * 5400 * 1000)
          // Simplified orbital path - just show a circle at altitude
        }
        return points
      }, false),
      width: 1,
      material: color.withAlpha(0.2)
    }
  })
}

function setupClickHandler() {
  const handler = new Cesium.ScreenSpaceEventHandler(viewer.value.scene.canvas)
  
  handler.setInputAction((click) => {
    const picked = viewer.value.scene.pick(click.position)
    
    if (Cesium.defined(picked) && Cesium.defined(picked.id)) {
      const entity = picked.id
      const properties = entity.properties
      
      if (properties) {
        const entityData = {
          id: entity.id,
          name: entity.name,
          type: properties.type?.getValue(),
          tier: properties.tier?.getValue(),
          ...Object.fromEntries(
            Object.keys(properties).map(key => [key, properties[key]?.getValue()])
          )
        }
        
        simulation.selectEntity(entityData, entityData.type)
        emit('entity-selected', entityData)
      }
    } else {
      simulation.clearSelection()
      emit('click-empty')
    }
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK)
}

function startVisibilityLoop() {
  // Update visibility every second
  setInterval(() => {
    updateVisibleLinks()
  }, 1000)
}

function updateVisibleLinks() {
  const links = []
  const currentTime = viewer.value.clock.currentTime
  
  groundStations.value.forEach(gs => {
    const gsPosition = gs.position.getValue(currentTime)
    if (!gsPosition) return
    
    satellites.value.forEach(sat => {
      const satPosition = sat.position?.getValue(currentTime)
      if (!satPosition) return
      
      const tier = sat.properties?.tier?.getValue()
      if (tier === 'LEO' || tier === 'MEO') {
        if (isVisible(satPosition, gsPosition)) {
          links.push({
            groundStation: gs.id,
            satellite: sat.id,
            tier
          })
        }
      }
    })
  })
  
  simulation.updateVisibleLinks(links)
  updateLinkVisualization(links)
}

function updateLinkVisualization(links) {
  // Remove old links
  dataLinks.value.forEach(link => {
    viewer.value.entities.remove(link)
  })
  dataLinks.value = []
  
  // Only show links if enabled
  if (!props.showLinks) return
  
  // Add new links
  links.forEach(link => {
    const gs = groundStations.value.find(g => g.id === link.groundStation)
    const sat = satellites.value.find(s => s.id === link.satellite)
    
    if (gs && sat) {
      const color = link.tier === 'LEO' ? TIER_COLORS.LEO : TIER_COLORS.MEO
      
      const linkEntity = viewer.value.entities.add({
        id: `link-${link.groundStation}-${link.satellite}`,
        polyline: {
          positions: new Cesium.CallbackProperty(() => {
            const time = viewer.value.clock.currentTime
            return [
              gs.position.getValue(time),
              sat.position.getValue(time)
            ]
          }, false),
          width: 2,
          material: new Cesium.PolylineGlowMaterialProperty({
            glowPower: 0.2,
            color: color.withAlpha(0.6)
          })
        }
      })
      dataLinks.value.push(linkEntity)
    }
  })
}

// Watch for simulation speed changes
watch(() => simulation.simulationSpeed, (speed) => {
  if (viewer.value) {
    viewer.value.clock.multiplier = speed
  }
})

// Watch for play/pause
watch(() => simulation.isPlaying, (playing) => {
  if (viewer.value) {
    viewer.value.clock.shouldAnimate = playing
  }
})

// Watch for tier visibility changes
watch(() => simulation.tierVisibility, (visibility) => {
  updateTierVisibility(visibility)
}, { deep: true })

function updateTierVisibility(visibility) {
  if (!viewer.value) return
  
  satellites.value.forEach(entity => {
    const tier = entity.properties?.tier?.getValue()
    if (tier && visibility[tier] !== undefined) {
      entity.show = visibility[tier]
    }
  })
  
  groundStations.value.forEach(entity => {
    entity.show = visibility.GROUND !== false
  })
}
</script>

<template>
  <div ref="containerRef" class="cesium-container"></div>
</template>

<style scoped>
.cesium-container {
  width: 100%;
  height: 100%;
}
</style>

