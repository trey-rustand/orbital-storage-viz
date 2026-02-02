<script setup>
import { computed, ref } from 'vue'
import { useSimulationStore } from '../stores/simulation'

const simulation = useSimulationStore()
const showDetails = ref(false)

const shards = computed(() => {
  return [
    { id: 1, name: 'Shard 1', satellite: 'LEO-1', available: simulation.shardVisibility.shard1 },
    { id: 2, name: 'Shard 2', satellite: 'LEO-2', available: simulation.shardVisibility.shard2 },
    { id: 3, name: 'Shard 3', satellite: 'LEO-5', available: simulation.shardVisibility.shard3 },
    { id: 4, name: 'Shard 4', satellite: 'LEO-6', available: simulation.shardVisibility.shard4 }
  ]
})

const availableCount = computed(() => {
  return Object.values(simulation.shardVisibility).filter(Boolean).length
})

const canRecover = computed(() => availableCount.value >= 3)

const statusText = computed(() => {
  if (availableCount.value === 4) return 'All shards available'
  if (availableCount.value === 3) return 'Degraded - 1 shard missing (recoverable)'
  if (availableCount.value === 2) return 'Critical - 2 shards missing (recoverable with parity)'
  return 'DATA LOSS - Too many shards missing'
})

const statusClass = computed(() => {
  if (availableCount.value >= 3) return 'status-ok'
  if (availableCount.value === 2) return 'status-warning'
  return 'status-error'
})
</script>

<template>
  <div class="erasure-coding-panel panel" v-if="showDetails">
    <div class="panel-header">
      <span>Erasure Coding (4,2)</span>
      <button class="close-btn" @click="showDetails = false">×</button>
    </div>
    
    <div class="code-explanation">
      <p>Data is split into <strong>4 data shards</strong> distributed across LEO satellites.</p>
      <p><strong>2 parity shards</strong> allow recovery if any 2 shards are lost.</p>
    </div>
    
    <div class="shard-visualization">
      <div class="data-block">
        <div class="block-label">Original Data</div>
        <div class="block-visual">
          <div class="data-stripe" v-for="i in 8" :key="i"></div>
        </div>
      </div>
      
      <div class="split-arrow">↓ Split + Encode</div>
      
      <div class="shard-row">
        <div 
          v-for="shard in shards" 
          :key="shard.id"
          class="shard-block"
          :class="{ 'unavailable': !shard.available }"
          @click="simulation.toggleShard(shard.id)"
        >
          <div class="shard-visual">
            <div class="shard-stripe" v-for="i in 2" :key="i"></div>
          </div>
          <div class="shard-label">{{ shard.name }}</div>
          <div class="shard-satellite">{{ shard.satellite }}</div>
          <div class="shard-status">
            {{ shard.available ? '✓' : '✗' }}
          </div>
        </div>
      </div>
      
      <div class="parity-row">
        <div class="parity-block">
          <div class="shard-label">Parity 1</div>
          <div class="shard-satellite">LEO-3</div>
        </div>
        <div class="parity-block">
          <div class="shard-label">Parity 2</div>
          <div class="shard-satellite">LEO-7</div>
        </div>
      </div>
    </div>
    
    <div class="recovery-status" :class="statusClass">
      <span class="status-icon">{{ canRecover ? '✓' : '⚠' }}</span>
      <span class="status-text">{{ statusText }}</span>
    </div>
    
    <div class="recovery-demo" v-if="availableCount < 4 && canRecover">
      <button class="btn btn-primary" @click="simulateRecovery">
        Simulate Recovery
      </button>
    </div>
  </div>
  
  <!-- Mini toggle button when collapsed -->
  <button 
    v-if="!showDetails" 
    class="erasure-toggle btn"
    @click="showDetails = true"
  >
    <span class="ec-icon">⬢</span>
    <span>Erasure Coding</span>
  </button>
</template>

<script>
function simulateRecovery() {
  // Animation would show reconstruction process
}
</script>

<style scoped>
.erasure-coding-panel {
  position: absolute;
  bottom: 20px;
  right: 20px;
  width: 320px;
}

.erasure-toggle {
  position: absolute;
  bottom: 80px;
  right: 20px;
}

.ec-icon {
  font-size: 16px;
  color: var(--color-leo);
}

.code-explanation {
  font-size: 12px;
  color: var(--color-text-secondary);
  margin-bottom: var(--space-md);
  line-height: 1.5;
}

.code-explanation strong {
  color: var(--color-leo);
}

.shard-visualization {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.data-block {
  text-align: center;
}

.block-label {
  font-size: 11px;
  color: var(--color-text-muted);
  margin-bottom: var(--space-xs);
}

.block-visual {
  display: flex;
  gap: 2px;
  justify-content: center;
}

.data-stripe {
  width: 20px;
  height: 24px;
  background: var(--color-geo);
  border-radius: 2px;
}

.split-arrow {
  text-align: center;
  font-size: 11px;
  color: var(--color-text-muted);
}

.shard-row {
  display: flex;
  gap: var(--space-sm);
  justify-content: center;
}

.shard-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--space-sm);
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-leo);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.shard-block:hover {
  background: var(--color-leo-glow);
}

.shard-block.unavailable {
  opacity: 0.4;
  border-color: var(--color-error);
}

.shard-block.unavailable .shard-status {
  color: var(--color-error);
}

.shard-visual {
  display: flex;
  gap: 2px;
  margin-bottom: var(--space-xs);
}

.shard-stripe {
  width: 16px;
  height: 20px;
  background: var(--color-leo);
  border-radius: 2px;
}

.shard-label {
  font-size: 10px;
  color: var(--color-text-primary);
}

.shard-satellite {
  font-size: 9px;
  color: var(--color-text-muted);
}

.shard-status {
  font-size: 14px;
  color: var(--color-leo);
}

.parity-row {
  display: flex;
  gap: var(--space-sm);
  justify-content: center;
}

.parity-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--space-xs) var(--space-sm);
  background: var(--color-bg-secondary);
  border: 1px dashed var(--color-meo);
  border-radius: var(--radius-sm);
}

.parity-block .shard-label {
  color: var(--color-meo);
}

.recovery-status {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-sm);
  border-radius: var(--radius-sm);
  margin-top: var(--space-md);
}

.recovery-status.status-ok {
  background: var(--color-geo-glow);
  color: var(--color-geo);
}

.recovery-status.status-warning {
  background: var(--color-meo-glow);
  color: var(--color-meo);
}

.recovery-status.status-error {
  background: rgba(255, 68, 102, 0.2);
  color: var(--color-error);
}

.status-icon {
  font-size: 16px;
}

.status-text {
  font-size: 12px;
}

.recovery-demo {
  margin-top: var(--space-md);
}

.recovery-demo .btn {
  width: 100%;
}
</style>

