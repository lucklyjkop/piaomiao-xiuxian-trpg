<template>
  <Teleport to="body">
    <Transition name="ctx-fade">
      <div
        v-if="visible"
        class="context-menu"
        :style="{ left: pos.x + 'px', top: pos.y + 'px' }"
        @click.stop
      >
        <button class="ctx-item" @click="handleReroll">
          <i class="fas fa-dice"></i> 重roll本层
        </button>
        <button class="ctx-item danger" @click="handleDelete">
          <i class="fas fa-trash"></i> 删除本层及之后
        </button>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  messageIndex: Number
})

const emit = defineEmits(['reroll', 'delete'])

const visible = ref(false)
const pos = ref({ x: 0, y: 0 })

function show(e) {
  pos.value = { x: e.clientX, y: e.clientY }
  visible.value = true
  // 自动调整位置防止溢出
  const menuW = 180; const menuH = 80
  if (pos.value.x + menuW > window.innerWidth) pos.value.x -= menuW
  if (pos.value.y + menuH > window.innerHeight) pos.value.y -= menuH
}

function hide() {
  visible.value = false
}

function handleReroll() {
  hide()
  emit('reroll', props.messageIndex)
}

function handleDelete() {
  hide()
  emit('delete', props.messageIndex)
}

function onGlobalClick() { hide() }

onMounted(() => {
  document.addEventListener('click', onGlobalClick)
})

onUnmounted(() => {
  document.removeEventListener('click', onGlobalClick)
})

defineExpose({ show, hide })
</script>

<style scoped>
.context-menu {
  position: fixed; z-index: 1000;
  min-width: 170px;
  background: rgba(20,18,35,0.98);
  border: 1px solid rgba(212,168,83,0.3);
  border-radius: 8px;
  padding: 4px;
  box-shadow: 0 8px 30px rgba(0,0,0,0.6);
  backdrop-filter: blur(10px);
}
.ctx-item {
  display: flex; align-items: center; gap: 10px;
  width: 100%; padding: 8px 12px;
  background: transparent; border: none; border-radius: 6px;
  color: rgba(184,168,144,0.8); font-size: 13px;
  cursor: pointer; text-align: left;
  transition: all 0.15s;
}
.ctx-item:hover { background: rgba(212,168,83,0.08); color: #ffd700; }
.ctx-item i { width: 16px; text-align: center; }
.ctx-item.danger:hover { background: rgba(239,68,68,0.1); color: #ef4444; }

.ctx-fade-enter-active, .ctx-fade-leave-active { transition: all 0.15s ease; }
.ctx-fade-enter-from, .ctx-fade-leave-to { opacity: 0; transform: scale(0.9); }
</style>
