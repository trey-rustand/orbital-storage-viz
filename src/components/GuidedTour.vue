<script setup>
import { ref, computed, watch, inject, onMounted } from 'vue'
import * as Cesium from 'cesium'
import { useSimulationStore } from '../stores/simulation'
import { TIER_COLORS } from '../utils/cesiumConfig'

const emit = defineEmits(['tour-ended'])

const simulation = useSimulationStore()
const viewer = inject('viewer')

const isActive = ref(false)
const currentStep = ref(0)
const isAutoPlay = ref(false) // Start with manual control for better pacing
const autoPlayTimer = ref(null)
const showWelcome = ref(true)
const highlightEntities = ref([])
const dataFlowInterval = ref(null)

const STEP_DURATION = 8000 // 8 seconds per step

// Camera positions designed to always keep Earth visible
const steps = [
  {
    id: 'intro',
    title: 'Orbital Data Center',
    description: 'A multi-tier storage architecture in space. Data flows between Earth and satellites at 3 altitudes.',
    camera: { 
      longitude: -30, 
      latitude: 25, 
      height: 50000000,
      heading: 0,
      pitch: -35
    },
    visibleTiers: ['GEO', 'MEO', 'LEO', 'GROUND'],
    highlight: [],
    action: 'showAllTiers'
  },
  {
    id: 'geo',
    title: 'GEO: Hot Cache',
    description: '3 geostationary satellites at 35,786 km. Always visible from their coverage region. ~240ms latency.',
    camera: { 
      longitude: -80, 
      latitude: 15, 
      height: 80000000,
      heading: 0,
      pitch: -25
    },
    visibleTiers: ['GEO', 'GROUND'],
    highlight: ['geo-1', 'geo-2', 'geo-3'],
    highlightColor: TIER_COLORS.GEO,
    action: 'pulseGEO'
  },
  {
    id: 'meo',
    title: 'MEO: Warm Storage',
    description: '6 satellites at 12,000 km. Regional coverage with 2-4 hour visibility windows. ~100ms latency.',
    camera: { 
      longitude: 20, 
      latitude: 20, 
      height: 50000000,
      heading: 0,
      pitch: -30
    },
    visibleTiers: ['MEO', 'GROUND'],
    highlight: ['meo-1', 'meo-2', 'meo-3', 'meo-4', 'meo-5', 'meo-6'],
    highlightColor: TIER_COLORS.MEO,
    action: 'pulseMEO'
  },
  {
    id: 'leo',
    title: 'LEO: Cold Archive',
    description: '8 satellites at 800 km in polar orbits. Maximum storage capacity with erasure coding. ~20ms latency.',
    camera: { 
      longitude: -40, 
      latitude: 35, 
      height: 25000000,
      heading: 0,
      pitch: -35
    },
    visibleTiers: ['LEO', 'GROUND'],
    highlight: ['leo-1', 'leo-2', 'leo-3', 'leo-4', 'leo-5', 'leo-6', 'leo-7', 'leo-8'],
    highlightColor: TIER_COLORS.LEO,
    action: 'pulseLEO'
  },
  {
    id: 'ground',
    title: 'Ground Stations',
    description: '6 stations worldwide. Data uploads when satellites pass overhead. Watch Virginia connect to LEO.',
    camera: { 
      longitude: -75, 
      latitude: 30, 
      height: 18000000,
      heading: 0,
      pitch: -30
    },
    visibleTiers: ['LEO', 'GROUND'],
    highlight: ['gs-virginia'],
    highlightColor: TIER_COLORS.GROUND,
    action: 'showGroundLinks'
  },
  {
    id: 'upload-demo',
    title: 'Data Flow',
    description: 'Watch data propagate: Ground → LEO → MEO → GEO. Hot data gets cached at the edge.',
    camera: { 
      longitude: -50, 
      latitude: 20, 
      height: 55000000,
      heading: 10,
      pitch: -30
    },
    visibleTiers: ['GEO', 'MEO', 'LEO', 'GROUND'],
    highlight: [],
    action: 'animateUpload'
  },
  {
    id: 'erasure',
    title: 'Erasure Coding',
    description: 'Data splits into 4 shards across satellites. Any 3 shards can reconstruct the original data.',
    camera: { 
      longitude: -30, 
      latitude: 40, 
      height: 22000000,
      heading: 0,
      pitch: -35
    },
    visibleTiers: ['LEO', 'GROUND'],
    highlight: ['leo-1', 'leo-2', 'leo-5', 'leo-6'],
    highlightColor: TIER_COLORS.LEO,
    action: 'demonstrateErasure'
  },
  {
    id: 'cache-hit',
    title: 'Cache Hit',
    description: 'Popular data served instantly from GEO cache. No waiting for satellite passes!',
    camera: { 
      longitude: -90, 
      latitude: 15, 
      height: 70000000,
      heading: 0,
      pitch: -25
    },
    visibleTiers: ['GEO', 'GROUND'],
    highlight: ['geo-1'],
    highlightColor: TIER_COLORS.GEO,
    action: 'animateCacheHit'
  }
]

