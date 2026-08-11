<template>
  <div class="selection-screen">
    <div class="content-wrapper fade-in">
      <div class="header">
        <div class="step-indicator">
          <span class="step done"><i class="fas fa-check"></i></span><span class="step-line done"></span>
          <span class="step done"><i class="fas fa-check"></i></span><span class="step-line done"></span>
          <span class="step done"><i class="fas fa-check"></i></span><span class="step-line done"></span>
          <span class="step active">4</span>
        </div>
        <h2 class="title">
          <span class="title-cn">选择出生地</span>
          <span class="title-en">CHOOSE BIRTHPLACE</span>
        </h2>
        <p class="desc">
          <span class="hint-item"><i class="fas fa-hand-pointer"></i> 拖拽旋转</span>
          <span class="hint-item"><i class="fas fa-search-plus"></i> 滚轮缩放查看省份</span>
          <span class="hint-item"><i class="fas fa-map-pin"></i> 点击省份选择出生地</span>
        </p>
      </div>

      <div class="map-layout">
        <!-- 3D地图 -->
        <div class="map-container" ref="mapContainer">
          <canvas ref="canvas" class="planet-canvas"></canvas>
          <div class="map-overlay">
            <div class="zoom-indicator">
              <i class="fas fa-search"></i>
              <span>{{ zoomLevel }}x</span>
            </div>
            <div v-if="hoveredRegion" class="region-hover-label">
              <i class="fas fa-location-dot"></i> {{ hoveredRegion.name }}
            </div>
          </div>
          <div class="map-hint" v-if="zoomLevel < 2">
            <i class="fas fa-search-plus"></i> 放大查看省份详情
          </div>
        </div>

        <!-- 详情面板 -->
        <Transition name="slide">
          <div v-if="selectedPlanet" class="planet-detail-panel">
            <div class="detail-header">
              <h3>
                <span class="planet-dot" :style="{background: selectedPlanet.color}"></span>
                {{ selectedPlanet.name }}
                <span v-if="selectedRegion" class="selected-badge">
                  <i class="fas fa-check-circle"></i> 已选: {{ selectedRegion.name }}
                </span>
              </h3>
              <button class="close-detail" @click="deselectPlanet"><i class="fas fa-times"></i></button>
            </div>
            <p class="detail-desc">{{ selectedPlanet.desc }}</p>
            
            <div class="detail-features">
              <span v-for="f in selectedPlanet.features" :key="f" class="feature-tag">
                <i class="fas fa-tag"></i> {{ f }}
              </span>
            </div>

            <div class="detail-difficulty">
              难度: <span :class="'diff-' + selectedPlanet.difficulty">
                <i class="fas fa-star" v-for="n in selectedPlanet.difficulty" :key="'s'+n"></i>
                <i class="far fa-star" v-for="n in (3 - selectedPlanet.difficulty)" :key="'e'+n"></i>
              </span>
            </div>

            <!-- 省份列表 -->
            <div class="regions-section" v-if="selectedPlanet.regions">
              <h4>
                <i class="fas fa-map-marked-alt"></i> 
                选择出生区域 
                <span class="region-hint">（点击地图或下方列表）</span>
              </h4>
              <div class="regions-list custom-scroll">
                <div
                  v-for="(region, idx) in selectedPlanet.regions"
                  :key="idx"
                  class="region-card"
                  :class="{ selected: selectedRegion?.name === region.name }"
                  @click="selectRegion(region)"
                >
                  <div class="region-header">
                    <span class="region-name">
                      <i class="fas fa-map-pin" :style="{color: selectedRegion?.name === region.name ? '#ffd700' : 'rgba(212,168,83,0.5)'}"></i>
                      {{ region.name }}
                    </span>
                    <i v-if="selectedRegion?.name === region.name" class="fas fa-check-circle" style="color:#4ade80;"></i>
                  </div>
                  <div class="region-desc">{{ region.desc }}</div>
                  <div class="region-cities">
                    <span v-for="city in region.cities" :key="city" class="city-tag">
                      <i class="fas fa-city"></i> {{ city }}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <button class="btn-select-planet" :disabled="!selectedRegion" @click="confirm">
              <i class="fas fa-rocket"></i>
              {{ selectedRegion ? '降临 ' + selectedPlanet.name + ' · ' + selectedRegion.name : '请先选择出生区域' }}
            </button>
          </div>
        </Transition>
      </div>

      <div class="action-bar">
        <button class="btn-back" @click="$emit('back')"><i class="fas fa-arrow-left"></i> 返回</button>
        <button class="btn-confirm" :disabled="!selectedRegion" @click="confirm">
          <span>降临此星</span><i class="fas fa-rocket"></i>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import * as THREE from 'three'
