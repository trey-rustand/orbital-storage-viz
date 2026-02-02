<script setup>
import { ref, inject, watch } from 'vue'
import * as Cesium from 'cesium'
import { useSimulationStore } from '../stores/simulation'
import { TIER_COLORS } from '../utils/cesiumConfig'

const viewer = inject('viewer')
const simulation = useSimulationStore()

const isAnimating = ref(false)
const currentPhase = ref('')
const phaseProgress = ref(0)
const animationEntities = ref([])

// Animation mode
const demoMode = ref('upload') // 'upload', 'download-hit', 'download-miss'

// Phase labels for each mode
const phaseLabels = {
  upload: [
    'Connecting to ground station',
    'Writing to origin store',
    'Replicating to backup origins',
    'Data persisted across all origins',
  ],
  'download-hit': [
    'Request initiated',
    'Checking edge cache',
    'Cache hit - returning data',
  ],
  'download-miss': [
    'Request initiated', 
    'Edge cache miss',
    'Regional cache miss',
    'Fetching from origin',
    'Caching at regional',
    'Caching at edge',
    'Data delivered',
  ]
}

async function runDemo(mode) {
  if (!viewer.value || isAnimating.value) return
  
  demoMode.value = mode
  isAnimating.value = true
  simulation.showAllTiers()
  
  // Get entities
  const gs = viewer.value.entities.getById('gs-california')
  const leo1 = viewer.value.entities.getById('leo-1')
  const meo1 = viewer.value.entities.getById('meo-1')
  const geo1 = viewer.value.entities.getById('geo-1')
  
  if (!gs || !leo1 || !geo1) {
    console.error('Required entities not found')
    isAnimating.value = false
    return
  }
  
  // Position camera
  viewer.value.camera.setView({
    destination: Cesium.Cartesian3.fromDegrees(-100, 30, 50000000),
    orientation: {
      heading: Cesium.Math.toRadians(0),
      pitch: Cesium.Math.toRadians(-90),
      roll: 0
    }
  })
  
  await delay(500)
  
  if (mode === 'upload') {
    await runUploadDemo(gs, geo1)
  } else if (mode === 'download-hit') {
    await runDownloadHitDemo(gs, leo1)
  } else if (mode === 'download-miss') {
    await runDownloadMissDemo(gs, leo1, meo1, geo1)
  }
  
  currentPhase.value = ''
  isAnimating.value = false
  clearAnimationEntities()
}

async function runUploadDemo(gs, geo1) {
  const labels = phaseLabels.upload
  const geo2 = viewer.value.entities.getById('geo-2')
  const geo3 = viewer.value.entities.getById('geo-3')
  
  // Connect to ground
  currentPhase.value = labels[0]
  await pulseEntity(gs, 1500)
  
  // Write to primary origin
  currentPhase.value = labels[1]
  await animateDataPath(gs, geo1, TIER_COLORS.GEO, 4000)
  await pulseEntity(geo1, 1000, TIER_COLORS.GEO)
  
  // Replicate to backup origins (in parallel for visual effect)
  currentPhase.value = labels[2]
  if (geo2 && geo3) {
    await Promise.all([
      animateDataPath(geo1, geo2, TIER_COLORS.GEO, 2500),
      animateDataPath(geo1, geo3, TIER_COLORS.GEO, 2500)
    ])
    await Promise.all([
      pulseEntity(geo2, 800, TIER_COLORS.GEO),
      pulseEntity(geo3, 800, TIER_COLORS.GEO)
    ])
  }
  
  // Done - all origins have the data
  currentPhase.value = labels[3]
  await delay(2000)
}

async function runDownloadHitDemo(gs, leo1) {
  const labels = phaseLabels['download-hit']
  
  // Request initiated
  currentPhase.value = labels[0]
  await pulseEntity(gs, 1200)
  
  // Check edge - going UP to check
  currentPhase.value = labels[1]
  await animateDataPath(gs, leo1, TIER_COLORS.LEO, 2000)
  await pulseEntity(leo1, 800, TIER_COLORS.LEO)
  
  // Cache hit - data coming DOWN fast!
  currentPhase.value = labels[2]
  await animateDataPath(leo1, gs, Cesium.Color.fromCssColorString('#00ff88'), 1500)
  await pulseEntity(gs, 1500, Cesium.Color.fromCssColorString('#00ff88'))
  
  await delay(1500)
}

