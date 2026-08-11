// IndexedDB 存储层 - 替代 localStorage
// 支持大数据量存储、事务、索引

const DB_NAME = 'piaomiao_trpg'
const DB_VERSION = 1

let dbPromise = null

function openDB() {
  if (dbPromise) return dbPromise
  
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    
    request.onupgradeneeded = (event) => {
      const db = event.target.result
      // 主存储表
      if (!db.objectStoreNames.contains('store')) {
        db.createObjectStore('store', { keyPath: 'key' })
      }
      // 故事消息表
      if (!db.objectStoreNames.contains('messages')) {
        const msgStore = db.createObjectStore('messages', { keyPath: 'id', autoIncrement: true })
        msgStore.createIndex('timestamp', 'timestamp', { unique: false })
      }
      // 快照表
      if (!db.objectStoreNames.contains('snapshots')) {
        db.createObjectStore('snapshots', { keyPath: 'layerIndex' })
      }
    }
    
    request.onsuccess = (event) => {
      resolve(event.target.result)
    }
    
    request.onerror = (event) => {
      console.error('IndexedDB error:', event.target.error)
      reject(event.target.error)
    }
  })
  
  return dbPromise
}

// ============ 通用存储操作 ============

// 保存键值
export async function dbSet(key, value) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('store', 'readwrite')
    const store = tx.objectStore('store')
    const data = { key, value, updatedAt: Date.now() }
    store.put(data)
    tx.oncomplete = () => resolve(true)
    tx.onerror = (e) => reject(e.target.error)
  })
}

// 读取键值
export async function dbGet(key) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('store', 'readonly')
    const store = tx.objectStore('store')
    const request = store.get(key)
    request.onsuccess = () => resolve(request.result?.value ?? null)
    request.onerror = (e) => reject(e.target.error)
  })
}

// 删除键值
export async function dbDel(key) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('store', 'readwrite')
    const store = tx.objectStore('store')
    store.delete(key)
    tx.oncomplete = () => resolve(true)
    tx.onerror = (e) => reject(e.target.error)
  })
}

// 获取所有键值（带前缀过滤）
export async function dbGetAll(prefix = '') {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('store', 'readonly')
    const store = tx.objectStore('store')
    const request = store.getAll()
    request.onsuccess = () => {
      const all = request.result || []
      if (prefix) {
        resolve(all.filter(item => item.key.startsWith(prefix)).map(item => item.value))
      } else {
        resolve(all)
      }
    }
    request.onerror = (e) => reject(e.target.error)
  })
}

// ============ 消息存储 ============

// 保存消息列表
export async function dbSaveMessages(messages) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('messages', 'readwrite')
    const store = tx.objectStore('messages')
    // 清空旧消息
    store.clear()
    // 批量写入
    for (const msg of messages) {
      store.put(msg)
    }
    tx.oncomplete = () => resolve(true)
    tx.onerror = (e) => reject(e.target.error)
  })
}

// 读取所有消息
export async function dbLoadMessages() {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('messages', 'readonly')
    const store = tx.objectStore('messages')
    const index = store.index('timestamp')
    const request = index.getAll()
    request.onsuccess = () => resolve(request.result || [])
    request.onerror = (e) => reject(e.target.error)
  })
}

// 删除指定ID之后的消息（用于删除+rollback）
export async function dbDeleteMessagesFrom(id) {
  const db = await openDB()
  const allMessages = await dbLoadMessages()
  const idx = allMessages.findIndex(m => m.id === id)
  if (idx === -1) return false
  const toDelete = allMessages.slice(idx)
  
  return new Promise((resolve, reject) => {
    const tx = db.transaction('messages', 'readwrite')
    const store = tx.objectStore('messages')
    for (const msg of toDelete) {
      store.delete(msg.id)
    }
    tx.oncomplete = () => resolve(true)
    tx.onerror = (e) => reject(e.target.error)
  })
}

// ============ 快照存储 ============

// 保存层级快照（变量+记忆状态）
export async function dbSaveSnapshot(layerIndex, snapshot) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('snapshots', 'readwrite')
    const store = tx.objectStore('snapshots')
    store.put({ layerIndex, ...snapshot, timestamp: Date.now() })
    tx.oncomplete = () => resolve(true)
    tx.onerror = (e) => reject(e.target.error)
  })
}

// 读取指定层级的快照
export async function dbGetSnapshot(layerIndex) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('snapshots', 'readonly')
    const store = tx.objectStore('snapshots')
    const request = store.get(layerIndex)
    request.onsuccess = () => resolve(request.result || null)
    request.onerror = (e) => reject(e.target.error)
  })
}

// 删除指定层级及之后的快照
export async function dbDeleteSnapshotsFrom(layerIndex) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('snapshots', 'readwrite')
    const store = tx.objectStore('snapshots')
    const range = IDBKeyRange.lowerBound(layerIndex)
    const request = store.openCursor(range)
    request.onsuccess = (event) => {
      const cursor = event.target.result
      if (cursor) {
        cursor.delete()
        cursor.continue()
      } else {
        resolve(true)
      }
    }
    request.onerror = (e) => reject(e.target.error)
  })
}

// ============ 初始化 ============
export async function initDB() {
  await openDB()
  console.log('IndexedDB initialized')
}
