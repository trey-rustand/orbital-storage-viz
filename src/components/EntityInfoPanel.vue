<script setup>
import { computed } from 'vue'
import { useSimulationStore } from '../stores/simulation'

const props = defineProps({
  entity: Object
})

const emit = defineEmits(['close'])

const simulation = useSimulationStore()

const tierClass = computed(() => {
  return props.entity?.tier?.toLowerCase() || ''
})

const latencyInfo = computed(() => {
  switch (props.entity?.tier) {
    case 'GEO': return { value: '~240ms', label: 'Round-trip latency' }
    case 'MEO': return { value: '~80-120ms', label: 'Round-trip latency' }
    case 'LEO': return { value: '~10-30ms', label: 'When visible' }
    default: return null
  }
})

const visibilityInfo = computed(() => {
  switch (props.entity?.tier) {
    case 'GEO': return 'Always visible from coverage region'
    case 'MEO': return 'Visible 2-4 hours per pass'
    case 'LEO': return '10-15 minutes per pass'
    default: return null
  }
})

const activeConnections = computed(() => {
  if (props.entity?.type === 'groundStation') {
    return simulation.visibleLinks.filter(l => l.groundStation === props.entity.id).length
  }
  if (props.entity?.type === 'satellite') {
    return simulation.visibleLinks.filter(l => l.satellite === props.entity.id).length
  }
  return 0
})
</script>

<template>
  <div class="entity-panel panel" v-if="entity">
    <div class="panel-header">
      <span>{{ entity.name }}</span>
      <button class="close-btn" @click="emit('close')">×</button>
    </div>
    
    <!-- Satellite Info -->
    <template v-if="entity.type === 'satellite'">
      <div class="tier-row">
        <span class="tier-badge" :class="tierClass">{{ entity.tier }}</span>
        <span class="tier-label">{{ 
          entity.tier === 'GEO' ? 'Hot Cache' : 
          entity.tier === 'MEO' ? 'Warm Storage' : 
          entity.tier === 'LEO' ? 'Cold Archive' : 
          'Relay'
        }}</span>
      </div>
      
      <div class="info-grid">
        <div class="info-item">
          <span class="info-label">Capacity</span>
          <span class="info-value">{{ entity.capacity || 'N/A' }}</span>
        </div>
        
        <div class="info-item" v-if="entity.region">
          <span class="info-label">Region</span>
          <span class="info-value">{{ entity.region }}</span>
        </div>
        
        <div class="info-item" v-if="latencyInfo">
          <span class="info-label">{{ latencyInfo.label }}</span>
          <span class="info-value" :class="'text-' + tierClass">{{ latencyInfo.value }}</span>
        </div>
        
        <div class="info-item">
          <span class="info-label">Active Links</span>
          <span class="info-value text-active">{{ activeConnections }}</span>
        </div>
      </div>
      
      <div class="visibility-info" v-if="visibilityInfo">
        <span class="info-label">Visibility Window</span>
        <span class="info-text">{{ visibilityInfo }}</span>
      </div>
      
      <!-- Shard info for LEO -->
      <div class="shard-info" v-if="entity.tier === 'LEO' && entity.shardId">
        <span class="info-label">Erasure Coding</span>
        <div class="shard-indicator">
          <div 
            v-for="i in 4" 
            :key="i" 
            class="shard-dot"
            :class="{ 'active': entity.shardId === i }"
          ></div>
        </div>
        <span class="info-text">Holds shard {{ entity.shardId }} of 4</span>
      </div>
    </template>
    
    <!-- Ground Station Info -->
    <template v-if="entity.type === 'groundStation'">
      <div class="info-grid">
        <div class="info-item">
          <span class="info-label">Location</span>
          <span class="info-value">{{ entity.location }}</span>
        </div>
        
        <div class="info-item">
          <span class="info-label">Region</span>
          <span class="info-value">{{ entity.region }}</span>
        </div>
        
        <div class="info-item">
          <span class="info-label">Role</span>
          <span class="info-value">{{ entity.role }}</span>
        </div>
        
        <div class="info-item">
          <span class="info-label">Bandwidth</span>
          <span class="info-value text-geo">{{ entity.bandwidth }}</span>
        </div>
        
        <div class="info-item">
          <span class="info-label">Visible Satellites</span>
          <span class="info-value text-active">{{ activeConnections }}</span>
        </div>
        
        <div class="info-item">
          <span class="info-label">Coordinates</span>
          <span class="info-value small">
            {{ entity.latitude?.toFixed(2) }}°, {{ entity.longitude?.toFixed(2) }}°
          </span>
        </div>
      </div>
      
      <!-- Upcoming passes -->
      <div class="passes-section">
        <span class="info-label">Upcoming LEO Passes</span>
        <div class="pass-list">
          <div class="pass-item" v-for="i in 3" :key="i">
            <span class="pass-sat">Cold Archive {{ i }}</span>
            <span class="pass-time">in {{ 5 + i * 12 }} min</span>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.entity-panel {
  position: absolute;
  top: 20px;
  right: 20px;
  width: 300px;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.close-btn {
  background: none;
  border: none;
  color: var(--color-text-muted);
  font-size: 20px;
  cursor: pointer;
  padding: 0;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-btn:hover {
  color: var(--color-text-primary);
}

.tier-row {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  margin-bottom: var(--space-md);
}

.tier-label {
  font-size: 13px;
  color: var(--color-text-secondary);
}

.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-md);
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.info-label {
  font-size: 10px;
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.info-value {
  font-size: 14px;
  color: var(--color-text-primary);
}

.info-value.small {
  font-size: 12px;
}

.info-text {
  font-size: 12px;
  color: var(--color-text-secondary);
}

.visibility-info,
.shard-info,
.passes-section {
  margin-top: var(--space-md);
  padding-top: var(--space-md);
  border-top: 1px solid var(--color-border);
}

.shard-indicator {
  display: flex;
  gap: 4px;
  margin: var(--space-sm) 0;
}

.shard-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
}

.shard-dot.active {
  background: var(--color-leo);
  border-color: var(--color-leo);
  box-shadow: 0 0 8px var(--color-leo-glow);
}

.pass-list {
  margin-top: var(--space-sm);
}

.pass-item {
  display: flex;
  justify-content: space-between;
  padding: var(--space-xs) 0;
  border-bottom: 1px solid var(--color-border);
}

.pass-item:last-child {
  border-bottom: none;
}

.pass-sat {
  font-size: 12px;
  color: var(--color-leo);
}

.pass-time {
  font-size: 12px;
  color: var(--color-text-muted);
}
</style>

