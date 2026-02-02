<script setup>
import { ref, computed } from 'vue'
import { useSimulationStore } from '../stores/simulation'

const props = defineProps({
  groundStation: Object
})

const simulation = useSimulationStore()

// Generate mock pass schedule
const upcomingPasses = computed(() => {
  if (!props.groundStation) return []
  
  const passes = []
  const now = new Date()
  
  // Generate 5 upcoming passes
  for (let i = 0; i < 5; i++) {
    const minutesUntil = 5 + i * 15 + Math.floor(Math.random() * 10)
    const duration = 8 + Math.floor(Math.random() * 7)
    const maxElevation = 20 + Math.floor(Math.random() * 60)
    
    passes.push({
      id: i,
      satellite: `Cold Archive ${(i % 8) + 1}`,
      tier: 'LEO',
      startTime: new Date(now.getTime() + minutesUntil * 60000),
      duration,
      maxElevation,
      azimuthStart: Math.floor(Math.random() * 360),
      azimuthEnd: Math.floor(Math.random() * 360)
    })
  }
  
  return passes.sort((a, b) => a.startTime - b.startTime)
})

function formatTime(date) {
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

function formatTimeUntil(date) {
  const now = new Date()
  const diff = date - now
  const minutes = Math.floor(diff / 60000)
  
  if (minutes < 1) return 'Now'
  if (minutes < 60) return `${minutes}m`
  
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60
  return `${hours}h ${remainingMinutes}m`
}

function getElevationClass(elevation) {
  if (elevation >= 60) return 'excellent'
  if (elevation >= 40) return 'good'
  if (elevation >= 20) return 'fair'
  return 'low'
}
</script>

<template>
  <div class="pass-schedule-panel" v-if="groundStation">
    <div class="schedule-header">
      <span class="station-name">{{ groundStation.name }}</span>
      <span class="station-role">{{ groundStation.role }}</span>
    </div>
    
    <div class="passes-list">
      <div 
        v-for="pass in upcomingPasses" 
        :key="pass.id"
        class="pass-item"
      >
        <div class="pass-time-column">
          <span class="pass-countdown">{{ formatTimeUntil(pass.startTime) }}</span>
          <span class="pass-start-time">{{ formatTime(pass.startTime) }}</span>
        </div>
        
        <div class="pass-details">
          <div class="pass-satellite">
            <span class="tier-dot leo"></span>
            {{ pass.satellite }}
          </div>
          <div class="pass-meta">
            <span class="pass-duration">{{ pass.duration }}min</span>
            <span class="pass-elevation" :class="getElevationClass(pass.maxElevation)">
              ↑{{ pass.maxElevation }}°
            </span>
          </div>
        </div>
        
        <div class="pass-visual">
          <div class="elevation-bar">
            <div 
              class="elevation-fill"
              :style="{ height: pass.maxElevation + '%' }"
              :class="getElevationClass(pass.maxElevation)"
            ></div>
          </div>
        </div>
      </div>
    </div>
    
    <div class="schedule-footer">
      <span class="hint">Click a pass to track satellite</span>
    </div>
  </div>
</template>

<style scoped>
.pass-schedule-panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.schedule-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  padding-bottom: var(--space-sm);
  border-bottom: 1px solid var(--color-border);
}

.station-name {
  font-family: var(--font-display);
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.station-role {
  font-size: 11px;
  color: var(--color-text-muted);
}

.passes-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.pass-item {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-sm);
  background: var(--color-bg-secondary);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.pass-item:hover {
  background: var(--color-bg-panel-hover);
}

.pass-item:first-child {
  border: 1px solid var(--color-leo);
  background: var(--color-leo-glow);
}

.pass-time-column {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  min-width: 50px;
}

.pass-countdown {
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
  color: var(--color-leo);
}

.pass-start-time {
  font-size: 10px;
  color: var(--color-text-muted);
}

.pass-details {
  flex: 1;
}

.pass-satellite {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  font-size: 12px;
  color: var(--color-text-primary);
}

.tier-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.tier-dot.leo { background: var(--color-leo); }
.tier-dot.meo { background: var(--color-meo); }
.tier-dot.geo { background: var(--color-geo); }

.pass-meta {
  display: flex;
  gap: var(--space-sm);
  font-size: 10px;
  color: var(--color-text-muted);
  margin-top: 2px;
}

.pass-elevation.excellent { color: var(--color-active); }
.pass-elevation.good { color: var(--color-geo); }
.pass-elevation.fair { color: var(--color-meo); }
.pass-elevation.low { color: var(--color-text-muted); }

.pass-visual {
  width: 20px;
}

.elevation-bar {
  width: 6px;
  height: 30px;
  background: var(--color-bg-primary);
  border-radius: 3px;
  overflow: hidden;
  display: flex;
  align-items: flex-end;
}

.elevation-fill {
  width: 100%;
  border-radius: 3px;
  transition: height var(--transition-base);
}

.elevation-fill.excellent { background: var(--color-active); }
.elevation-fill.good { background: var(--color-geo); }
.elevation-fill.fair { background: var(--color-meo); }
.elevation-fill.low { background: var(--color-text-muted); }

.schedule-footer {
  padding-top: var(--space-sm);
  border-top: 1px solid var(--color-border);
}

.hint {
  font-size: 10px;
  color: var(--color-text-muted);
}
</style>