const currentStepData = computed(() => steps[currentStep.value])
const progress = computed(() => ((currentStep.value + 1) / steps.length) * 100)
const isLastStep = computed(() => currentStep.value === steps.length - 1)
const isFirstStep = computed(() => currentStep.value === 0)

function startTour() {
  showWelcome.value = false
  isActive.value = true
  currentStep.value = 0
  
  // Enable demo mode - progressive reveal
  simulation.setDemoMode(true)
  
  executeStep(0)
}

function endTour() {
  isActive.value = false
  showWelcome.value = false
  stopAutoPlay()
  clearHighlights()
  stopDataFlow()
  
  // Disable demo mode - show all satellites again
  simulation.setDemoMode(false)
  simulation.showAllTiers()
  
  emit('tour-ended')
  
  // Reset to standard view - same angle as upload demo
  if (viewer.value) {
    viewer.value.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(-100, 30, 50000000),
      orientation: {
        heading: Cesium.Math.toRadians(0),
        pitch: Cesium.Math.toRadians(-90),
        roll: 0
      },
      duration: 1.5
    })
  }
}

function nextStep() {
  if (currentStep.value < steps.length - 1) {
    currentStep.value++
    executeStep(currentStep.value)
  } else {
    endTour()
  }
}

function prevStep() {
  if (currentStep.value > 0) {
    currentStep.value--
    executeStep(currentStep.value)
  }
}

function goToStep(index) {
  currentStep.value = index
  executeStep(index)
}

function executeStep(index) {
  const step = steps[index]
  
  // Clear previous highlights
  clearHighlights()
  stopDataFlow()
  
  // Set tier visibility for this step (progressive reveal)
  if (step.visibleTiers) {
    simulation.showOnlyTiers(step.visibleTiers)
  }
  
  // If we have entities to highlight, fly TO them
  if (viewer.value && step.highlight && step.highlight.length > 0) {
    // Apply highlights first
    applyHighlights(step.highlight, step.highlightColor)
    
    // Fly to center on the first highlighted entity
    flyToEntities(step.highlight, step.camera?.height || 25000000, () => {
      if (step.action) {
        executeAction(step.action, step)
      }
    })
  } else if (viewer.value && step.camera) {
    // No entities to highlight, use manual camera position
    viewer.value.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(
        step.camera.longitude,
        step.camera.latitude,
        step.camera.height
      ),
      orientation: {
        heading: Cesium.Math.toRadians(step.camera.heading || 0),
        pitch: Cesium.Math.toRadians(step.camera.pitch || -90),
        roll: 0
      },
      duration: 2.5,
      complete: () => {
        if (step.action) {
          executeAction(step.action, step)
        }
      }
    })
  }
}