import { PLANETS } from '../data/worldData.js'

const emit = defineEmits(['confirm', 'back'])

const mapContainer = ref(null)
const canvas = ref(null)
const selectedPlanet = ref(null)
const selectedRegion = ref(null)
const hoveredRegion = ref(null)
const zoomLevel = ref(1)

let scene, camera, renderer
let planetMeshes = []
let regionMarkers = []
let linesGroup
let animId
let raycaster, mouse
let isDragging = false, dragStart = { x: 0, y: 0 }
let targetZoom = 12, currentZoom = 12
let autoRotate = true
let hoveredMarker = null
let allMarkers = []

// 相机聚焦动画
const defaultCamPos = new THREE.Vector3(0, 4, 13)
const defaultLookAt = new THREE.Vector3(0, 0, 0)
let targetCamPos = defaultCamPos.clone()
let targetLookAt = defaultLookAt.clone()
let currentCamPos = defaultCamPos.clone()
let currentLookAt = defaultLookAt.clone()
let isFocusing = false

onMounted(() => {
  initThreeJS()
  window.addEventListener('resize', onResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', onResize)
  if (animId) cancelAnimationFrame(animId)
  if (renderer) renderer.dispose()
})

function initThreeJS() {
  const container = mapContainer.value
  const w = container.clientWidth; const h = container.clientHeight

  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(50, w / h, 0.5, 60)
  camera.position.set(0, 4, 13)
  camera.lookAt(0, 0, 0)

  renderer = new THREE.WebGLRenderer({ canvas: canvas.value, antialias: true, alpha: true })
  renderer.setSize(w, h)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

  raycaster = new THREE.Raycaster()
  mouse = new THREE.Vector2()

  // 星空背景
  const starsGeo = new THREE.BufferGeometry()
  const starsPos = new Float32Array(1000 * 3)
  for (let i = 0; i < 1000; i++) {
    starsPos[i * 3] = (Math.random() - 0.5) * 40
    starsPos[i * 3 + 1] = (Math.random() - 0.5) * 30
    starsPos[i * 3 + 2] = (Math.random() - 0.5) * 25
  }
  starsGeo.setAttribute('position', new THREE.BufferAttribute(starsPos, 3))
  scene.add(new THREE.Points(starsGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.02, transparent: true, opacity: 0.7 })))

  // 光照
  scene.add(new THREE.AmbientLight(0x333344, 1.5))
  const dirLight = new THREE.DirectionalLight(0xffffff, 1.5)
  dirLight.position.set(5, 5, 5)
  scene.add(dirLight)

  // 创建星球
  PLANETS.forEach((pData, idx) => {
    const geo = new THREE.SphereGeometry(pData.size * 0.6, 64, 64)
    const color = new THREE.Color(pData.color)
    
    // 带纹理感的材质
    const mat = new THREE.MeshPhongMaterial({
      color, emissive: color.clone().multiplyScalar(0.15),
      specular: 0x222222, shininess: 10,
      transparent: true, opacity: 0.92
    })
    
    const sphere = new THREE.Mesh(geo, mat)
    sphere.position.set(pData.pos[0], pData.pos[1], pData.pos[2])
    sphere.userData = { planet: pData, index: idx, type: 'planet' }
    scene.add(sphere)
    planetMeshes.push(sphere)

    // 光环
    const ringGeo = new THREE.TorusGeometry(pData.size * 0.68, 0.02, 16, 80)
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: color.clone().multiplyScalar(1.6), transparent: true, opacity: 0.3 }))
    ring.rotation.x = Math.PI / 2 + Math.random() * 0.4
    ring.rotation.y = Math.random() * Math.PI
    sphere.add(ring)

    // 大气光晕
    const glowGeo = new THREE.SphereGeometry(pData.size * 0.65, 32, 32)
    const glowMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.08 })
    const glow = new THREE.Mesh(glowGeo, glowMat)
    sphere.add(glow)

    // 星球名称标签
    const label = createLabel(pData.name, '#ffd700', 32)
    label.position.set(0, pData.size * 0.85 + 0.4, 0)
    label.scale.set(1.4, 0.45, 1)
    sphere.add(label)

    // 省份标记点（小圆点，分布在星球表面）
    if (pData.regions) {
      pData.regions.forEach((region, ri) => {
        // 使用斐波那契球面分布生成位置
        const phi = Math.acos(1 - 2 * (ri + 0.5) / pData.regions.length)
        const theta = Math.PI * (1 + Math.sqrt(5)) * ri
        const r = pData.size * 0.62
        
        const x = r * Math.sin(phi) * Math.cos(theta)
        const y = r * Math.cos(phi)
        const z = r * Math.sin(phi) * Math.sin(theta)
        
        // 标记点
        const dotGeo = new THREE.SphereGeometry(0.06, 8, 8)
        const dotMat = new THREE.MeshBasicMaterial({ color: 0xffd700, transparent: true, opacity: 0.9 })
        const dot = new THREE.Mesh(dotGeo, dotMat)
        dot.position.set(x, y, z)
        dot.userData = { planet: pData, region, type: 'marker' }
        dot.visible = false // 默认隐藏，放大时显示
        sphere.add(dot)
        allMarkers.push(dot)
        
        // 省份名称标签
        const rLabel = createLabel(region.name, '#ffd700', 20)
        rLabel.position.set(x * 1.08, y * 1.08, z * 1.08)
        rLabel.scale.set(0.5, 0.16, 1)
        rLabel.visible = false
        rLabel.userData = { type: 'regionLabel', region }
        sphere.add(rLabel)
        allMarkers.push(rLabel)
      })
    }
  })

  // 传送阵连线
  linesGroup = new THREE.Group()
  scene.add(linesGroup)
  drawConnections()

  // 交互事件
  canvas.value.addEventListener('mousedown', onMouseDown)
  canvas.value.addEventListener('mousemove', onMouseMoveCanvas)
  canvas.value.addEventListener('mouseup', onMouseUp)
  canvas.value.addEventListener('wheel', onWheel, { passive: false })
  canvas.value.addEventListener('touchstart', onTouchStart, { passive: false })
  canvas.value.addEventListener('touchmove', onTouchMove, { passive: false })
  canvas.value.addEventListener('touchend', onTouchEnd)

  animate()
}

