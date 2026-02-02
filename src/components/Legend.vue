<script setup>
import { ref } from 'vue'

const isExpanded = ref(true)

const tiers = [
  { 
    id: 'leo', 
    name: 'Edge Cache', 
    altitude: '800 km', 
    color: 'var(--color-leo)',
    description: '~5ms latency'
  },
  { 
    id: 'meo', 
    name: 'Regional Cache', 
    altitude: '12,000 km', 
    color: 'var(--color-meo)',
    description: '~80ms latency'
  },
  { 
    id: 'geo', 
    name: 'Origin Store', 
    altitude: '35,786 km', 
    color: 'var(--color-geo)',
    description: '~240ms latency'
  },
  { 
    id: 'ground', 
    name: 'Ground Station', 
    altitude: 'Surface', 
    color: 'var(--color-error)',
    description: 'Ingress/Egress'
  }
]
</script>

<template>
  <div class="legend panel" :class="{ 'collapsed': !isExpanded }">
    <div class="legend-header" @click="isExpanded = !isExpanded">
      <span>Orbital Tiers</span>
      <span class="toggle">{{ isExpanded ? '−' : '+' }}</span>
    </div>
    
    <div class="legend-content" v-show="isExpanded">
      <div 
        v-for="tier in tiers" 
        :key="tier.id" 
        class="legend-item"
      >
        <div class="tier-indicator" :style="{ background: tier.color }"></div>
        <div class="tier-info">
          <div class="tier-name">{{ tier.name }}</div>
          <div class="tier-details">
            <span class="tier-altitude">{{ tier.altitude }}</span>
            <span class="tier-desc">{{ tier.description }}</span>
          </div>
        </div>
      </div>
      
      <div class="legend-divider"></div>
      
      <div class="legend-item">
        <div class="link-indicator active"></div>
        <div class="tier-info">
          <div class="tier-name">Active Data Link</div>
          <div class="tier-desc">Satellite currently visible</div>
        </div>
      </div>
      
      <div class="legend-item">
        <div class="link-indicator inactive"></div>
        <div class="tier-info">
          <div class="tier-name">Inactive Link</div>
          <div class="tier-desc">Out of range</div>
        </div>
      </div>
    </div>
    
    <div class="legend-footer" v-show="isExpanded">
      <div class="keyboard-hints">
        <span>Click entities for details</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.legend {
  position: absolute;
  bottom: 20px;
  left: 20px;
  width: 260px;
}

.legend.collapsed {
  width: auto;
}

.legend-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: pointer;
  font-family: var(--font-display);
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--color-text-primary);
  padding-bottom: var(--space-sm);
  border-bottom: 1px solid var(--color-border);
  margin-bottom: var(--space-sm);
}

.toggle {
  font-size: 16px;
  color: var(--color-text-muted);
}

.legend-content {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.legend-item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-sm);
}

.tier-indicator {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  margin-top: 2px;
  flex-shrink: 0;
  box-shadow: 0 0 8px currentColor;
}

.link-indicator {
  width: 20px;
  height: 3px;
  border-radius: 2px;
  margin-top: 6px;
  flex-shrink: 0;
}

.link-indicator.active {
  background: var(--color-active);
  box-shadow: 0 0 6px var(--color-active);
}

.link-indicator.inactive {
  background: var(--color-text-muted);
  opacity: 0.3;
}

.tier-info {
  display: flex;
  flex-direction: column;
}

.tier-name {
  font-size: 12px;
  font-weight: 500;
  color: var(--color-text-primary);
}

.tier-details {
  display: flex;
  gap: var(--space-sm);
  font-size: 10px;
  color: var(--color-text-muted);
}

.tier-altitude {
  color: var(--color-text-secondary);
}

.tier-desc {
  color: var(--color-text-muted);
}

.legend-divider {
  height: 1px;
  background: var(--color-border);
  margin: var(--space-sm) 0;
}

.legend-footer {
  margin-top: var(--space-md);
  padding-top: var(--space-sm);
  border-top: 1px solid var(--color-border);
}

.keyboard-hints {
  font-size: 10px;
  color: var(--color-text-muted);
}
</style>

