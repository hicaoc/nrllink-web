import { ref, computed } from 'vue'
import { getToken } from '@/utils/auth'

export function roomSpeakers(room) {
  if (room && Array.isArray(room.speakers) && room.speakers.length > 0) {
    return room.speakers
  }
  if (room && room.callsign) {
    return [{ callsign: room.callsign, ssid: room.ssid }]
  }
  return []
}

export function roomSpeakerCount(room) {
  return roomSpeakers(room).length
}

export function roomSpeakerText(room) {
  return roomSpeakers(room)
    .map((item) => `${item.callsign}-${item.ssid}`)
    .join(' / ')
}

export function buildMonitorWsUrl(
  baseApi = import.meta.env.VITE_BASE_API || '',
  token = getToken()
) {
  let baseUrl = baseApi || ''
  if (!baseUrl || baseUrl.startsWith('/')) {
    const origin = typeof window !== 'undefined' ? window.location.origin : ''
    baseUrl = `${origin}${baseUrl}`
  }
  baseUrl = baseUrl.replace(/^http:/i, 'ws:').replace(/^https:/i, 'wss:')
  const url = `${baseUrl.replace(/\/$/, '')}/ws/calls`
  return token ? `${url}?token=${encodeURIComponent(token)}` : url
}

export function useCallMonitor(options = {}) {
  const WebSocketCtor = options.WebSocket || (typeof WebSocket !== 'undefined' ? WebSocket : null)

  const wsConnected = ref(false)
  const wsConnecting = ref(false)
  const rooms = ref([])
  const recentCalls = ref([])
  const subscribedRoomKeys = ref([])
  const totalSubs = ref(0)
  const connectedClients = ref(0)
  const onlineDevices = ref(0)
  const volume = ref(0.9)
  const muted = ref(false)
  const audioLevel = ref(0)
  const audioReady = ref(false)

  let websock = null
  let wsRetryTimer = null
  let wsPingTimer = null
  let levelDecayTimer = null
  let monitorDestroyed = false
  let audioContext = null
  let audioGainNode = null
  let audioWorker = null
  let nextPlayTime = 0
  let desiredRoomKeys = new Set()

  const activeRoomCount = computed(() => rooms.value.filter((item) => item.active).length)

  function syncGainValue() {
    if (!audioGainNode) return
    audioGainNode.gain.value = muted.value ? 0 : Math.max(0, Math.min(1, Number(volume.value) || 0))
  }

  function setVolume(val) {
    const clamped = Math.max(0, Math.min(1, Number(val)))
    volume.value = Number.isNaN(clamped) ? 0.9 : clamped
    if (volume.value > 0 && muted.value) {
      muted.value = false
    }
    syncGainValue()
  }

  function toggleMute() {
    muted.value = !muted.value
    syncGainValue()
  }

  function applyLiveStats(payload, fallbackZero = false) {
    totalSubs.value =
      typeof payload.total_subs === 'number'
        ? payload.total_subs
        : fallbackZero
          ? 0
          : totalSubs.value
    connectedClients.value =
      typeof payload.connected_clients === 'number'
        ? payload.connected_clients
        : fallbackZero
          ? 0
          : connectedClients.value
    onlineDevices.value =
      typeof payload.online_devices === 'number'
        ? payload.online_devices
        : fallbackZero
          ? 0
          : onlineDevices.value
  }

  function mergeRoomState(roomState) {
    const index = rooms.value.findIndex((item) => item.room_key === roomState.room_key)
    if (index === -1) {
      rooms.value = [...rooms.value, roomState]
      return
    }
    const nextRooms = [...rooms.value]
    nextRooms.splice(index, 1, { ...nextRooms[index], ...roomState })
    rooms.value = nextRooms
  }

  function sendWsPayload(payload) {
    if (!websock || websock.readyState !== 1) {
      return false
    }
    websock.send(JSON.stringify(payload))
    return true
  }

  function restoreDesiredSubscriptions() {
    if (!desiredRoomKeys.size || !audioReady.value) return
    const existingKeys = new Set(rooms.value.map((r) => r.room_key))
    const validKeys = [...desiredRoomKeys].filter(
      (key) => existingKeys.has(key) && !subscribedRoomKeys.value.includes(key)
    )
    if (validKeys.length > 0) {
      sendWsPayload({
        action: 'subscribe',
        room_keys: validKeys,
      })
    }
  }

  function handleMonitorJSON(payload) {
    if (!payload || typeof payload !== 'object') return
    switch (payload.type) {
      case 'snapshot':
        rooms.value = Array.isArray(payload.rooms) ? payload.rooms : []
        recentCalls.value = Array.isArray(payload.recent_calls) ? payload.recent_calls : []
        subscribedRoomKeys.value = Array.isArray(payload.subscriptions) ? payload.subscriptions : []
        applyLiveStats(payload)
        restoreDesiredSubscriptions()
        break
      case 'stats':
        applyLiveStats(payload, true)
        break
      case 'room_state':
        if (payload.room) {
          mergeRoomState(payload.room)
        }
        break
      case 'recent_calls':
        recentCalls.value = Array.isArray(payload.recent_calls) ? payload.recent_calls : []
        break
      case 'subscriptions':
        subscribedRoomKeys.value = Array.isArray(payload.subscriptions) ? payload.subscriptions : []
        desiredRoomKeys = new Set(subscribedRoomKeys.value)
        break
      default:
        break
    }
  }

  async function ensureAudioReady() {
    if (!audioContext) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (!AudioCtx) {
        throw new Error('当前浏览器不支持音频播放')
      }
      audioContext = new AudioCtx({ sampleRate: 8000 })
      audioGainNode = audioContext.createGain()
      syncGainValue()
      audioGainNode.connect(audioContext.destination)
      nextPlayTime = audioContext.currentTime
    }

    if (audioContext.state === 'suspended') {
      await audioContext.resume()
    }
    audioReady.value = true
  }

  function initAudioWorker() {
    if (audioWorker) return
    audioWorker = new Worker(new URL('@/workers/alawDecode.worker.js', import.meta.url), {
      type: 'module',
    })
    audioWorker.onmessage = (e) => {
      playPcmBuffer(e.data.pcm)
    }
  }

  function updateAudioLevel(pcm) {
    if (!pcm || pcm.length === 0 || muted.value) {
      audioLevel.value = 0
      return
    }
    let sumSq = 0
    for (let i = 0; i < pcm.length; i += 1) {
      sumSq += pcm[i] * pcm[i]
    }
    const rms = Math.sqrt(sumSq / pcm.length)
    const normalized = Math.min(1, rms * 3.5)
    audioLevel.value = Math.max(normalized, audioLevel.value * 0.5)

    if (levelDecayTimer) {
      clearTimeout(levelDecayTimer)
    }
    levelDecayTimer = window.setTimeout(() => {
      audioLevel.value = 0
      levelDecayTimer = null
    }, 260)
  }

  function playPcmBuffer(pcm) {
    if (!audioContext || !audioGainNode) return

    updateAudioLevel(pcm)

    const buffer = audioContext.createBuffer(1, pcm.length, 8000)
    buffer.copyToChannel(pcm, 0)

    const source = audioContext.createBufferSource()
    source.buffer = buffer
    source.connect(audioGainNode)

    const now = audioContext.currentTime
    if (nextPlayTime < now || nextPlayTime - now > 1) {
      nextPlayTime = now + 0.05
    }

    source.start(nextPlayTime)
    nextPlayTime += buffer.duration
  }

  function playG711Frame(g711Bytes) {
    if (!audioContext || !audioGainNode) return
    initAudioWorker()
    audioWorker.postMessage({ g711Bytes: Array.from(g711Bytes) })
  }

  function handleMonitorMessage(event) {
    if (typeof event.data === 'string') {
      try {
        const payload = JSON.parse(event.data)
        handleMonitorJSON(payload)
      } catch (error) {
        console.error('Invalid monitor payload:', error)
      }
      return
    }

    const bytes = new Uint8Array(event.data)
    if (bytes.length > 0) {
      playG711Frame(bytes)
    }
  }

  function connect() {
    if (!WebSocketCtor) return
    monitorDestroyed = false
    if (websock && (websock.readyState === 1 || websock.readyState === 0)) {
      return
    }
    if (wsPingTimer) {
      clearInterval(wsPingTimer)
      wsPingTimer = null
    }

    wsConnecting.value = true
    const ws = new WebSocketCtor(buildMonitorWsUrl())
    ws.binaryType = 'arraybuffer'
    ws.onopen = () => {
      wsConnected.value = true
      wsConnecting.value = false
      wsPingTimer = window.setInterval(() => {
        if (websock && websock.readyState === 1) {
          websock.send(JSON.stringify({ action: 'ping' }))
        }
      }, 10000)
    }
    ws.onmessage = handleMonitorMessage
    ws.onerror = () => {
      wsConnected.value = false
    }
    ws.onclose = () => {
      wsConnected.value = false
      wsConnecting.value = false
      if (wsPingTimer) {
        clearInterval(wsPingTimer)
        wsPingTimer = null
      }
      websock = null
      if (!monitorDestroyed) {
        wsRetryTimer = window.setTimeout(() => {
          connect()
        }, 2000)
      }
    }
    websock = ws
  }

  function handleWindowUnload() {
    monitorDestroyed = true
    if (wsRetryTimer) {
      clearTimeout(wsRetryTimer)
      wsRetryTimer = null
    }
    if (wsPingTimer) {
      clearInterval(wsPingTimer)
      wsPingTimer = null
    }
    if (websock) {
      try {
        websock.close(1000, 'page unload')
      } catch (error) {
        console.error('Failed to close monitor websocket:', error)
      }
      websock = null
    }
  }

  function destroy() {
    monitorDestroyed = true
    if (wsRetryTimer) {
      clearTimeout(wsRetryTimer)
      wsRetryTimer = null
    }
    if (wsPingTimer) {
      clearInterval(wsPingTimer)
      wsPingTimer = null
    }
    if (levelDecayTimer) {
      clearTimeout(levelDecayTimer)
      levelDecayTimer = null
    }
    if (websock) {
      websock.close()
      websock = null
    }
    if (audioContext) {
      audioContext.close()
      audioContext = null
      audioGainNode = null
    }
    if (audioWorker) {
      audioWorker.terminate()
      audioWorker = null
    }
    audioReady.value = false
    audioLevel.value = 0
  }

  async function subscribeRooms(roomKeys) {
    if (!websock || websock.readyState !== 1) return false
    const uniqueKeys = [...new Set((roomKeys || []).filter(Boolean))].filter(
      (key) => !subscribedRoomKeys.value.includes(key)
    )
    if (uniqueKeys.length === 0) return true

    try {
      await ensureAudioReady()
    } catch (error) {
      console.error('Audio init failed:', error)
      return false
    }

    uniqueKeys.forEach((key) => desiredRoomKeys.add(key))
    return sendWsPayload({
      action: 'subscribe',
      room_keys: uniqueKeys,
    })
  }

  function unsubscribeRooms(roomKeys) {
    if (!websock || websock.readyState !== 1) return false
    const uniqueKeys = [...new Set((roomKeys || []).filter(Boolean))].filter((key) =>
      subscribedRoomKeys.value.includes(key)
    )
    if (uniqueKeys.length === 0) return true

    uniqueKeys.forEach((key) => desiredRoomKeys.delete(key))
    return sendWsPayload({
      action: 'unsubscribe',
      room_keys: uniqueKeys,
    })
  }

  function unsubscribeAll() {
    if (subscribedRoomKeys.value.length === 0) {
      desiredRoomKeys.clear()
      return true
    }
    desiredRoomKeys.clear()
    return unsubscribeRooms([...subscribedRoomKeys.value])
  }

  async function toggleRoomSubscription(roomKey) {
    if (!roomKey || !websock || websock.readyState !== 1) return false
    if (subscribedRoomKeys.value.includes(roomKey)) {
      return unsubscribeRooms([roomKey])
    }
    return subscribeRooms([roomKey])
  }

  return {
    wsConnected,
    wsConnecting,
    rooms,
    recentCalls,
    subscribedRoomKeys,
    activeRoomCount,
    totalSubs,
    connectedClients,
    onlineDevices,
    volume,
    muted,
    audioLevel,
    audioReady,
    connect,
    destroy,
    handleWindowUnload,
    handleMonitorJSON,
    handleMonitorMessage,
    subscribeRooms,
    unsubscribeRooms,
    unsubscribeAll,
    toggleRoomSubscription,
    setVolume,
    toggleMute,
    roomSpeakers,
    roomSpeakerCount,
    roomSpeakerText,
  }
}