function createLabel(text, color, fontSize) {
  const c2 = document.createElement('canvas')
  c2.width = 256; c2.height = 64
  const ctx = c2.getContext('2d')
  ctx.clearRect(0, 0, 256, 64)
  ctx.font = `bold ${fontSize}px "Microsoft YaHei"`
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.shadowColor = 'rgba(0,0,0,0.8)'
  ctx.shadowBlur = 4
  ctx.fillText(text, 128, 32)
  const tex = new THREE.CanvasTexture(c2)
  tex.minFilter = THREE.LinearFilter
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }))
}

function drawConnections() {
  linesGroup.clear()
  const mat = new THREE.LineBasicMaterial({ color: 0xd4a853, transparent: true, opacity: 0.15 })
  const fengyuan = planetMeshes.find(p => p.userData.planet.id === 'fengyuan')
  if (fengyuan) {
    planetMeshes.forEach(p => {
      if (p.userData.planet.id === 'fengyuan') return
      linesGroup.add(new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([fengyuan.position.clone(), p.position.clone()]), mat))
    })
  }
}

function updateMarkerVisibility() {
  const zoom = currentZoom
  const visible = zoom < 8 // 缩放到足够近时显示省份标记
  allMarkers.forEach(m => { m.visible = visible })
  zoomLevel.value = Math.round((25 - zoom) / 2.5) || 1
}