function flyToEntities(entityIds, height, callback) {
  if (!viewer.value) return
  
  // Use fixed camera position centered on USA - same as upload demo
  // This keeps consistent viewing angle throughout the demo
  const fixedHeight = 50000000 // 50,000 km - sees all orbital rings
  
  viewer.value.camera.flyTo({
    destination: Cesium.Cartesian3.fromDegrees(-100, 30, fixedHeight),
    orientation: {
      heading: Cesium.Math.toRadians(0),
      pitch: Cesium.Math.toRadians(-90), // Looking straight down at Earth
      roll: 0
    },
    duration: 2.0,
    complete: callback
  })
}

function applyHighlights(entityIds, color) {
  if (!viewer.value) return
  
  entityIds.forEach(id => {
    const entity = viewer.value.entities.getById(id)
    if (!entity) return
    
    // Handle billboard entities (satellites with images)
    if (entity.billboard) {
      const originalWidth = entity.billboard.width?.getValue() || 40
      const originalHeight = entity.billboard.height?.getValue() || 40
      
      highlightEntities.value.push({
        entity,
        type: 'billboard',
        originalWidth,
        originalHeight
      })
      
      // Make it bigger
      entity.billboard.width = originalWidth * 2
      entity.billboard.height = originalHeight * 2
    }
    // Handle point entities (ground stations)
    else if (entity.point) {
      const originalSize = entity.point.pixelSize?.getValue() || 12
      const originalColor = entity.point.color?.getValue()
      const originalOutlineWidth = entity.point.outlineWidth?.getValue() || 1
      
      highlightEntities.value.push({
        entity,
        type: 'point',
        originalSize,
        originalColor,
        originalOutlineWidth
      })
      
      // Make it bigger and brighter
      entity.point.pixelSize = Math.max(originalSize * 3, 30)
      entity.point.outlineWidth = 4
      entity.point.outlineColor = Cesium.Color.WHITE
      
      if (color) {
        entity.point.color = color.withAlpha(1.0)
      }
    }
  })
  
  // Start pulse animation
  startPulseAnimation()
}

let pulsePhase = 0
let pulseAnimationId = null

function startPulseAnimation() {
  if (pulseAnimationId) cancelAnimationFrame(pulseAnimationId)
  
  const animate = () => {
    pulsePhase += 0.08
    const scale = 1 + 0.2 * Math.sin(pulsePhase)
    
    highlightEntities.value.forEach((item) => {
      if (item.type === 'billboard' && item.entity.billboard) {
        item.entity.billboard.width = item.originalWidth * 2 * scale
        item.entity.billboard.height = item.originalHeight * 2 * scale
      } else if (item.type === 'point' && item.entity.point) {
        item.entity.point.pixelSize = item.originalSize * 3 * scale
      }
    })
    
    if (isActive.value) {
      pulseAnimationId = requestAnimationFrame(animate)
    }
  }
  
  pulseAnimationId = requestAnimationFrame(animate)
}

function clearHighlights() {
  if (pulseAnimationId) {
    cancelAnimationFrame(pulseAnimationId)
    pulseAnimationId = null
  }
  
  highlightEntities.value.forEach((item) => {
    if (item.type === 'billboard' && item.entity.billboard) {
      item.entity.billboard.width = item.originalWidth
      item.entity.billboard.height = item.originalHeight
    } else if (item.type === 'point' && item.entity.point) {
      item.entity.point.pixelSize = item.originalSize
      if (item.originalColor) {
        item.entity.point.color = item.originalColor
      }
      item.entity.point.outlineWidth = item.originalOutlineWidth || 1
    }
  })
  
  highlightEntities.value = []
}

function executeAction(actionName, step) {
  switch (actionName) {
    case 'showAllTiers':
      // Brief pulse on all satellites
      showAllTiersPulse()
      break
    case 'pulseGEO':
    case 'pulseMEO':
    case 'pulseLEO':
      // Already handled by highlights
      break
    case 'showGroundLinks':
      showGroundStationLinks()
      break
    case 'animateUpload':
      animateDataUpload()
      break
    case 'demonstrateErasure':
      demonstrateErasureCoding()
      break
    case 'animateCacheHit':
      animateCacheHit()
      break
  }
}

