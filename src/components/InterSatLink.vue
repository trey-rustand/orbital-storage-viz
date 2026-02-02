<script setup>
import { ref, watch, computed, inject } from 'vue'
import * as Cesium from 'cesium'
import { useSimulationStore } from '../stores/simulation'

const props = defineProps({
  fromEntityId: String,
  toEntityId: String,
  type: {
    type: String,
    default: 'laser' // 'laser' | 'radio'
  },
  active: {
    type: Boolean,
    default: true
  },
  dataFlowing: {
    type: Boolean,
    default: false
  }
})

const viewer = inject('viewer')
const simulation = useSimulationStore()

const linkEntity = ref(null)
const packetEntities = ref([])

// Get link color based on type and state
const linkColor = computed(() => {
  if (!props.active) {
    return Cesium.Color.GRAY.withAlpha(0.2)
  }
  
  if (props.dataFlowing) {
    return Cesium.Color.LIME.withAlpha(0.8)
  }
  
  switch (props.type) {
    case 'laser':
      return Cesium.Color.fromCssColorString('#8866ff').withAlpha(0.5)
    case 'radio':
      return Cesium.Color.fromCssColorString('#4da6ff').withAlpha(0.5)
    default:
      return Cesium.Color.WHITE.withAlpha(0.3)
  }
})

// Create animated data packet
function createDataPacket(fromPos, toPos) {
  if (!viewer.value) return
  
  const duration = 1500 // ms
  const startTime = viewer.value.clock.currentTime
  const endTime = Cesium.JulianDate.addSeconds(startTime, duration / 1000, new Cesium.JulianDate())
  
  const position = new Cesium.SampledPositionProperty()
  position.addSample(startTime, fromPos)
  position.addSample(endTime, toPos)
  position.setInterpolationOptions({
    interpolationDegree: 1,
    interpolationAlgorithm: Cesium.LinearApproximation
  })
  
  const packet = viewer.value.entities.add({
    position,
    point: {
      pixelSize: 4,
      color: Cesium.Color.LIME,
      outlineColor: Cesium.Color.WHITE,
      outlineWidth: 1
    }
  })
  
  packetEntities.value.push(packet)
  
  // Remove after animation
  setTimeout(() => {
    if (viewer.value) {
      viewer.value.entities.remove(packet)
      const index = packetEntities.value.indexOf(packet)
      if (index > -1) {
        packetEntities.value.splice(index, 1)
      }
    }
  }, duration + 100)
}

// Watch for data flow state changes
watch(() => props.dataFlowing, (flowing) => {
  if (flowing && viewer.value) {
    // Start sending packets
    const sendPackets = setInterval(() => {
      if (!props.dataFlowing) {
        clearInterval(sendPackets)
        return
      }
      
      const fromEntity = viewer.value.entities.getById(props.fromEntityId)
      const toEntity = viewer.value.entities.getById(props.toEntityId)
      
      if (fromEntity && toEntity) {
        const time = viewer.value.clock.currentTime
        const fromPos = fromEntity.position?.getValue(time)
        const toPos = toEntity.position?.getValue(time)
        
        if (fromPos && toPos) {
          createDataPacket(fromPos, toPos)
        }
      }
    }, 200)
  }
})

defineExpose({
  createDataPacket
})
</script>

<template>
  <!-- Rendered via Cesium entities -->
</template>

