import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useSimulationStore = defineStore('simulation', () => {
  // Time state
  const simulationTime = ref(new Date())
  const simulationSpeed = ref(100) // 100x real-time for demo
  const isPlaying = ref(true)
  
  // Selected entity
  const selectedEntity = ref(null)
  const selectedType = ref(null) // 'satellite', 'groundStation', 'link'
  
  // Data flow state
  const activeDataFlows = ref([])
  const cacheMode = ref('hit') // 'hit' or 'miss'
  
  // Upload simulation
  const uploadInProgress = ref(false)
  const uploadProgress = ref(0)
  const uploadFileSize = ref(0)
  const uploadStartTime = ref(null)
  
  // Erasure coding demo
  const shardVisibility = ref({
    shard1: true,
    shard2: true,
    shard3: true,
    shard4: true
  })
  
  // Tier visibility for guided tour
  const tierVisibility = ref({
    GEO: true,
    MEO: true,
    LEO: true,
    RELAY: false,
    GROUND: true
  })
  
  // Demo mode - progressive reveal
  const demoMode = ref(false)
  
  // Visibility state
  const visibleLinks = ref([]) // Active satellite-to-ground links
  const interSatLinks = ref([]) // Active inter-satellite links
  
  // Stats
  const stats = computed(() => ({
    totalDataStored: '2.5 EB',
    activeConnections: visibleLinks.value.length,
    cacheHitRate: cacheMode.value === 'hit' ? 94.2 : 12.5,
    averageLatency: cacheMode.value === 'hit' ? 45 : 850
  }))
  
  // Actions
  function setSpeed(speed) {
    simulationSpeed.value = speed
  }
  
  function togglePlayPause() {
    isPlaying.value = !isPlaying.value
  }
  
  function selectEntity(entity, type) {
    selectedEntity.value = entity
    selectedType.value = type
  }
  
  function clearSelection() {
    selectedEntity.value = null
    selectedType.value = null
  }
  
  function setCacheMode(mode) {
    cacheMode.value = mode
  }
  
  function startUpload(fileSize) {
    uploadInProgress.value = true
    uploadFileSize.value = fileSize
    uploadProgress.value = 0
    uploadStartTime.value = Date.now()
  }
  
  function updateUploadProgress(progress) {
    uploadProgress.value = Math.min(100, progress)
    if (progress >= 100) {
      uploadInProgress.value = false
    }
  }
  
  function addDataFlow(from, to, type) {
    const flow = {
      id: `${from}-${to}-${Date.now()}`,
      from,
      to,
      type, // 'upload', 'download', 'relay'
      startTime: Date.now(),
      progress: 0
    }
    activeDataFlows.value.push(flow)
    return flow.id
  }
  
  function removeDataFlow(flowId) {
    activeDataFlows.value = activeDataFlows.value.filter(f => f.id !== flowId)
  }
  
  function updateVisibleLinks(links) {
    visibleLinks.value = links
  }
  
  function toggleShard(shardNum) {
    const key = `shard${shardNum}`
    shardVisibility.value[key] = !shardVisibility.value[key]
  }
  
  function setTierVisibility(tier, visible) {
    tierVisibility.value[tier] = visible
  }
  
  function showOnlyTiers(tiers) {
    // Hide all tiers, then show only the specified ones
    Object.keys(tierVisibility.value).forEach(t => {
      tierVisibility.value[t] = tiers.includes(t)
    })
  }
  
  function showAllTiers() {
    // Show all tiers except RELAY (not part of core demo)
    Object.keys(tierVisibility.value).forEach(t => {
      tierVisibility.value[t] = t !== 'RELAY'
    })
  }
  
  function setDemoMode(enabled) {
    demoMode.value = enabled
    if (!enabled) {
      showAllTiers()
    }
  }
  
  return {
    // State
    simulationTime,
    simulationSpeed,
    isPlaying,
    selectedEntity,
    selectedType,
    activeDataFlows,
    cacheMode,
    uploadInProgress,
    uploadProgress,
    uploadFileSize,
    shardVisibility,
    tierVisibility,
    demoMode,
    visibleLinks,
    interSatLinks,
    
    // Computed
    stats,
    
    // Actions
    setSpeed,
    togglePlayPause,
    selectEntity,
    clearSelection,
    setCacheMode,
    startUpload,
    updateUploadProgress,
    addDataFlow,
    removeDataFlow,
    updateVisibleLinks,
    toggleShard,
    setTierVisibility,
    showOnlyTiers,
    showAllTiers,
    setDemoMode
  }
})

