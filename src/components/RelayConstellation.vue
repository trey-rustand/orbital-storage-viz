<script setup>
import { ref, watch, onMounted, inject, computed } from 'vue'
import * as Cesium from 'cesium'
import { useSimulationStore } from '../stores/simulation'
import { RELAY_SATELLITES } from '../data/satellites'
import { TIER_COLORS } from '../utils/cesiumConfig'

const simulation = useSimulationStore()
const viewer = inject('viewer')

const interSatLinks = ref([])
const showLinks = ref(true)

// Calculate which relay satellites should be linked
function calculateInterSatLinks() {
  if (!viewer.value) return []
  
  const currentTime = viewer.value.clock.currentTime
  const links = []
  
  // Create mesh network between adjacent relay satellites
  for (let i = 0; i < RELAY_SATELLITES.length; i++) {
    const nextIndex = (i + 1) % RELAY_SATELLITES.length
    
    links.push({
      id: `isl-${i}-${nextIndex}`,
      from: RELAY_SATELLITES[i].id,
      to: RELAY_SATELLITES[nextIndex].id,
      type: 'laser'
    })
  }
  
  return links
}

// Update inter-satellite link visualization
function updateLinkVisualization() {
  if (!viewer.value || !showLinks.value) return
  
  // Remove old links
  interSatLinks.value.forEach(link => {
    viewer.value.entities.removeById(link)
  })
  interSatLinks.value = []
  
  const links = calculateInterSatLinks()
  
  links.forEach(link => {
    const fromEntity = viewer.value.entities.getById(link.from)
    const toEntity = viewer.value.entities.getById(link.to)
    
    if (fromEntity && toEntity) {
      const linkEntity = viewer.value.entities.add({
        id: link.id,
        polyline: {
          positions: new Cesium.CallbackProperty(() => {
            const time = viewer.value.clock.currentTime
            const fromPos = fromEntity.position?.getValue(time)
            const toPos = toEntity.position?.getValue(time)
            
            if (fromPos && toPos) {
              return [fromPos, toPos]
            }
            return []
          }, false),
          width: 1,
          material: new Cesium.PolylineDashMaterialProperty({
            color: TIER_COLORS.RELAY.withAlpha(0.4),
            dashLength: 16
          })
        }
      })
      
      interSatLinks.value.push(link.id)
    }
  })
}

onMounted(() => {
  // Wait for viewer to be ready
  const checkViewer = setInterval(() => {
    if (viewer.value) {
      updateLinkVisualization()
      clearInterval(checkViewer)
    }
  }, 500)
})

watch(showLinks, (show) => {
  if (show) {
    updateLinkVisualization()
  } else {
    interSatLinks.value.forEach(linkId => {
      viewer.value?.entities.removeById(linkId)
    })
    interSatLinks.value = []
  }
})
</script>

<template>
  <!-- Relay constellation is rendered via Cesium entities -->
</template>

