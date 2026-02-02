import * as Cesium from 'cesium'

// Configure Cesium Ion access token from environment variable
const cesiumToken = import.meta.env.VITE_CESIUM_ION_TOKEN

if (!cesiumToken) {
  console.warn('⚠️ VITE_CESIUM_ION_TOKEN not set. Create a .env file with your Cesium Ion token.')
} else {
  Cesium.Ion.defaultAccessToken = cesiumToken
}

// Initialize Cesium viewer with optimal settings for orbital visualization
export function createViewer(container) {
  const viewer = new Cesium.Viewer(container, {
    // Disable default UI elements
    animation: false,
    baseLayerPicker: false,
    fullscreenButton: false,
    vrButton: false,
    geocoder: false,
    homeButton: false,
    infoBox: false,
    sceneModePicker: false,
    selectionIndicator: false,
    timeline: false,
    navigationHelpButton: false,
    
    // Scene settings
    scene3DOnly: true,
    shadows: false,
    
    // Imagery - Cesium World Imagery (high-res satellite photos)
    baseLayer: Cesium.ImageryLayer.fromProviderAsync(
      Cesium.IonImageryProvider.fromAssetId(2) // Bing Maps Aerial
    ),
    
    // Terrain (flat for better satellite visualization)
    terrain: undefined,
    
    // Performance
    requestRenderMode: false,
    maximumRenderTimeChange: Infinity
  })
  
  // Configure scene for space view
  const scene = viewer.scene
  scene.globe.enableLighting = true
  scene.globe.atmosphereLightIntensity = 20
  
  // Disable skybox to avoid CORS issues, use black background for space
  scene.skyBox = undefined
  scene.skyAtmosphere = undefined
  scene.sun = new Cesium.Sun()
  scene.moon = new Cesium.Moon()
  
  // Set background to black (space)
  scene.backgroundColor = Cesium.Color.BLACK
  
  // Camera settings for orbital view
  viewer.camera.setView({
    destination: Cesium.Cartesian3.fromDegrees(-100, 30, 25000000),
    orientation: {
      heading: Cesium.Math.toRadians(0),
      pitch: Cesium.Math.toRadians(-90),
      roll: 0
    }
  })
  
  // Enable depth testing for proper rendering
  scene.globe.depthTestAgainstTerrain = false
  
  return viewer
}

// Create starfield skybox - use default Cesium skybox
function createStarfield() {
  // Use Cesium's built-in default skybox or return undefined to use default
  return undefined
}

// Color definitions for orbital tiers
export const TIER_COLORS = {
  GEO: Cesium.Color.fromCssColorString('#00ffcc'),
  MEO: Cesium.Color.fromCssColorString('#ff9500'),
  LEO: Cesium.Color.fromCssColorString('#4da6ff'),
  RELAY: Cesium.Color.fromCssColorString('#8866ff'),
  GROUND: Cesium.Color.fromCssColorString('#ff4466'),
  ACTIVE_LINK: Cesium.Color.fromCssColorString('#00ff88'),
  INACTIVE_LINK: Cesium.Color.fromCssColorString('#333344')
}

// Satellite visual sizes by tier
export const SATELLITE_SIZES = {
  GEO: 25,
  MEO: 18,
  LEO: 12,
  RELAY: 8
}

