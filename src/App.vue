<script setup>
import { ref, provide, onMounted } from 'vue'
import CesiumViewer from './components/CesiumViewer.vue'
import ControlPanel from './components/ControlPanel.vue'
import EntityInfoPanel from './components/EntityInfoPanel.vue'
import Legend from './components/Legend.vue'
import DataPipeline from './components/DataPipeline.vue'
import ErasureCodingDemo from './components/ErasureCodingDemo.vue'
import DataFlowAnimation from './components/DataFlowAnimation.vue'
import RelayConstellation from './components/RelayConstellation.vue'
import GuidedTour from './components/GuidedTour.vue'
import OrbitalRings from './components/OrbitalRings.vue'
import { useSimulationStore } from './stores/simulation'

const simulation = useSimulationStore()

const viewer = ref(null)
const selectedEntity = ref(null)
const isReady = ref(false)
const showUI = ref(false) // Hide UI until tour is dismissed

provide('viewer', viewer)
provide('selectedEntity', selectedEntity)
provide('showUI', showUI)

function setViewer(v) {
  viewer.value = v
  isReady.value = true
}

function selectEntity(entity) {
  selectedEntity.value = entity
  simulation.selectEntity(entity, entity?.type)
}

function clearSelection() {
  selectedEntity.value = null
  simulation.clearSelection()
}

function onTourEnd() {
  showUI.value = true
}

onMounted(() => {
  // Start simulation clock update
  setInterval(() => {
    if (simulation.isPlaying) {
      simulation.simulationTime = new Date()
    }
  }, 1000)
})
</script>

<template>
  <div class="app-container">
    <CesiumViewer 
      @viewer-ready="setViewer" 
      @entity-selected="selectEntity"
      @click-empty="clearSelection"
      :show-links="showUI"
    />
    
    <!-- Orbital ring overlays -->
    <OrbitalRings v-if="isReady" />
    
    <!-- Guided Tour (shows first) -->
    <GuidedTour v-if="isReady" @tour-ended="onTourEnd" />
    
    <!-- UI Overlays (hidden during welcome/tour) -->
    <template v-if="isReady && showUI">
      <ControlPanel />
      
      <EntityInfoPanel 
        v-if="selectedEntity" 
        :entity="selectedEntity" 
        @close="clearSelection" 
      />
      
      <Legend />
      
      <DataPipeline />
      
      <ErasureCodingDemo />
      
      <DataFlowAnimation />
      
      <RelayConstellation />
    </template>
  </div>
</template>

<style scoped>
.app-container {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}
</style>