function showAllTiersPulse() {
  // Quick highlight of all tiers in sequence
  const allSats = [
    { ids: ['geo-1', 'geo-2', 'geo-3'], color: TIER_COLORS.GEO, delay: 500 },
    { ids: ['meo-1', 'meo-2', 'meo-3'], color: TIER_COLORS.MEO, delay: 1000 },
    { ids: ['leo-1', 'leo-2', 'leo-3', 'leo-4'], color: TIER_COLORS.LEO, delay: 1500 }
  ]
  
  allSats.forEach(({ ids, color, delay }) => {
    setTimeout(() => {
      ids.forEach(id => {
        const entity = viewer.value?.entities.getById(id)
        if (entity?.point) {
          const originalSize = entity.point.pixelSize?.getValue() || 12
          entity.point.pixelSize = originalSize * 2
          setTimeout(() => {
            if (entity.point) entity.point.pixelSize = originalSize
          }, 800)
        }
      })
    }, delay)
  })
}

function showGroundStationLinks() {
  if (!viewer.value) return
  
  // Find visible LEO satellites from Virginia
  const gsVirginia = viewer.value.entities.getById('gs-virginia')
  if (!gsVirginia) return
  
  const currentTime = viewer.value.clock.currentTime
  const gsPosition = gsVirginia.position.getValue(currentTime)
  
  // Create animated links to nearby LEO satellites
  const leoIds = ['leo-1', 'leo-2', 'leo-3']
  leoIds.forEach((id, index) => {
    setTimeout(() => {
      const sat = viewer.value.entities.getById(id)
      if (sat) {
        createAnimatedLink(gsVirginia, sat, TIER_COLORS.LEO, 3000)
      }
    }, index * 500)
  })
}

function createAnimatedLink(fromEntity, toEntity, color, duration) {
  if (!viewer.value) return
  
  const link = viewer.value.entities.add({
    id: `demo-link-${Date.now()}`,
    polyline: {
      positions: new Cesium.CallbackProperty(() => {
        const time = viewer.value.clock.currentTime
        const from = fromEntity.position.getValue(time)
        const to = toEntity.position?.getValue(time)
        return from && to ? [from, to] : []
      }, false),
      width: 4,
      material: new Cesium.PolylineGlowMaterialProperty({
        glowPower: 0.4,
        color: color
      })
    }
  })
  
  // Animate data packets along the link
  animatePacketsOnLink(fromEntity, toEntity, color, duration)
  
  // Remove link after duration
  setTimeout(() => {
    viewer.value?.entities.remove(link)
  }, duration)
}

function animatePacketsOnLink(fromEntity, toEntity, color, duration) {
  if (!viewer.value) return
  
  const packetCount = 5
  const packetInterval = duration / packetCount
  
  for (let i = 0; i < packetCount; i++) {
    setTimeout(() => {
      createDataPacket(fromEntity, toEntity, color, 1000)
    }, i * packetInterval)
  }
}

function createDataPacket(fromEntity, toEntity, color, travelTime) {
  if (!viewer.value) return
  
  const startTime = viewer.value.clock.currentTime
  const fromPos = fromEntity.position.getValue(startTime)
  const toPos = toEntity.position?.getValue(startTime)
  
  if (!fromPos || !toPos) return
  
  const endTime = Cesium.JulianDate.addSeconds(startTime, travelTime / 1000, new Cesium.JulianDate())
  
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
      pixelSize: 8,
      color: Cesium.Color.WHITE,
      outlineColor: color,
      outlineWidth: 2
    }
  })
  
  setTimeout(() => {
    viewer.value?.entities.remove(packet)
  }, travelTime + 100)
}