function animate() {
  animId = requestAnimationFrame(animate)
  
  // 星球自转
  planetMeshes.forEach((p, i) => { p.rotation.y += 0.002 + i * 0.0008 })
  
  // 场景自动旋转 (仅在非聚焦且非拖拽时)
  if (autoRotate && !isDragging && !isFocusing) {
    scene.rotation.y += 0.0005
  }
  
  // 缩放平滑过渡
  currentZoom += (targetZoom - currentZoom) * 0.08
  
  // 相机位置平滑过渡 (聚焦星球时)
  if (isFocusing || !targetCamPos.equals(defaultCamPos)) {
    currentCamPos.lerp(targetCamPos, 0.06)
    currentLookAt.lerp(targetLookAt, 0.06)
    camera.position.copy(currentCamPos)
    camera.lookAt(currentLookAt)
    
    // 检查是否已到达目标
    if (currentCamPos.distanceTo(targetCamPos) < 0.05 && targetCamPos.equals(defaultCamPos)) {
      isFocusing = false
      camera.position.set(defaultCamPos.x, defaultCamPos.y, defaultCamPos.z)
      camera.lookAt(defaultLookAt)
      currentCamPos.copy(defaultCamPos)
      currentLookAt.copy(defaultLookAt)
    }
  } else if (!isFocusing) {
    camera.position.z = currentZoom
    camera.position.x = 0
    camera.position.y = 4
    camera.lookAt(defaultLookAt)
  }
  
  updateMarkerVisibility()
  renderer.render(scene, camera)
}

function onResize() {
  const c = mapContainer.value
  if (!c || !camera || !renderer) return
  camera.aspect = c.clientWidth / c.clientHeight
  camera.updateProjectionMatrix()
  renderer.setSize(c.clientWidth, c.clientHeight)
}

// 获取鼠标下的可交互对象
function getIntersections(e) {
  const rect = canvas.value.getBoundingClientRect()
  mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
  mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
  raycaster.setFromCamera(mouse, camera)
  
  const allObjects = [...planetMeshes, ...allMarkers]
  return raycaster.intersectObjects(allObjects, false)
}

function onMouseDown(e) {
  isDragging = true
  autoRotate = false
  dragStart = { x: e.clientX, y: e.clientY }
}

function onMouseMoveCanvas(e) {
  if (isDragging) {
    const dx = e.clientX - dragStart.x; const dy = e.clientY - dragStart.y
    scene.rotation.y += dx * 0.004
    scene.rotation.x += dy * 0.002
    scene.rotation.x = Math.max(-1.2, Math.min(1.2, scene.rotation.x))
    dragStart = { x: e.clientX, y: e.clientY }
    return
  }

  // 悬停检测
  const intersects = getIntersections(e)
  if (intersects.length > 0) {
    const obj = intersects[0].object
    if (obj.userData.type === 'marker') {
      hoveredRegion.value = obj.userData.region
      canvas.value.style.cursor = 'pointer'
      return
    }
    if (obj.userData.type === 'planet') {
      hoveredRegion.value = null
      canvas.value.style.cursor = 'pointer'
      return
    }
  }
  hoveredRegion.value = null
  canvas.value.style.cursor = isDragging ? 'grabbing' : 'grab'
}

function onMouseUp(e) {
  const dx = Math.abs(e.clientX - dragStart.x)
  const dy = Math.abs(e.clientY - dragStart.y)
  
  if (dx < 3 && dy < 3) {
    const intersects = getIntersections(e)
    if (intersects.length > 0) {
      const obj = intersects[0].object
      if (obj.userData.type === 'marker' && obj.userData.region) {
        if (selectedPlanet.value?.id === obj.userData.planet.id) {
          selectRegion(obj.userData.region)
        } else {
          selectedPlanet.value = obj.userData.planet
          selectedRegion.value = obj.userData.region
          highlightSelected()
          // 聚焦到新星球
          const parentPlanet = planetMeshes.find(p => p.userData.planet.id === obj.userData.planet.id)
          if (parentPlanet) focusOnPlanet(parentPlanet)
        }
      } else if (obj.userData.type === 'planet') {
        selectedPlanet.value = obj.userData.planet
        selectedRegion.value = null
        highlightSelected()
        focusOnPlanet(obj)
      }
    }
  }
  
  isDragging = false
  setTimeout(() => { if (!isDragging) autoRotate = true }, 2000)
}

