import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import {
  buildMonitorWsUrl,
  roomSpeakerCount,
  roomSpeakers,
  roomSpeakerText,
  useCallMonitor,
} from '@/composables/useCallMonitor'

class MockWebSocket {
  static instances = []

  constructor(url) {
    this.url = url
    this.readyState = 0
    this.binaryType = ''
    this.sent = []
    this.closed = false
    MockWebSocket.instances.push(this)
  }

  open() {
    this.readyState = 1
    if (this.onopen) this.onopen()
  }

  emitJSON(payload) {
    if (this.onmessage) {
      this.onmessage({ data: JSON.stringify(payload) })
    }
  }

  send(data) {
    this.sent.push(JSON.parse(data))
  }

  close() {
    this.readyState = 3
    this.closed = true
    if (this.onclose) this.onclose()
  }
}

class MockAudioContext {
  constructor() {
    this.state = 'running'
    this.currentTime = 0
    this.destination = {}
    this.gainNode = {
      gain: { value: 1 },
      connect: vi.fn(),
    }
  }

  createGain() {
    return this.gainNode
  }

  resume() {
    this.state = 'running'
    return Promise.resolve()
  }

  close() {
    return Promise.resolve()
  }
}

describe('useCallMonitor helpers', () => {
  it('formats single and multiple speakers', () => {
    expect(roomSpeakers(null)).toEqual([])
    expect(roomSpeakerCount({ callsign: 'BG4XXX', ssid: 100 })).toBe(1)
    expect(roomSpeakerText({ callsign: 'BG4XXX', ssid: 100 })).toBe('BG4XXX-100')
    expect(
      roomSpeakerText({
        speakers: [
          { callsign: 'BA4AA', ssid: 1 },
          { callsign: 'BD4BB', ssid: 2 },
        ],
      })
    ).toBe('BA4AA-1 / BD4BB-2')
  })

  it('builds ws/wss URLs with optional token', () => {
    expect(buildMonitorWsUrl('https://js.nrlptt.com/api/', '')).toBe(
      'wss://js.nrlptt.com/api/ws/calls'
    )
    expect(buildMonitorWsUrl('http://127.0.0.1:8080', 'abc 123')).toBe(
      'ws://127.0.0.1:8080/ws/calls?token=abc%20123'
    )
  })
})