function animateDataUpload() {
  if (!viewer.value) return
  
  // Ground → LEO → MEO → GEO animation
  const gs = viewer.value.entities.getById('gs-virginia')
  const leo = viewer.value.entities.getById('leo-1')
  const meo = viewer.value.entities.getById('meo-1')
  const geo = viewer.value.entities.getById('geo-1')
  
  if (!gs || !leo || !meo || !geo) return
  
  // Highlight the path
  applyHighlights(['gs-virginia', 'leo-1', 'meo-1', 'geo-1'], TIER_COLORS.ACTIVE_LINK)
  
  // Animate packets in sequence
  setTimeout(() => {
    createAnimatedLink(gs, leo, TIER_COLORS.LEO, 2000)
  }, 500)
  
  setTimeout(() => {
    createAnimatedLink(leo, meo, TIER_COLORS.MEO, 2000)
  }, 2000)
  
  setTimeout(() => {
    createAnimatedLink(meo, geo, TIER_COLORS.GEO, 2000)
  }, 3500)
}

function demonstrateErasureCoding() {
  // Show 4 LEO satellites with shards
  simulation.shardVisibility.shard1 = true
  simulation.shardVisibility.shard2 = true
  simulation.shardVisibility.shard3 = true
  simulation.shardVisibility.shard4 = true
  
  // After 3 seconds, "lose" shard 4
  setTimeout(() => {
    simulation.shardVisibility.shard4 = false
    
    // Flash the remaining shards to show they can recover
    const recoverIds = ['leo-1', 'leo-2', 'leo-5']
    recoverIds.forEach(id => {
      const entity = viewer.value?.entities.getById(id)
      if (entity?.point) {
        entity.point.color = TIER_COLORS.ACTIVE_LINK
        setTimeout(() => {
          entity.point.color = TIER_COLORS.LEO
        }, 1000)
      }
    })
  }, 3000)
}

function animateCacheHit() {
  if (!viewer.value) return
  
  const geo = viewer.value.entities.getById('geo-1')
  const gs = viewer.value.entities.getById('gs-virginia')
  
  if (!geo || !gs) return
  
  // Big pulse on GEO to show it's serving the request
  applyHighlights(['geo-1'], TIER_COLORS.GEO)
  
  // Animate response going down
  setTimeout(() => {
    createAnimatedLink(geo, gs, TIER_COLORS.GEO, 2000)
  }, 500)
}

function stopDataFlow() {
  if (dataFlowInterval.value) {
    clearInterval(dataFlowInterval.value)
    dataFlowInterval.value = null
  }
  
  // Remove any demo entities
  if (viewer.value) {
    const toRemove = []
    viewer.value.entities.values.forEach(entity => {
      if (entity.id && entity.id.startsWith('demo-')) {
        toRemove.push(entity)
      }
    })
    toRemove.forEach(entity => viewer.value.entities.remove(entity))
  }
}

function startAutoPlay() {
  stopAutoPlay()
  autoPlayTimer.value = setInterval(() => {
    if (currentStep.value < steps.length - 1) {
      nextStep()
    } else {
      stopAutoPlay()
    }
  }, STEP_DURATION)
}

function stopAutoPlay() {
  if (autoPlayTimer.value) {
    clearInterval(autoPlayTimer.value)
    autoPlayTimer.value = null
  }
}

function toggleAutoPlay() {
  isAutoPlay.value = !isAutoPlay.value
  if (isAutoPlay.value) {
    startAutoPlay()
  } else {
    stopAutoPlay()
  }
}

watch(isActive, (active) => {
  if (!active) {
    stopAutoPlay()
    clearHighlights()
    stopDataFlow()
  }
})
</script>