function focusOnPlanet(sphere) {
  const worldPos = new THREE.Vector3()
  sphere.getWorldPosition(worldPos)
  const planetData = sphere.userData.planet
  const offsetDist = planetData.size * 1.8 + 2
  const dir = worldPos.clone().normalize()
  if (dir.length() < 0.01) dir.set(0, 0, 1)
  targetCamPos.copy(worldPos.clone().add(dir.multiplyScalar(offsetDist)))
  targetLookAt.copy(worldPos)
  currentCamPos.copy(camera.position)
  currentLookAt.copy(defaultLookAt)
  targetZoom = 6
  isFocusing = true
  autoRotate = false
  clearTimeout(window._focusTimeout)
  window._focusTimeout = setTimeout(() => {
    if (!isDragging && selectedPlanet.value) autoRotate = true
  }, 3000)
}

function onWheel(e) {
  e.preventDefault()
  targetZoom = Math.max(4, Math.min(25, targetZoom + e.deltaY * 0.008))
}

// 触摸事件
function onTouchStart(e) {
  if (e.touches.length === 1) {
    isDragging = true; autoRotate = false
    dragStart = { x: e.touches[0].clientX, y: e.touches[0].clientY }
  } else if (e.touches.length === 2) {
    // 双指缩放
    const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY)
    dragStart = { x: e.touches[0].clientX, y: e.touches[0].clientY, pinchDist: dist }
  }
}

function onTouchMove(e) {
  if (e.touches.length === 1 && isDragging) {
    e.preventDefault()
    const dx = e.touches[0].clientX - dragStart.x; const dy = e.touches[0].clientY - dragStart.y
    scene.rotation.y += dx * 0.004; scene.rotation.x += dy * 0.002
    scene.rotation.x = Math.max(-1.2, Math.min(1.2, scene.rotation.x))
    dragStart = { x: e.touches[0].clientX, y: e.touches[0].clientY }
  } else if (e.touches.length === 2) {
    const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY)
    if (dragStart.pinchDist) {
      const delta = dragStart.pinchDist - dist
      targetZoom = Math.max(4, Math.min(25, targetZoom + delta * 0.02))
      dragStart.pinchDist = dist
    }
  }
}

function onTouchEnd() {
  isDragging = false
  setTimeout(() => { if (!isDragging) autoRotate = true }, 2000)
}

function selectRegion(region) {
  selectedRegion.value = region
  if (!selectedPlanet.value) return
  // 更新标记颜色
  allMarkers.forEach(m => {
    if (m.userData.type === 'marker' && m.userData.region?.name === region.name) {
      m.material.color.set('#ffd700')
      m.material.opacity = 1
      m.scale.set(1.5, 1.5, 1.5)
    } else if (m.userData.type === 'marker') {
      m.material.color.set('#ffffff')
      m.material.opacity = 0.5
      m.scale.set(1, 1, 1)
    }
  })
}

function highlightSelected() {
  planetMeshes.forEach(p => {
    const isSel = p.userData.planet.id === selectedPlanet.value?.id
    p.material.emissive = new THREE.Color(p.userData.planet.color).multiplyScalar(isSel ? 0.5 : 0.15)
    p.material.opacity = isSel ? 1 : 0.85
  })
  // 重置省份选择
  selectedRegion.value = null
  allMarkers.forEach(m => {
    if (m.userData.type === 'marker') {
      m.material.color.set('#ffd700')
      m.material.opacity = 0.7
      m.scale.set(1, 1, 1)
    }
  })
}

function deselectPlanet() {
  selectedPlanet.value = null
  selectedRegion.value = null
  targetCamPos.copy(defaultCamPos)
  targetLookAt.copy(defaultLookAt)
  isFocusing = true
  targetZoom = 12
  autoRotate = true
  planetMeshes.forEach(p => {
    p.material.emissive = new THREE.Color(p.userData.planet.color).multiplyScalar(0.15)
    p.material.opacity = 0.92
  })
  allMarkers.forEach(m => {
    if (m.userData.type === 'marker') {
      m.material.color.set('#ffd700')
      m.material.opacity = 0.7
      m.scale.set(1, 1, 1)
    }
  })
}

function confirm() {
  if (selectedRegion.value && selectedPlanet.value) {
    emit('confirm', {
      planet: selectedPlanet.value,
      region: selectedRegion.value
    })
  }
}
</script>