async function runDownloadMissDemo(gs, leo1, meo1, geo1) {
  const labels = phaseLabels['download-miss']
  const missColor = Cesium.Color.fromCssColorString('#ff6666')
  const hitColor = Cesium.Color.fromCssColorString('#00ff88')
  
  // Request initiated
  currentPhase.value = labels[0]
  await pulseEntity(gs, 1200)
  
  // Check edge - MISS
  currentPhase.value = labels[1]
  await animateDataPath(gs, leo1, missColor, 2000)
  await pulseEntity(leo1, 600, missColor)
  
  // Check regional - MISS
  currentPhase.value = labels[2]
  await animateDataPath(leo1, meo1, missColor, 2000)
  await pulseEntity(meo1, 600, missColor)
  
  // Fetch from origin - HIT
  currentPhase.value = labels[3]
  await animateDataPath(meo1, geo1, TIER_COLORS.GEO, 2500)
  await pulseEntity(geo1, 1000, TIER_COLORS.GEO)
  
  // Cache at regional (on the way back)
  currentPhase.value = labels[4]
  await animateDataPath(geo1, meo1, hitColor, 2000)
  await pulseEntity(meo1, 600, TIER_COLORS.MEO)
  
  // Cache at edge
  currentPhase.value = labels[5]
  await animateDataPath(meo1, leo1, hitColor, 2000)
  await pulseEntity(leo1, 600, TIER_COLORS.LEO)
  
  // Deliver to user
  currentPhase.value = labels[6]
  await animateDataPath(leo1, gs, hitColor, 1500)
  await pulseEntity(gs, 1500, hitColor)
  
  await delay(1500)
}