<template>
  <!-- Welcome Screen -->
  <div v-if="showWelcome && !isActive" class="welcome-overlay">
    <div class="welcome-card">
      <div class="welcome-badge">INTERACTIVE DEMO</div>
      <div class="welcome-icon">🛰️</div>
      <h1 class="welcome-title">Orbital Storage</h1>
      <p class="welcome-subtitle">Multi-Tier Space Data Center Architecture</p>
      
      <div class="welcome-features">
        <div class="feature">
          <span class="feature-value">3</span>
          <span class="feature-label">Orbital Tiers</span>
        </div>
        <div class="feature">
          <span class="feature-value">29</span>
          <span class="feature-label">Satellites</span>
        </div>
        <div class="feature">
          <span class="feature-value">6</span>
          <span class="feature-label">Ground Stations</span>
        </div>
      </div>
      
      <button class="start-tour-btn" @click="startTour">
        <span class="play-icon">▶</span>
        Start Interactive Demo
      </button>
      
      <p class="tour-duration">~1 minute guided walkthrough</p>
      
      <button class="explore-btn" @click="showWelcome = false; emit('tour-ended')">
        Skip to free exploration →
      </button>
    </div>
  </div>
  
  <!-- Tour UI -->
  <div v-if="isActive" class="tour-active">
    <!-- Progress bar at top -->
    <div class="tour-progress-bar">
      <div class="progress-fill" :style="{ width: progress + '%' }"></div>
    </div>
    
    <!-- Step indicator -->
    <div class="step-indicator">
      <span class="step-number">{{ currentStep + 1 }}</span>
      <span class="step-divider">/</span>
      <span class="step-total">{{ steps.length }}</span>
    </div>
    
    <!-- Main tooltip -->
    <div class="tour-tooltip">
      <h2 class="tooltip-title">{{ currentStepData.title }}</h2>
      <p class="tooltip-description">{{ currentStepData.description }}</p>
      
      <div class="tooltip-controls">
        <button 
          class="nav-btn prev"
          :disabled="isFirstStep"
          @click="prevStep"
        >
          ‹
        </button>
        
        <button 
          class="autoplay-btn"
          :class="{ 'active': isAutoPlay }"
          @click="toggleAutoPlay"
        >
          {{ isAutoPlay ? '⏸' : '▶' }}
        </button>
        
        <button 
          class="nav-btn next"
          @click="nextStep"
        >
          {{ isLastStep ? '✓' : '›' }}
        </button>
      </div>
    </div>
    
    <!-- Skip button -->
    <button class="skip-btn" @click="endTour">
      Skip Demo ✕
    </button>
  </div>
  
</template>

