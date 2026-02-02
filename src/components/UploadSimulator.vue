<script setup>
import { ref, computed, watch, inject } from 'vue'
import { useSimulationStore } from '../stores/simulation'

const simulation = useSimulationStore()
const viewer = inject('viewer')

const isOpen = ref(false)
const selectedSize = ref(null)
const uploadPhase = ref(null)

const fileSizes = [
  { label: '1 MB', value: 1e6, estimatedTime: '2s' },
  { label: '100 MB', value: 1e8, estimatedTime: '15s' },
  { label: '1 GB', value: 1e9, estimatedTime: '2m' },
  { label: '10 GB', value: 1e10, estimatedTime: '20m' }
]

const phases = [
  { id: 'ground', label: 'Ground → LEO', icon: '📡', tier: 'leo' },
  { id: 'erasure', label: 'Erasure Encoding', icon: '⬢', tier: 'leo' },
  { id: 'distribute', label: 'Shard Distribution', icon: '🛰️', tier: 'leo' },
  { id: 'warm', label: 'Replicate → MEO', icon: '🔄', tier: 'meo' },
  { id: 'hot', label: 'Cache → GEO', icon: '⚡', tier: 'geo' },
  { id: 'confirm', label: 'Confirmation', icon: '✓', tier: 'complete' }
]

const currentPhaseIndex = computed(() => {
  return phases.findIndex(p => p.id === uploadPhase.value)
})

function startUpload(size) {
  selectedSize.value = size
  simulation.startUpload(size.value)
  runUploadSequence()
}

async function runUploadSequence() {
  for (let i = 0; i < phases.length; i++) {
    uploadPhase.value = phases[i].id
    
    // Simulate phase duration
    const phaseDuration = 800 + Math.random() * 400
    await new Promise(resolve => setTimeout(resolve, phaseDuration))
    
    // Update progress
    const progress = ((i + 1) / phases.length) * 100
    simulation.updateUploadProgress(progress)
  }
  
  // Complete
  uploadPhase.value = null
  selectedSize.value = null
  
  setTimeout(() => {
    isOpen.value = false
  }, 1500)
}

function cancelUpload() {
  simulation.updateUploadProgress(100)
  uploadPhase.value = null
  selectedSize.value = null
}
</script>

<template>
  <div class="upload-simulator">
    <!-- Trigger button -->
    <button 
      v-if="!isOpen"
      class="btn btn-primary upload-trigger"
      @click="isOpen = true"
    >
      <span class="btn-icon">📤</span>
      Upload Demo
    </button>
    
    <!-- Modal overlay -->
    <div v-if="isOpen" class="modal-overlay" @click.self="isOpen = false">
      <div class="modal panel">
        <div class="panel-header">
          <span>Upload Simulation</span>
          <button class="close-btn" @click="isOpen = false">×</button>
        </div>
        
        <!-- File size selection -->
        <div v-if="!simulation.uploadInProgress" class="size-selection">
          <p class="modal-description">
            Select a file size to simulate the full data pipeline:
          </p>
          <div class="size-grid">
            <button 
              v-for="size in fileSizes" 
              :key="size.value"
              class="size-option"
              @click="startUpload(size)"
            >
              <span class="size-value">{{ size.label }}</span>
              <span class="size-time">~{{ size.estimatedTime }}</span>
            </button>
          </div>
        </div>
        
        <!-- Upload in progress -->
        <div v-else class="upload-progress-view">
          <div class="file-info">
            <span class="file-size">{{ selectedSize?.label }}</span>
            <span class="file-status">Uploading...</span>
          </div>
          
          <!-- Phase progress -->
          <div class="phases">
            <div 
              v-for="(phase, index) in phases" 
              :key="phase.id"
              class="phase"
              :class="{
                'active': uploadPhase === phase.id,
                'complete': index < currentPhaseIndex,
                [phase.tier]: true
              }"
            >
              <div class="phase-icon">{{ phase.icon }}</div>
              <div class="phase-info">
                <span class="phase-label">{{ phase.label }}</span>
                <span class="phase-status" v-if="uploadPhase === phase.id">
                  Processing...
                </span>
                <span class="phase-status" v-else-if="index < currentPhaseIndex">
                  Complete
                </span>
              </div>
              <div class="phase-line" v-if="index < phases.length - 1"></div>
            </div>
          </div>
          
          <!-- Overall progress bar -->
          <div class="overall-progress">
            <div class="progress-bar">
              <div 
                class="progress-fill geo" 
                :style="{ width: simulation.uploadProgress + '%' }"
              ></div>
            </div>
            <span class="progress-percent">{{ simulation.uploadProgress.toFixed(0) }}%</span>
          </div>
          
          <button class="btn cancel-btn" @click="cancelUpload">
            Cancel
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.upload-trigger {
  position: absolute;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
}

.btn-icon {
  margin-right: var(--space-sm);
}

.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal {
  width: 400px;
  max-width: 90vw;
}

.close-btn {
  background: none;
  border: none;
  color: var(--color-text-muted);
  font-size: 20px;
  cursor: pointer;
}

.modal-description {
  font-size: 13px;
  color: var(--color-text-secondary);
  margin-bottom: var(--space-md);
}

.size-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-md);
}

.size-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-xs);
  padding: var(--space-lg);
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.size-option:hover {
  border-color: var(--color-geo);
  background: var(--color-geo-glow);
}

.size-value {
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.size-time {
  font-size: 11px;
  color: var(--color-text-muted);
}

.upload-progress-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.file-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--space-sm);
  background: var(--color-bg-secondary);
  border-radius: var(--radius-sm);
}

.file-size {
  font-family: var(--font-display);
  font-weight: 600;
  color: var(--color-text-primary);
}

.file-status {
  font-size: 12px;
  color: var(--color-geo);
}

.phases {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.phase {
  display: flex;
  align-items: flex-start;
  gap: var(--space-sm);
  padding: var(--space-sm) 0;
  position: relative;
  opacity: 0.4;
}

.phase.complete,
.phase.active {
  opacity: 1;
}

.phase.active .phase-icon {
  animation: pulse 1s ease-in-out infinite;
}

.phase-icon {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  background: var(--color-bg-secondary);
  border-radius: 50%;
  border: 2px solid var(--color-border);
  z-index: 1;
}

.phase.leo .phase-icon { border-color: var(--color-leo); }
.phase.meo .phase-icon { border-color: var(--color-meo); }
.phase.geo .phase-icon { border-color: var(--color-geo); }
.phase.complete .phase-icon { 
  border-color: var(--color-active);
  background: var(--color-active);
}

.phase-info {
  display: flex;
  flex-direction: column;
  padding-top: 4px;
}

.phase-label {
  font-size: 13px;
  color: var(--color-text-primary);
}

.phase-status {
  font-size: 11px;
  color: var(--color-text-muted);
}

.phase.active .phase-status {
  color: var(--color-geo);
}

.phase-line {
  position: absolute;
  left: 15px;
  top: 40px;
  width: 2px;
  height: 20px;
  background: var(--color-border);
}

.phase.complete .phase-line {
  background: var(--color-active);
}

.overall-progress {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  margin-top: var(--space-md);
}

.overall-progress .progress-bar {
  flex: 1;
}

.progress-percent {
  font-family: var(--font-mono);
  font-size: 14px;
  color: var(--color-geo);
  width: 48px;
  text-align: right;
}

.cancel-btn {
  align-self: center;
  margin-top: var(--space-sm);
}
</style>