<style scoped>
.selection-screen { width: 100%; height: 100%; background: radial-gradient(ellipse at center, #0a0a25 0%, #030310 100%); display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden; }
.content-wrapper { position: relative; z-index: 1; width: 95%; max-width: 1200px; height: 90%; display: flex; flex-direction: column; align-items: center; gap: 10px; }
.header { text-align: center; }
.step-indicator { display: flex; align-items: center; justify-content: center; gap: 0; margin-bottom: 8px; }
.step { width: 26px; height: 26px; border-radius: 50%; border: 1px solid rgba(212,168,83,0.3); display: flex; align-items: center; justify-content: center; font-size: 10px; color: rgba(212,168,83,0.4); }
.step.active { border-color: #d4a853; color: #d4a853; box-shadow: 0 0 10px rgba(212,168,83,0.3); background: rgba(212,168,83,0.1); }
.step.done { border-color: #22c55e; color: #22c55e; background: rgba(34,197,94,0.1); }
.step-line { width: 30px; height: 1px; background: rgba(212,168,83,0.2); }
.step-line.done { background: rgba(34,197,94,0.3); }
.title-cn { font-size: 22px; font-weight: 700; color: #e0d5c0; letter-spacing: 5px; display: block; }
.title-en { font-size: 10px; color: rgba(212,168,83,0.4); letter-spacing: 4px; display: block; margin-top: 3px; }
.desc { color: rgba(184,168,144,0.5); font-size: 11px; margin-top: 5px; display: flex; align-items: center; justify-content: center; gap: 16px; flex-wrap: wrap; }
.hint-item { display: flex; align-items: center; gap: 4px; }

.map-layout { flex: 1; width: 100%; display: flex; gap: 10px; overflow: hidden; }
.map-container { flex: 1; position: relative; border: 1px solid rgba(212,168,83,0.2); border-radius: 8px; overflow: hidden; background: radial-gradient(ellipse at center, rgba(10,10,40,0.5), rgba(3,3,16,0.8)); cursor: grab; }
.map-container:active { cursor: grabbing; }
.planet-canvas { width: 100%; height: 100%; display: block; }
.map-overlay { position: absolute; top: 10px; left: 50%; transform: translateX(-50%); display: flex; gap: 10px; pointer-events: none; }
.zoom-indicator { padding: 3px 10px; background: rgba(0,0,0,0.6); border-radius: 10px; font-size: 10px; color: rgba(255,255,255,0.5); display: flex; align-items: center; gap: 4px; }
.region-hover-label { padding: 4px 12px; background: rgba(15,15,35,0.9); border: 1px solid rgba(212,168,83,0.5); border-radius: 12px; font-size: 11px; color: #ffd700; display: flex; align-items: center; gap: 6px; }
.map-hint { position: absolute; bottom: 10px; left: 50%; transform: translateX(-50%); padding: 4px 14px; background: rgba(0,0,0,0.6); border-radius: 12px; font-size: 10px; color: rgba(255,255,255,0.35); pointer-events: none; }

.planet-detail-panel { width: 290px; flex-shrink: 0; background: rgba(15,15,35,0.96); border: 1px solid rgba(212,168,83,0.3); border-radius: 8px; padding: 14px; display: flex; flex-direction: column; gap: 10px; overflow-y: auto; }
.detail-header { display: flex; justify-content: space-between; align-items: flex-start; }
.detail-header h3 { font-size: 16px; color: #ffd700; display: flex; flex-direction: column; gap: 4px; }
.planet-dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
.selected-badge { font-size: 11px; color: #4ade80; display: flex; align-items: center; gap: 4px; font-weight: 400; }
.close-detail { width: 26px; height: 26px; border: 1px solid rgba(255,255,255,0.1); border-radius: 50%; color: rgba(184,168,144,0.5); display: flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; }
.close-detail:hover { border-color: rgba(255,255,255,0.3); color: #fff; }
.detail-desc { font-size: 11px; color: rgba(184,168,144,0.8); line-height: 1.5; }
.detail-features { display: flex; gap: 4px; flex-wrap: wrap; }
.feature-tag { font-size: 9px; padding: 2px 7px; background: rgba(212,168,83,0.1); border: 1px solid rgba(212,168,83,0.2); border-radius: 10px; color: #d4a853; display: flex; align-items: center; gap: 3px; }
.detail-difficulty { font-size: 10px; color: rgba(184,168,144,0.6); }
.diff-1 { color: #4ade80; } .diff-2 { color: #f59e0b; } .diff-3 { color: #ef4444; }

.regions-section { flex: 1; overflow: hidden; display: flex; flex-direction: column; }
.regions-section h4 { font-size: 12px; color: #d4a853; margin-bottom: 6px; display: flex; align-items: center; gap: 6px; }
.region-hint { font-size: 9px; color: rgba(184,168,144,0.3); font-weight: 400; }
.regions-list { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; }
.custom-scroll::-webkit-scrollbar { width: 4px; }
.custom-scroll::-webkit-scrollbar-thumb { background: rgba(212,168,83,0.2); border-radius: 2px; }
.region-card { padding: 8px 10px; background: rgba(0,0,0,0.2); border: 1px solid rgba(212,168,83,0.08); border-radius: 6px; cursor: pointer; transition: all 0.2s; }
.region-card:hover { border-color: rgba(212,168,83,0.3); background: rgba(212,168,83,0.04); }
.region-card.selected { border-color: #d4a853; background: rgba(212,168,83,0.08); }
.region-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 3px; }
.region-name { font-size: 12px; color: #e0d5c0; font-weight: 500; display: flex; align-items: center; gap: 5px; }
.region-desc { font-size: 10px; color: rgba(184,168,144,0.6); line-height: 1.4; margin-bottom: 5px; }
.region-cities { display: flex; flex-wrap: wrap; gap: 3px; }
.city-tag { font-size: 9px; padding: 1px 5px; background: rgba(212,168,83,0.04); border-radius: 6px; color: rgba(184,168,144,0.45); display: flex; align-items: center; gap: 2px; }

.btn-select-planet { width: 100%; padding: 10px; background: linear-gradient(135deg, rgba(180,130,50,0.3), rgba(100,70,20,0.3)); border: 1px solid rgba(212,168,83,0.5); border-radius: 6px; color: #ffd700; font-size: 13px; letter-spacing: 2px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: all 0.3s; }
.btn-select-planet:hover:not(:disabled) { border-color: #d4a853; box-shadow: 0 0 20px rgba(212,168,83,0.2); }
.btn-select-planet:disabled { opacity: 0.4; cursor: not-allowed; }

.slide-enter-active, .slide-leave-active { transition: all 0.3s ease; }
.slide-enter-from, .slide-leave-to { opacity: 0; transform: translateX(20px); }

.action-bar { display: flex; gap: 16px; align-items: center; padding-bottom: 6px; }
.btn-back { padding: 9px 20px; background: transparent; border: 1px solid rgba(255,255,255,0.12); border-radius: 4px; color: rgba(184,168,144,0.6); font-size: 13px; cursor: pointer; display: flex; align-items: center; gap: 6px; transition: all 0.2s; }
.btn-back:hover { border-color: rgba(255,255,255,0.3); color: #e0d5c0; }
.btn-confirm { padding: 11px 36px; background: linear-gradient(135deg, rgba(180,130,50,0.3), rgba(100,70,20,0.3)); border: 1px solid rgba(212,168,83,0.5); border-radius: 4px; color: #ffd700; font-size: 15px; letter-spacing: 3px; cursor: pointer; display: flex; align-items: center; gap: 8px; transition: all 0.3s; }
.btn-confirm:hover:not(:disabled) { border-color: #d4a853; box-shadow: 0 0 20px rgba(212,168,83,0.2); }
.fade-in { animation: fadeIn 0.5s ease; }
@keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
@media (max-width: 768px) { .map-layout { flex-direction: column; } .planet-detail-panel { width: 100%; max-height: 200px; flex-shrink: 1; } .title-cn { font-size: 20px; } .desc { font-size: 10px; gap: 8px; } }
@media (max-width: 480px) { .regions-list { max-height: 120px; } .action-bar { flex-direction: column; width: 100%; } .btn-confirm, .btn-back { width: 100%; justify-content: center; } .map-container { height: 250px; } }
</style>