<style scoped>
/* Welcome overlay */
.welcome-overlay {
  position: fixed;
  inset: 0;
  background: radial-gradient(ellipse at center, rgba(0,20,40,0.95) 0%, rgba(0,0,0,0.98) 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: fadeIn 0.6s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.welcome-card {
  text-align: center;
  padding: 48px 64px;
  max-width: 520px;
}

.welcome-badge {
  display: inline-block;
  padding: 6px 16px;
  background: linear-gradient(135deg, var(--color-geo), #00aa88);
  color: #000;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.15em;
  border-radius: 20px;
  margin-bottom: 24px;
}

.welcome-icon {
  font-size: 80px;
  margin-bottom: 20px;
  animation: float 4s ease-in-out infinite;
}

@keyframes float {
  0%, 100% { transform: translateY(0) rotate(-5deg); }
  50% { transform: translateY(-15px) rotate(5deg); }
}

.welcome-title {
  font-family: var(--font-display);
  font-size: 42px;
  font-weight: 700;
  color: #fff;
  margin: 0 0 12px 0;
  letter-spacing: 0.05em;
}

.welcome-subtitle {
  font-size: 16px;
  color: var(--color-text-secondary);
  margin: 0 0 40px 0;
}

.welcome-features {
  display: flex;
  justify-content: center;
  gap: 48px;
  margin-bottom: 48px;
}

.feature {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.feature-value {
  font-family: var(--font-display);
  font-size: 32px;
  font-weight: 700;
  color: var(--color-geo);
}

.feature-label {
  font-size: 12px;
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-top: 4px;
}

.start-tour-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 20px 48px;
  background: linear-gradient(135deg, var(--color-geo), #00aa88);
  border: none;
  border-radius: 50px;
  color: #000;
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 24px var(--color-geo-glow);
}

.start-tour-btn:hover {
  transform: scale(1.05);
  box-shadow: 0 8px 40px var(--color-geo-glow);
}

.play-icon {
  font-size: 14px;
}

.tour-duration {
  font-size: 13px;
  color: var(--color-text-muted);
  margin: 16px 0 32px 0;
}

.explore-btn {
  background: none;
  border: none;
  color: var(--color-text-secondary);
  font-size: 14px;
  cursor: pointer;
  transition: color 0.2s;
}

.explore-btn:hover {
  color: var(--color-geo);
}

/* Active tour UI */
.tour-active {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 900;
}

.tour-progress-bar {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: rgba(255,255,255,0.1);
}

.tour-progress-bar .progress-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--color-geo), var(--color-meo));
  transition: width 0.5s ease;
}

/* Step indicator in corner of tooltip */
.step-indicator {
  position: absolute;
  top: 20px;
  right: 20px;
  display: flex;
  align-items: baseline;
  gap: 2px;
  font-family: var(--font-display);
  background: rgba(0, 255, 204, 0.1);
  padding: 6px 12px;
  border-radius: 20px;
  border: 1px solid rgba(0, 255, 204, 0.2);
}

.step-number {
  font-size: 16px;
  font-weight: 700;
  color: var(--color-geo);
}

.step-divider {
  font-size: 14px;
  color: var(--color-text-muted);
}

.step-total {
  font-size: 14px;
  color: var(--color-text-muted);
}

/* Compact side tooltip - doesn't block the view */
.tour-tooltip {
  position: absolute;
  bottom: 24px;
  left: 24px;
  width: 320px;
  background: rgba(10, 15, 25, 0.92);
  border: 1px solid rgba(0, 255, 204, 0.25);
  border-radius: 16px;
  padding: 20px;
  pointer-events: auto;
  backdrop-filter: blur(16px);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.5);
}

.tooltip-title {
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 600;
  color: var(--color-geo);
  margin: 0 0 8px 0;
  line-height: 1.3;
}

.tooltip-description {
  font-size: 13px;
  line-height: 1.5;
  color: var(--color-text-secondary);
  margin: 0 0 16px 0;
}

.tooltip-controls {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
}

.nav-btn {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: rgba(255,255,255,0.05);
  border: 1px solid rgba(255,255,255,0.1);
  color: #fff;
  font-size: 20px;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.nav-btn:hover:not(:disabled) {
  background: rgba(255,255,255,0.1);
  border-color: var(--color-geo);
}

.nav-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.nav-btn.next {
  background: var(--color-geo);
  border-color: var(--color-geo);
  color: #000;
  font-weight: 700;
}

.nav-btn.next:hover {
  background: #00ddaa;
}

.autoplay-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: rgba(255,255,255,0.05);
  border: 1px solid rgba(255,255,255,0.1);
  color: var(--color-text-secondary);
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.autoplay-btn.active {
  background: rgba(0, 255, 204, 0.1);
  border-color: var(--color-geo);
  color: var(--color-geo);
}

.skip-btn {
  position: absolute;
  top: 20px;
  right: 20px;
  padding: 10px 20px;
  background: rgba(255,255,255,0.05);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 20px;
  color: var(--color-text-muted);
  font-size: 13px;
  cursor: pointer;
  pointer-events: auto;
  transition: all 0.2s;
}

.skip-btn:hover {
  background: rgba(255,255,255,0.1);
  color: #fff;
}

/* Restart button */
.restart-btn {
  position: absolute;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  background: rgba(10, 15, 25, 0.9);
  border: 1px solid rgba(0, 255, 204, 0.3);
  border-radius: 25px;
  color: var(--color-geo);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  z-index: 100;
}

.restart-btn:hover {
  background: rgba(0, 255, 204, 0.1);
  transform: translateX(-50%) scale(1.05);
}

.replay-icon {
  font-size: 16px;
}
</style>
