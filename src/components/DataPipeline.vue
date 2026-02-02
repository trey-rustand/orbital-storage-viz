<script setup>
import { ref, watch, onMounted, inject } from 'vue'
import * as Cesium from 'cesium'
import { useSimulationStore } from '../stores/simulation'
import { TIER_COLORS } from '../utils/cesiumConfig'

const simulation = useSimulationStore()
const viewer = inject('viewer')

const flowEntities = ref([])
const animationHandle = ref(null)

watch(() => simulation.activeDataFlows, (flows) => {
  updateFlowVisualization(flows)
}, { deep: true })

watch(() => simulation.uploadInProgress, (inProgress) => {
  if (inProgress) {
    startUploadAnimation()
  } else {
    stopUploadAnimation()
  }
})

function updateFlowVisualization(flows) {
  if (!viewer.value) return
  
  // Remove old flow entities
  flowEntities.value.forEach(entity => {
    viewer.value.entities.remove(entity)
  })
  flowEntities.value = []
  
  // Create new flow entities
  flows.forEach(flow => {
    createFlowEntity(flow)
  })
}

function createFlowEntity(flow) {
  if (!viewer.value) return
  
  const color = flow.type === 'upload' ? TIER_COLORS.ACTIVE_LINK : 
                flow.type === 'download' ? Cesium.Color.ORANGE : 
                Cesium.Color.CYAN
  
  // Create animated polyline
  const entity = viewer.value.entities.add({
    id: `flow-${flow.id}`,
    polyline: {
      positions: new Cesium.CallbackProperty(() => {
        // Return positions based on flow path
        return []
      }, false),
      width: 4,
      material: new Cesium.PolylineGlowMaterialProperty({
        glowPower: 0.3,
        color: color
      })
    }
  })
  
  flowEntities.value.push(entity)
}

function startUploadAnimation() {
  if (!viewer.value) return
  
  // Create pulsing effect for active upload
  let phase = 0
  
  animationHandle.value = setInterval(() => {
    phase += 0.1
    
    // Update any upload-related visual effects
    flowEntities.value.forEach(entity => {
      // Animate glow intensity
    })
  }, 50)
}

function stopUploadAnimation() {
  if (animationHandle.value) {
    clearInterval(animationHandle.value)
    animationHandle.value = null
  }
}

// Create data packet visualization
function createDataPacket(fromPosition, toPosition, duration = 2000) {
  if (!viewer.value) return
  
  const startTime = viewer.value.clock.currentTime
  const endTime = Cesium.JulianDate.addSeconds(startTime, duration / 1000, new Cesium.JulianDate())
  
  const position = new Cesium.SampledPositionProperty()
  position.addSample(startTime, fromPosition)
  position.addSample(endTime, toPosition)
  
  const packet = viewer.value.entities.add({
    position,
    point: {
      pixelSize: 6,
      color: Cesium.Color.LIME,
      outlineColor: Cesium.Color.WHITE,
      outlineWidth: 1
    },
    path: {
      resolution: 1,
      material: new Cesium.PolylineGlowMaterialProperty({
        glowPower: 0.2,
        color: Cesium.Color.LIME.withAlpha(0.6)
      }),
      width: 2,
      leadTime: 0,
      trailTime: duration / 1000
    }
  })
  
  // Remove after animation completes
  setTimeout(() => {
    if (viewer.value) {
      viewer.value.entities.remove(packet)
    }
  }, duration + 100)
  
  return packet
}

// Animate data transfer between entities
function animateDataTransfer(fromEntityId, toEntityId, options = {}) {
  if (!viewer.value) return
  
  const fromEntity = viewer.value.entities.getById(fromEntityId)
  const toEntity = viewer.value.entities.getById(toEntityId)
  
  if (!fromEntity || !toEntity) return
  
  const currentTime = viewer.value.clock.currentTime
  const fromPos = fromEntity.position.getValue(currentTime)
  const toPos = toEntity.position.getValue(currentTime)
  
  if (fromPos && toPos) {
    createDataPacket(fromPos, toPos, options.duration || 2000)
  }
}

// Expose animation function
defineExpose({
  animateDataTransfer,
  createDataPacket
})
</script>

<template>
  <!-- Data pipeline is rendered via Cesium entities, no DOM needed -->
  <div class="data-pipeline-overlay" v-if="simulation.uploadInProgress">
    <div class="upload-indicator">
      <div class="pulse-ring"></div>
      <span class="upload-label">Uploading...</span>
    </div>
  </div>
</template>

<style scoped>
.data-pipeline-overlay {
  position: absolute;
  bottom: 80px;
  right: 20px;
  pointer-events: none;
}

.upload-indicator {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-sm) var(--space-md);
  background: var(--color-bg-panel);
  border: 1px solid var(--color-geo);
  border-radius: var(--radius-md);
}

.pulse-ring {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--color-geo);
  animation: pulse-ring 1.5s ease-in-out infinite;
}

@keyframes pulse-ring {
  0% {
    box-shadow: 0 0 0 0 var(--color-geo-glow);
  }
  70% {
    box-shadow: 0 0 0 10px transparent;
  }
  100% {
    box-shadow: 0 0 0 0 transparent;
  }
}

.upload-label {
  font-size: 12px;
  color: var(--color-geo);
  font-weight: 500;
}
</style>