describe('useCallMonitor composable', () => {
  const originalAudioCtx = window.AudioContext

  beforeEach(() => {
    MockWebSocket.instances = []
    window.AudioContext = MockAudioContext
  })

  afterEach(() => {
    window.AudioContext = originalAudioCtx
  })

  it('loads all rooms from snapshot and merges room_state updates', () => {
    const monitor = useCallMonitor({ WebSocket: MockWebSocket })
    monitor.connect()
    const ws = MockWebSocket.instances[0]
    ws.open()

    ws.emitJSON({
      type: 'snapshot',
      rooms: [
        { room_key: 'r1', room_id: 1, room_name: '全国主群', active: false },
        {
          room_key: 'r2',
          room_id: 2,
          room_name: '江苏互联',
          active: true,
          callsign: 'BG4AAA',
          ssid: 10,
        },
        { room_key: 'r3', room_id: 3, room_name: '浙江互联', active: false },
      ],
      recent_calls: [],
      subscriptions: [],
      online_devices: 42,
      connected_clients: 8,
      total_subs: 5,
    })

    expect(monitor.wsConnected.value).toBe(true)
    expect(monitor.rooms.value).toHaveLength(3)
    expect(monitor.activeRoomCount.value).toBe(1)
    expect(monitor.onlineDevices.value).toBe(42)
    expect(monitor.connectedClients.value).toBe(8)
    expect(monitor.totalSubs.value).toBe(5)

    // Merge update for existing room and add new room
    ws.emitJSON({
      type: 'room_state',
      room: {
        room_key: 'r1',
        room_id: 1,
        room_name: '全国主群',
        active: true,
        callsign: 'BA4ZZZ',
        ssid: 1,
      },
    })
    ws.emitJSON({
      type: 'room_state',
      room: { room_key: 'r4', room_id: 4, room_name: '上海互联', active: false },
    })

    expect(monitor.rooms.value).toHaveLength(4)
    expect(monitor.activeRoomCount.value).toBe(2)

    monitor.destroy()
  })

  it('supports manual toggle, batch select-all subscribe, and clear-all unsubscribe', async () => {
    const monitor = useCallMonitor({ WebSocket: MockWebSocket })
    monitor.connect()
    const ws = MockWebSocket.instances[0]
    ws.open()

    ws.emitJSON({
      type: 'snapshot',
      rooms: [
        { room_key: 'r1', room_id: 1, room_name: 'Group 1', active: false },
        { room_key: 'r2', room_id: 2, room_name: 'Group 2', active: false },
        { room_key: 'r3', room_id: 3, room_name: 'Group 3', active: false },
      ],
      subscriptions: [],
    })

    // Manual toggle single room
    const toggled = await monitor.toggleRoomSubscription('r2')
    expect(toggled).toBe(true)
    expect(ws.sent[0]).toEqual({ action: 'subscribe', room_keys: ['r2'] })

    ws.emitJSON({ type: 'subscriptions', subscriptions: ['r2'] })
    expect(monitor.subscribedRoomKeys.value).toEqual(['r2'])

    // Batch subscribe all remaining rooms
    const subAll = await monitor.subscribeRooms(['r1', 'r2', 'r3'])
    expect(subAll).toBe(true)
    expect(ws.sent[1]).toEqual({ action: 'subscribe', room_keys: ['r1', 'r3'] })

    ws.emitJSON({ type: 'subscriptions', subscriptions: ['r1', 'r2', 'r3'] })
    expect(monitor.subscribedRoomKeys.value).toEqual(['r1', 'r2', 'r3'])

    // Clear all subscriptions
    const cleared = monitor.unsubscribeAll()
    expect(cleared).toBe(true)
    expect(ws.sent[2]).toEqual({ action: 'unsubscribe', room_keys: ['r1', 'r2', 'r3'] })

    ws.emitJSON({ type: 'subscriptions', subscriptions: [] })
    expect(monitor.subscribedRoomKeys.value).toEqual([])

    monitor.destroy()
  })

  it('restores desired subscriptions automatically after reconnect snapshot', async () => {
    vi.useFakeTimers()
    try {
      const monitor = useCallMonitor({ WebSocket: MockWebSocket })
      monitor.connect()
      const ws1 = MockWebSocket.instances[0]
      ws1.open()

      ws1.emitJSON({
        type: 'snapshot',
        rooms: [
          { room_key: 'r1', room_id: 1, room_name: 'Group 1' },
          { room_key: 'r2', room_id: 2, room_name: 'Group 2' },
        ],
        subscriptions: [],
      })

      await monitor.subscribeRooms(['r1', 'r2'])
      ws1.emitJSON({ type: 'subscriptions', subscriptions: ['r1', 'r2'] })

      // Simulate disconnect and reconnect
      ws1.close()
      vi.advanceTimersByTime(2000)

      expect(MockWebSocket.instances).toHaveLength(2)
      const ws2 = MockWebSocket.instances[1]
      ws2.open()
      ws2.emitJSON({
        type: 'snapshot',
        rooms: [
          { room_key: 'r1', room_id: 1, room_name: 'Group 1' },
          { room_key: 'r2', room_id: 2, room_name: 'Group 2' },
        ],
        subscriptions: [],
      })

      expect(ws2.sent[0]).toEqual({ action: 'subscribe', room_keys: ['r1', 'r2'] })
      monitor.destroy()
    } finally {
      vi.useRealTimers()
    }
  })

  it('controls volume and mute state cleanly', async () => {
    const monitor = useCallMonitor({ WebSocket: MockWebSocket })
    monitor.connect()
    const ws = MockWebSocket.instances[0]
    ws.open()
    await monitor.subscribeRooms(['r1'])

    monitor.setVolume(0.5)
    expect(monitor.volume.value).toBe(0.5)
    expect(monitor.muted.value).toBe(false)

    monitor.toggleMute()
    expect(monitor.muted.value).toBe(true)

    monitor.setVolume(0.75)
    expect(monitor.muted.value).toBe(false)
    expect(monitor.volume.value).toBe(0.75)

    monitor.destroy()
  })
})
