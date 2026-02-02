<script setup>
import { ref, computed } from 'vue'
import { useSimulationStore } from '../stores/simulation'

const simulation = useSimulationStore()

const speeds = [1, 10, 100, 1000]

const formattedTime = computed(() => {
  return simulation.simulationTime.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
})

function formatFileSize(bytes) {
  if (bytes >= 1e9) return (bytes / 1e9).toFixed(1) + ' GB'
  if (bytes >= 1e6) return (bytes / 1e6).toFixed(1) + ' MB'
  return bytes + ' bytes'
}

function startUploadDemo(size) {
  simulation.startUpload(size)
  simulateUpload()
}

function simulateUpload() {
  let progress = 0
  const interval = setInterval(() => {
    progress += Math.random() * 5 + 2
    simulation.updateUploadProgress(progress)
    
    if (progress >= 100) {
      clearInterval(interval)
    }
  }, 100)
}
</script>

<template>
  <div class="control-panel panel">
    <div class="panel-header">Mission Control</div>
    
    <!-- Stats -->
    <div class="stats-row">
      <div class="stat">
        <span class="stat-label">Data Stored</span>
        <span class="stat-value">{{ simulation.stats.totalDataStored }}</span>
      </div>
      <div class="stat">
        <span class="stat-label">Active Links</span>
        <span class="stat-value text-active">{{ simulation.stats.activeConnections }}</span>
      </div>
    </div>
    
    <div class="stats-row">
      <div class="stat">
        <span class="stat-label">Cache Hit Rate</span>
        <span class="stat-value" :class="simulation.cacheMode === 'hit' ? 'text-geo' : 'text-error'">
          {{ simulation.stats.cacheHitRate }}%
        </span>
      </div>
      <div class="stat">
        <span class="stat-label">Avg Latency</span>
        <span class="stat-value">{{ simulation.stats.averageLatency }}ms</span>
      </div>
    </div>
    
    <!-- Time Controls -->
    <div class="section">
      <div class="section-title">Time Control</div>
      <div class="time-display">{{ formattedTime }}</div>
      
      <div class="time-controls">
        <button 
          class="btn btn-icon" 
          @click="simulation.togglePlayPause()"
          :title="simulation.isPlaying ? 'Pause' : 'Play'"
        >
          {{ simulation.isPlaying ? '⏸' : '▶' }}
        </button>
        
        <div class="speed-buttons">
          <button 
            v-for="speed in speeds" 
            :key="speed"
            class="btn"
            :class="{ 'btn-primary': simulation.simulationSpeed === speed }"
            @click="simulation.setSpeed(speed)"
          >
            {{ speed }}x
          </button>
        </div>
      </div>
    </div>
    
    <!-- Cache Mode Toggle -->
    <div class="section">
      <div class="section-title">Cache Scenario</div>
      <div class="toggle-buttons">
        <button 
          class="btn"
          :class="{ 'cache-hit': simulation.cacheMode === 'hit' }"
          @click="simulation.setCacheMode('hit')"
        >
          Cache Hit
        </button>
        <button 
          class="btn"
          :class="{ 'cache-miss': simulation.cacheMode === 'miss' }"
          @click="simulation.setCacheMode('miss')"
        >
          Cache Miss
        </button>
      </div>
      <p class="hint" v-if="simulation.cacheMode === 'hit'">
        Data served from LEO edge (~5ms)
      </p>
      <p class="hint" v-else>
        Cache miss - fetching from GEO origin (~240ms)
      </p>
    </div>
    
    <!-- Upload Simulation -->
    <div class="section">
      <div class="section-title">Upload Simulation</div>
      
      <div v-if="simulation.uploadInProgress" class="upload-progress">
        <div class="progress-bar">
          <div 
            class="progress-fill geo" 
            :style="{ width: simulation.uploadProgress + '%' }"
          ></div>
        </div>
        <span class="progress-text">
          {{ simulation.uploadProgress.toFixed(0) }}%
        </span>
      </div>
      
      <div v-else class="upload-buttons">
        <button class="btn" @click="startUploadDemo(1e6)">1 MB</button>
        <button class="btn" @click="startUploadDemo(1e8)">100 MB</button>
        <button class="btn" @click="startUploadDemo(1e9)">1 GB</button>
        <button class="btn" @click="startUploadDemo(1e10)">10 GB</button>
      </div>
    </div>
    
    <!-- Erasure Coding Demo -->
    <div class="section">
      <div class="section-title">Erasure Coding</div>
      <div class="shard-grid">
        <div 
          v-for="i in 4" 
          :key="i"
          class="shard"
          :class="{ 'available': simulation.shardVisibility[`shard${i}`], 'unavailable': !simulation.shardVisibility[`shard${i}`] }"
          @click="simulation.toggleShard(i)"
        >
          <span class="shard-label">Shard {{ i }}</span>
          <span class="shard-status">
            {{ simulation.shardVisibility[`shard${i}`] ? '●' : '○' }}
          </span>
        </div>
      </div>
      <p class="hint">
        {{ Object.values(simulation.shardVisibility).filter(Boolean).length }}/4 shards available
        <span v-if="Object.values(simulation.shardVisibility).filter(Boolean).length >= 3" class="text-active">
          (recoverable)
        </span>
        <span v-else class="text-error">
          (data loss!)
        </span>
      </p>
    </div>
  </div>
</template>

<style scoped>
.control-panel {
  position: absolute;
  top: 20px;
  left: 20px;
  width: 280px;
  max-height: calc(100vh - 40px);
  overflow-y: auto;
}

.stats-row {
  display: flex;
  gap: var(--space-md);
  margin-bottom: var(--space-md);
}

.stats-row .stat {
  flex: 1;
}

.section {
  margin-top: var(--space-lg);
  padding-top: var(--space-md);
  border-top: 1px solid var(--color-border);
}

.section-title {
  font-size: 11px;
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: var(--space-sm);
}

.time-display {
  font-family: var(--font-mono);
  font-size: 14px;
  color: var(--color-text-primary);
  margin-bottom: var(--space-sm);
}

.time-controls {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.speed-buttons {
  display: flex;
  gap: 4px;
}

.speed-buttons .btn {
  padding: 4px 8px;
  font-size: 11px;
}

.toggle-buttons {
  display: flex;
  gap: var(--space-sm);
}

.toggle-buttons .btn {
  flex: 1;
}

.toggle-buttons .cache-hit {
  background: var(--color-geo-glow);
  border-color: var(--color-geo);
  color: var(--color-geo);
}

.toggle-buttons .cache-miss {
  background: rgba(255, 68, 102, 0.2);
  border-color: var(--color-error);
  color: var(--color-error);
}

.hint {
  font-size: 11px;
  color: var(--color-text-muted);
  margin-top: var(--space-sm);
}

.upload-progress {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.upload-progress .progress-bar {
  flex: 1;
}

.progress-text {
  font-size: 12px;
  font-family: var(--font-mono);
  color: var(--color-geo);
  width: 40px;
  text-align: right;
}

.upload-buttons {
  display: flex;
  gap: 4px;
}

.upload-buttons .btn {
  flex: 1;
  padding: 6px;
  font-size: 11px;
}

.shard-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-sm);
}

.shard {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--space-sm);
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.shard.available {
  border-color: var(--color-leo);
}

.shard.available .shard-status {
  color: var(--color-leo);
}

.shard.unavailable {
  opacity: 0.5;
}

.shard.unavailable .shard-status {
  color: var(--color-error);
}

.shard-label {
  font-size: 11px;
  color: var(--color-text-secondary);
}

.shard-status {
  font-size: 14px;
}
</style>