function resetCamera() {
  if (!viewer.value) return
  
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

async function startUploadAnimation() {
  await runDemo('upload')
  
  await delay(1000)
  currentPhase.value = ''
  isAnimating.value = false
  
  // Cleanup
  clearAnimationEntities()
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function pulseEntity(entity, duration, color) {
  if (!entity || !viewer.value) return
  
  const time = viewer.value.clock.currentTime
  const pos = entity.position?.getValue(time)
  if (!pos) return
  
  const pulseColor = color || TIER_COLORS.GEO
  
  // Subtle expanding ring effect
  const pulseRing = viewer.value.entities.add({
    position: pos,
    point: {
      pixelSize: 24,
      color: pulseColor.withAlpha(0.6),
      outlineColor: pulseColor.withAlpha(0.9),
      outlineWidth: 3,
      disableDepthTestDistance: Number.POSITIVE_INFINITY
    }
  })
  animationEntities.value.push(pulseRing)
  
  const startTime = Date.now()
  
  return new Promise(resolve => {
    const animate = () => {
      const elapsed = Date.now() - startTime
      if (elapsed >= duration) {
        viewer.value.entities.remove(pulseRing)
        animationEntities.value = animationEntities.value.filter(e => e !== pulseRing)
        resolve()
        return
      }
      
      const progress = elapsed / duration
      // Gentle pulse with fade
      const pulse = 1 + 0.3 * Math.sin(progress * Math.PI * 4)
      const alpha = 0.6 * (1 - progress * 0.5)
      
      pulseRing.point.pixelSize = 24 * pulse
      pulseRing.point.color = pulseColor.withAlpha(alpha)
      
      requestAnimationFrame(animate)
    }
    requestAnimationFrame(animate)
  })
}

async function animateDataPath(fromEntity, toEntity, color, duration) {
  if (!fromEntity || !toEntity || !viewer.value) return
  
  const startTime = viewer.value.clock.currentTime
  const fromPos = fromEntity.position.getValue(startTime)
  const toPos = toEntity.position.getValue(startTime)
  
  if (!fromPos || !toPos) return
  
  // Create sleek path line with soft glow
  const pathLine = viewer.value.entities.add({
    polyline: {
      positions: [fromPos, toPos],
      width: 6,
      material: new Cesium.PolylineGlowMaterialProperty({
        glowPower: 0.3,
        taperPower: 1.0,
        color: color.withAlpha(0.9)
      })
    }
  })
  animationEntities.value.push(pathLine)
  
  // Animate packets along the path - staggered for visual flow
  const packetCount = 4
  const staggerDelay = duration / 6
  
  const packetPromises = []
  for (let i = 0; i < packetCount; i++) {
    packetPromises.push(
      delay(i * staggerDelay).then(() => 
        animatePacket(fromPos, toPos, color, duration * 0.7)
      )
    )
  }
  
  await Promise.all(packetPromises)
  
  // Fade out path line smoothly
  viewer.value.entities.remove(pathLine)
  animationEntities.value = animationEntities.value.filter(e => e !== pathLine)
}

async function animatePacket(fromPos, toPos, color, duration) {
  if (!viewer.value) return
  
  const startTime = Date.now()
  
  // Create sleek moving packet
  const packet = viewer.value.entities.add({
    position: new Cesium.CallbackProperty(() => {
      const elapsed = Date.now() - startTime
      const t = Math.min(elapsed / duration, 1)
      
      // Smooth ease-out for natural deceleration
      const eased = 1 - Math.pow(1 - t, 3)
      
      return Cesium.Cartesian3.lerp(fromPos, toPos, eased, new Cesium.Cartesian3())
    }, false),
    point: {
      pixelSize: 18,
      color: color.withAlpha(0.95),
      outlineColor: Cesium.Color.WHITE.withAlpha(0.8),
      outlineWidth: 2,
      disableDepthTestDistance: Number.POSITIVE_INFINITY
    }
  })
  animationEntities.value.push(packet)
  
  await delay(duration)
  
  viewer.value.entities.remove(packet)
  animationEntities.value = animationEntities.value.filter(e => e !== packet)
}

function clearAnimationEntities() {
  animationEntities.value.forEach(entity => {
    viewer.value?.entities.remove(entity)
  })
  animationEntities.value = []
}

// Expose for external trigger
defineExpose({ startUploadAnimation })
</script>

<template>
  <div class="data-flow-controls">
    <div class="demo-buttons">
      <button 
        class="demo-btn reset"
        @click="resetCamera"
        :disabled="isAnimating"
        title="Reset camera to default view"
      >
        ⌂
      </button>
      <button 
        class="demo-btn upload"
        :class="{ 'active': isAnimating && demoMode === 'upload' }"
        @click="runDemo('upload')"
        :disabled="isAnimating"
      >
        Upload
      </button>
      <button 
        class="demo-btn download-hit"
        :class="{ 'active': isAnimating && demoMode === 'download-hit' }"
        @click="runDemo('download-hit')"
        :disabled="isAnimating"
      >
        Download (Hit)
      </button>
      <button 
        class="demo-btn download-miss"
        :class="{ 'active': isAnimating && demoMode === 'download-miss' }"
        @click="runDemo('download-miss')"
        :disabled="isAnimating"
      >
        Download (Miss)
      </button>
    </div>
    
    <div v-if="currentPhase" class="phase-indicator">
      <span class="phase-text">{{ currentPhase }}</span>
    </div>
  </div>
</template>

<style scoped>
.data-flow-controls {
  position: absolute;
  top: 20px;
  right: 20px;
  z-index: 100;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 10px;
}

.demo-buttons {
  display: flex;
  gap: 8px;
}

.demo-btn {
  padding: 10px 16px;
  background: rgba(20, 25, 35, 0.9);
  border: 1px solid var(--color-border);
  border-radius: 4px;
  color: var(--color-text-secondary);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.03em;
  cursor: pointer;
  transition: all 0.2s ease;
}

.demo-btn:hover:not(:disabled) {
  color: var(--color-text-primary);
  border-color: var(--color-text-muted);
}

.demo-btn:disabled {
  opacity: 0.5;
  cursor: default;
}

.demo-btn.upload {
  border-color: var(--color-geo);
  color: var(--color-geo);
}

.demo-btn.upload:hover:not(:disabled),
.demo-btn.upload.active {
  background: rgba(0, 255, 204, 0.15);
}

.demo-btn.download-hit {
  border-color: #00ff88;
  color: #00ff88;
}

.demo-btn.download-hit:hover:not(:disabled),
.demo-btn.download-hit.active {
  background: rgba(0, 255, 136, 0.15);
}

.demo-btn.download-miss {
  border-color: #ff9500;
  color: #ff9500;
}

.demo-btn.download-miss:hover:not(:disabled),
.demo-btn.download-miss.active {
  background: rgba(255, 149, 0, 0.15);
}

.demo-btn.reset {
  padding: 10px 12px;
  border-color: var(--color-text-muted);
  color: var(--color-text-secondary);
  font-size: 14px;
}

.demo-btn.reset:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.1);
  color: var(--color-text-primary);
}

.phase-indicator {
  padding: 8px 16px;
  background: rgba(0, 0, 0, 0.8);
  border-left: 2px solid var(--color-geo);
  backdrop-filter: blur(12px);
}

.phase-text {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--color-text-primary);
  letter-spacing: 0.02em;
}
</style>

