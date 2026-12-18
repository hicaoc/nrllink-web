<template>
  <div class="monitor-wall" :style="pulseStyle">
    <!-- Top HUD Command Header -->
    <header class="wall-header">
      <div class="wall-brand">
        <img src="/images/logo.png" alt="Logo" class="wall-logo" />
        <div class="wall-title-group">
          <div class="wall-title-row">
            <h1>{{ platformTitle }} · {{ $t('monitor.title') }}</h1>
            <span class="ws-badge" :class="wsConnected ? 'is-online' : 'is-offline'">
              <span class="ws-dot" />
              {{ wsConnected ? $t('login.connected') : $t('login.connecting') }}
            </span>
          </div>
          <div class="wall-clock-row">
            <el-icon><Clock /></el-icon>
            <span class="wall-clock">{{ currentTimeText }}</span>
          </div>
        </div>
      </div>

      <div class="wall-telemetry">
        <div class="telemetry-item">
          <span class="telemetry-label">{{ $t('monitor.totalGroups') }}</span>
          <strong class="telemetry-value">{{ rooms.length }}</strong>
        </div>
        <div class="telemetry-item" :class="{ 'is-speaking': activeRoomCount > 0 }">
          <span class="telemetry-label">{{ $t('login.currentCall') }}</span>
          <strong class="telemetry-value">{{ activeRoomCount }}</strong>
        </div>
        <div class="telemetry-item" :class="{ 'is-listening': subscribedRoomKeys.length > 0 }">
          <span class="telemetry-label">{{ $t('monitor.listeningGroups') }}</span>
          <strong class="telemetry-value">{{ subscribedRoomKeys.length }}</strong>
        </div>
        <div class="telemetry-item hide-md">
          <span class="telemetry-label">{{ $t('login.onlineDevices') }}</span>
          <strong class="telemetry-value">{{ onlineDevices }}</strong>
        </div>
        <div class="telemetry-item hide-lg">
          <span class="telemetry-label">{{ $t('login.onlineBrowsers') }}</span>
          <strong class="telemetry-value">{{ connectedClients }}</strong>
        </div>
        <div class="telemetry-item hide-lg">
          <span class="telemetry-label">{{ $t('login.audioSubscriptions') }}</span>
          <strong class="telemetry-value">{{ totalSubs }}</strong>
        </div>
      </div>

      <div class="wall-header-actions">
        <!-- Audio volume & VU meter -->
        <div class="audio-control" :class="{ 'is-muted': muted }">
          <button
            type="button"
            class="icon-action-btn"
            :title="muted ? $t('monitor.unmute') : $t('monitor.mute')"
            @click="toggleMute"
          >
            <el-icon><Mute v-if="muted" /><Headset v-else /></el-icon>
          </button>
          <div class="vu-meter" aria-hidden="true">
            <span
              v-for="bar in 5"
              :key="bar"
              class="vu-bar"
              :class="{ active: !muted && audioLevel >= bar * 0.18 }"
            />
          </div>
          <input
            type="range"
            class="volume-slider"
            min="0"
            max="1"
            step="0.05"
            :value="muted ? 0 : volume"
            :aria-label="$t('monitor.volume')"
            @input="onVolumeInput"
          />
        </div>

        <button
          type="button"
          class="hud-btn"
          :title="language === 'zh' ? $t('login.switchToEnglish') : $t('login.switchToChinese')"
          @click="toggleLanguage"
        >
          {{ language === 'zh' ? 'EN' : '中' }}
        </button>

        <el-dropdown
          trigger="click"
          popper-class="platform-theme-dropdown"
          class="wall-theme-dropdown"
        >
          <button type="button" class="hud-btn" :title="$t('navbar.theme')">
            <span>{{ currentTheme.icon }}</span>
            <span class="hide-sm">{{ currentThemeLabel }}</span>
          </button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item v-for="(theme, key) in themes" :key="key" @click="switchTheme(key)">
                <span class="theme-option">
                  <span class="theme-option-icon">{{ theme.icon }}</span>
                  <span class="theme-option-name">{{
                    language === 'zh' ? theme.name : theme.nameEn || theme.name
                  }}</span>
                  <el-icon v-if="platformThemeKey === key" class="theme-check"><Check /></el-icon>
                </span>
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>

        <button
          v-if="fullscreenSupported"
          type="button"
          class="hud-btn"
          :class="{ 'is-active': isFullscreen }"
          :title="isFullscreen ? $t('monitor.exitFullscreen') : $t('monitor.enterFullscreen')"
          @click="toggleFullscreen"
        >
          <el-icon><FullScreen /></el-icon>
          <span class="hide-sm">{{
            isFullscreen ? $t('monitor.exitFullscreen') : $t('monitor.enterFullscreen')
          }}</span>
        </button>

        <button
          type="button"
          class="hud-btn hud-btn--back"
          :title="$t('monitor.backHome')"
          :aria-label="$t('monitor.backHome')"
          @click="goHome"
        >
          <el-icon><Back /></el-icon>
          <span class="hide-sm">{{ $t('monitor.backHome') }}</span>
        </button>
      </div>
    </header>

    <!-- Toolbar: Filter, Manual Group Picker, Select All / Clear All Listening -->
    <section class="wall-toolbar">
      <div class="toolbar-left">
        <div class="search-box">
          <el-icon class="search-icon"><Search /></el-icon>
          <input
            v-model.trim="searchKeyword"
            type="text"
            class="search-input"
            :placeholder="$t('monitor.searchPlaceholder')"
          />
          <button
            v-if="searchKeyword"
            type="button"
            class="search-clear"
            :aria-label="$t('monitor.clearSearch')"
            @click="searchKeyword = ''"
          >
            <el-icon><Close /></el-icon>
          </button>
        </div>

        <div class="view-filter-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            :aria-selected="viewFilter === 'all'"
            class="filter-tab"
            :class="{ active: viewFilter === 'all' }"
            @click="viewFilter = 'all'"
          >
            {{ $t('monitor.filterAll') }}
            <span class="tab-count">{{ displayScopeRooms.length }}</span>
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="viewFilter === 'speaking'"
            class="filter-tab"
            :class="{ active: viewFilter === 'speaking' }"
            @click="viewFilter = 'speaking'"
          >
            {{ $t('monitor.filterSpeaking') }}
            <span class="tab-count">{{ displaySpeakingCount }}</span>
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="viewFilter === 'subscribed'"
            class="filter-tab"
            :class="{ active: viewFilter === 'subscribed' }"
            @click="viewFilter = 'subscribed'"
          >
            {{ $t('monitor.filterListening') }}
            <span class="tab-count">{{ displaySubscribedCount }}</span>
          </button>
        </div>

        <button
          type="button"
          class="toolbar-btn"
          :class="{ 'is-filtered': !displayAll }"
          @click="pickerVisible = true"
        >
          <el-icon><Filter /></el-icon>
          <span>{{ $t('monitor.selectGroups') }}</span>
          <span class="btn-badge">{{ displayScopeRooms.length }}/{{ rooms.length }}</span>
        </button>

        <button
          type="button"
          class="toolbar-btn"
          :class="{ 'is-toggled': compactMode }"
          :title="$t('monitor.compactMode')"
          @click="compactMode = !compactMode"
        >
          <el-icon><Grid /></el-icon>
          <span class="hide-md">{{
            compactMode ? $t('monitor.densityCompact') : $t('monitor.densityStandard')
          }}</span>
        </button>
      </div>

      <div class="toolbar-right">
        <button
          type="button"
          class="action-btn action-btn--primary"
          :disabled="!wsConnected || filteredRooms.length === 0 || allFilteredSubscribed"
          @click="handleListenAllFiltered"
        >
          <el-icon><Headset /></el-icon>
          <span>{{ $t('monitor.listenAll') }}</span>
          <span v-if="filteredRooms.length > 0" class="btn-badge">{{ filteredRooms.length }}</span>
        </button>

        <button
          type="button"
          class="action-btn action-btn--danger"
          :disabled="!wsConnected || subscribedRoomKeys.length === 0"
          @click="handleClearAllListening"
        >
          <el-icon><Mute /></el-icon>
          <span>{{ $t('monitor.clearAllListening') }}</span>
        </button>

        <button
          type="button"
          class="toolbar-btn"
          :class="{ 'is-toggled': showRecentPanel }"
          :title="$t('monitor.toggleRecentPanel')"
          @click="showRecentPanel = !showRecentPanel"
        >
          <el-icon><List /></el-icon>
          <span class="hide-lg">{{ $t('login.recent20calls') }}</span>
        </button>
      </div>
    </section>

    <!-- Live Speaking Spotlight Strip (always visible to prevent layout shift) -->
    <section class="speaking-spotlight" :class="{ 'is-idle': activeRooms.length === 0 }">
      <div class="spotlight-label">
        <span class="live-dot" :class="{ 'is-idle': activeRooms.length === 0 }" />
        <span>{{ $t('monitor.liveSpeaking') }}</span>
      </div>
      <div v-if="activeRooms.length > 0" class="spotlight-chips">
        <button
          v-for="room in activeRooms"
          :key="`spot-${room.room_key}`"
          type="button"
          class="spotlight-chip"
          :class="{ 'is-subscribed': isRoomSubscribed(room.room_key) }"
          @click="handleToggleRoom(room.room_key)"
        >
          <span class="spot-room">#{{ room.room_id }} {{ room.room_name }}</span>
          <span class="spot-caller">{{ roomSpeakerText(room) }}</span>
          <el-icon v-if="isRoomSubscribed(room.room_key)" class="spot-listen-icon"
            ><Headset
          /></el-icon>
        </button>
      </div>
      <span v-else class="spotlight-empty">{{ $t('monitor.noActiveCall') }}</span>
    </section>

    <!-- Main Split Body -->
    <main class="wall-main" :class="{ 'has-sidebar': showRecentPanel }">
      <!-- Group Monitoring Grid -->
      <section class="matrix-section">
        <div v-if="rooms.length === 0" class="matrix-empty">
          <el-icon class="empty-icon"><Connection /></el-icon>
          <p>
            {{ wsConnected ? $t('monitor.noGroupsAvailable') : $t('monitor.connectingServer') }}
          </p>
        </div>

        <div v-else-if="filteredRooms.length === 0" class="matrix-empty">
          <el-icon class="empty-icon"><Grid /></el-icon>
          <p>{{ $t('monitor.noMatchingGroups') }}</p>
          <button type="button" class="action-btn action-btn--primary" @click="resetAllFilters">
            {{ $t('monitor.showAllGroups') }}
          </button>
        </div>

        <div v-else class="group-matrix" :class="{ 'is-compact': compactMode }">
          <button
            v-for="room in filteredRooms"
            :key="room.room_key"
            type="button"
            class="group-card"
            :class="{
              'is-subscribed': isRoomSubscribed(room.room_key),
              'is-speaking': room.active,
              'is-multi-speaker': roomSpeakerCount(room) > 1,
            }"
            @click="handleToggleRoom(room.room_key)"
          >
            <div class="card-top">
              <div class="card-room-ident">
                <span class="card-room-id">#{{ room.room_id }}</span>
                <span class="card-room-name" :title="room.room_name">{{ room.room_name }}</span>
              </div>
            </div>

            <div class="card-middle">
              <div v-if="room.active && roomSpeakerText(room)" class="card-speaking-box">
                <span class="tx-tag">TX</span>
                <span class="card-caller">{{ roomSpeakerText(room) }}</span>
              </div>
            </div>

            <div class="card-bottom">
              <span
                v-if="latestCallByRoom[room.room_key]"
                class="card-last-call"
                :title="`${latestCallByRoom[room.room_key].callsign}-${latestCallByRoom[room.room_key].ssid} · ${latestCallByRoom[room.room_key].started_at}`"
              >
                {{ latestCallByRoom[room.room_key].callsign }}-{{
                  latestCallByRoom[room.room_key].ssid
                }}
                · {{ formatCallTimeOnly(latestCallByRoom[room.room_key].started_at) }}
              </span>
              <span v-else class="card-last-call-placeholder" />

              <span
                class="listen-pill"
                :class="{
                  'is-on': isRoomSubscribed(room.room_key),
                  'is-live': isRoomSubscribed(room.room_key) && room.active,
                }"
              >
                <span v-if="isRoomSubscribed(room.room_key)" class="eq-bars" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <el-icon v-else><Headset /></el-icon>
                <span>{{
                  isRoomSubscribed(room.room_key)
                    ? $t('monitor.listeningBadge')
                    : $t('monitor.clickToListen')
                }}</span>
              </span>
            </div>
          </button>
        </div>
      </section>

      <!-- Collapsible Right Panel: Recent Calls -->
      <aside v-if="showRecentPanel" class="recent-sidebar">
        <div class="sidebar-header">
          <div class="sidebar-title-wrap">
            <h2>{{ $t('login.recent20calls') }}</h2>
            <span class="sidebar-count">{{ visibleRecentCalls.length }}</span>
          </div>
          <label class="sidebar-filter-toggle">
            <input v-model="recentOnlyDisplayed" type="checkbox" />
            <span>{{ $t('monitor.onlyDisplayedGroups') }}</span>
          </label>
        </div>

        <div v-if="visibleRecentCalls.length === 0" class="sidebar-empty">
          {{ $t('login.noCallRecord') }}
        </div>

        <div v-else class="recent-feed">
          <button
            v-for="item in visibleRecentCalls"
            :key="`${item.room_key}-${item.started_at}-${item.callsign}-${item.ssid}`"
            type="button"
            class="recent-card"
            :class="{
              'is-active': item.active,
              'is-subscribed': isRoomSubscribed(item.room_key),
            }"
            :title="$t('monitor.clickToToggleRoomListen')"
            @click="handleToggleRoom(item.room_key)"
          >
            <div class="recent-card-top">
              <span class="recent-room-name">#{{ item.room_id }} · {{ item.room_name }}</span>
              <span class="recent-duration">{{ item.duration_text || '00:00' }}</span>
            </div>
            <div class="recent-card-bottom">
              <span class="recent-caller">{{ item.callsign }}-{{ item.ssid }}</span>
              <span class="recent-time">{{ item.started_at }}</span>
            </div>
          </button>
        </div>
      </aside>
    </main>

    <!-- Footer Status Tip -->
    <footer class="wall-footer">
      <span>
        {{
          subscribedRoomKeys.length > 0
            ? $t('login.subscribedRooms', { count: subscribedRoomKeys.length })
            : $t('monitor.footerHint')
        }}
      </span>
      <span class="footer-right">
        {{
          $t('monitor.displaySummary', {
            visible: filteredRooms.length,
            total: rooms.length,
            listening: subscribedRoomKeys.length,
          })
        }}
      </span>
    </footer>

    <!-- Manual Group Display Picker Drawer -->
    <el-drawer
      v-model="pickerVisible"
      :title="$t('monitor.groupPickerTitle')"
      size="min(420px, 100vw)"
      append-to-body
      class="monitor-picker-drawer"
    >
      <div class="picker-body">
        <div class="picker-search-wrap">
          <el-icon class="search-icon"><Search /></el-icon>
          <input
            v-model.trim="pickerSearch"
            type="text"
            class="picker-search-input"
            :placeholder="$t('monitor.searchPlaceholder')"
          />
          <button
            v-if="pickerSearch"
            type="button"
            class="search-clear"
            :aria-label="$t('monitor.clearSearch')"
            @click="pickerSearch = ''"
          >
            <el-icon><Close /></el-icon>
          </button>
        </div>

        <div class="picker-quick-actions">
          <button type="button" class="picker-chip-btn" @click="selectAllDisplayGroups">
            {{ $t('monitor.selectAll') }}
          </button>
          <button type="button" class="picker-chip-btn" @click="clearAllDisplayGroups">
            {{ $t('monitor.deselectAll') }}
          </button>
          <button type="button" class="picker-chip-btn" @click="selectOnlySpeakingDisplayGroups">
            {{ $t('monitor.onlySpeaking') }}
          </button>
          <button type="button" class="picker-chip-btn" @click="selectOnlySubscribedDisplayGroups">
            {{ $t('monitor.onlyListening') }}
          </button>
        </div>

        <div class="picker-list">
          <label
            v-for="room in pickerFilteredRooms"
            :key="`pick-${room.room_key}`"
            class="picker-item"
            :class="{ 'is-checked': isRoomDisplayed(room.room_key) }"
          >
            <input
              type="checkbox"
              :checked="isRoomDisplayed(room.room_key)"
              @change="toggleRoomDisplay(room.room_key)"
            />
            <span class="picker-room-id">#{{ room.room_id }}</span>
            <span class="picker-room-name">{{ room.room_name }}</span>
            <span v-if="room.active" class="picker-tag picker-tag--tx">TX</span>
            <span v-if="isRoomSubscribed(room.room_key)" class="picker-tag picker-tag--listen">
              {{ $t('monitor.listeningShort') }}
            </span>
          </label>
          <div v-if="pickerFilteredRooms.length === 0" class="picker-empty">
            {{ $t('monitor.noMatchingGroups') }}
          </div>
        </div>

        <div class="picker-footer">
          <span class="picker-summary">
            {{
              $t('monitor.pickerSelectedCount', {
                selected: displayScopeRooms.length,
                total: rooms.length,
              })
            }}
          </span>
          <div class="picker-footer-actions">
            <button
              type="button"
              class="action-btn action-btn--primary"
              :disabled="!wsConnected || displayScopeRooms.length === 0"
              @click="handleListenSelectedDisplayGroups"
            >
              {{ $t('monitor.listenSelected') }}
            </button>
            <button type="button" class="toolbar-btn" @click="pickerVisible = false">
              {{ $t('monitor.done') }}
            </button>
          </div>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import screenfull from 'screenfull'
import { ElMessage } from 'element-plus'
import {
  Back,
  Check,
  Clock,
  Close,
  Connection,
  Filter,
  FullScreen,
  Grid,
  Headset,
  List,
  Mute,
  Search,
} from '@element-plus/icons-vue'
import { pinia } from '@/store'
import { useAppStore } from '@/store/modules/app'
import { useSettingsStore } from '@/store/modules/settings'
import { themes } from '@/styles/themes'
import { setPlatformTheme } from '@/utils/theme'
import { setI18nLanguage } from '@/lang'
import { getToken } from '@/utils/auth'
import { getplatforminfo } from '@/api/platform'
import { useCallMonitor, roomSpeakerCount, roomSpeakerText } from '@/composables/useCallMonitor'

function formatClock(date) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

export default {
  name: 'MonitorBigScreen',
  components: {
    Back,
    Check,
    Clock,
    Close,
    Connection,
    Filter,
    FullScreen,
    Grid,
    Headset,
    List,
    Mute,
    Search,
  },
  setup() {
    const router = useRouter()
    const { t } = useI18n()
    const appStore = useAppStore(pinia)
    const settingsStore = useSettingsStore(pinia)

    const monitor = useCallMonitor()
    const {
      wsConnected,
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
    } = monitor

    const platformTitle = ref('HAM互联')
    const currentTimeText = ref(formatClock(new Date()))
    const pulsePhaseMs = typeof window !== 'undefined' ? Date.now() % 800 : 0

    // Display selection state: default displayAll = true so ALL groups are shown & listenable
    const displayAll = ref(true)
    const customDisplayRoomKeys = ref([])

    // Filter & view preferences
    const searchKeyword = ref('')
    const viewFilter = ref('all') // 'all' | 'speaking' | 'subscribed'
    const compactMode = ref(false)
    const showRecentPanel = ref(true)
    const recentOnlyDisplayed = ref(false)

    // Manual Group Picker Drawer
    const pickerVisible = ref(false)
    const pickerSearch = ref('')

    // Browser Fullscreen
    const fullscreenSupported = ref(Boolean(screenfull && screenfull.isEnabled))
    const isFullscreen = ref(Boolean(screenfull && screenfull.isFullscreen))

    const language = computed(() => appStore.language)
    const platformThemeKey = computed(() => settingsStore.platformThemeKey)
    const currentTheme = computed(() => themes[platformThemeKey.value] || themes.default)
    const currentThemeLabel = computed(() =>
      language.value === 'zh'
        ? currentTheme.value.name
        : currentTheme.value.nameEn || currentTheme.value.name
    )

    const pulseStyle = computed(() => ({
      '--speaking-pulse-delay': `${-pulsePhaseMs}ms`,
    }))

    const sortedAllRooms = computed(() => {
      return [...rooms.value].sort((a, b) => Number(a.room_id || 0) - Number(b.room_id || 0))
    })

    const subscribedSet = computed(() => new Set(subscribedRoomKeys.value))

    const displayKeySet = computed(() => {
      if (displayAll.value) {
        return new Set(rooms.value.map((r) => r.room_key))
      }
      return new Set(customDisplayRoomKeys.value)
    })

    // Rooms selected for display (before search & view tab)
    const displayScopeRooms = computed(() => {
      if (displayAll.value) {
        return sortedAllRooms.value
      }
      const allowed = displayKeySet.value
      return sortedAllRooms.value.filter((room) => allowed.has(room.room_key))
    })

    const displaySpeakingCount = computed(
      () => displayScopeRooms.value.filter((room) => room.active).length
    )

    const displaySubscribedCount = computed(
      () => displayScopeRooms.value.filter((room) => subscribedSet.value.has(room.room_key)).length
    )

    const filteredRooms = computed(() => {
      const kw = searchKeyword.value.toLowerCase()
      let list = displayScopeRooms.value

      if (viewFilter.value === 'speaking') {
        list = list.filter((room) => room.active)
      } else if (viewFilter.value === 'subscribed') {
        list = list.filter((room) => subscribedSet.value.has(room.room_key))
      }

      if (kw) {
        list = list.filter((room) => {
          const idStr = String(room.room_id || '').toLowerCase()
          const nameStr = String(room.room_name || '').toLowerCase()
          const speakerStr = roomSpeakerText(room).toLowerCase()
          return idStr.includes(kw) || nameStr.includes(kw) || speakerStr.includes(kw)
        })
      }

      return list
    })

    const activeRooms = computed(() => {
      return displayScopeRooms.value.filter((room) => room.active && roomSpeakerText(room))
    })

    const allFilteredSubscribed = computed(() => {
      if (filteredRooms.value.length === 0) return false
      return filteredRooms.value.every((room) => subscribedSet.value.has(room.room_key))
    })

    const latestCallByRoom = computed(() => {
      const map = {}
      for (let i = 0; i < recentCalls.value.length; i += 1) {
        const call = recentCalls.value[i]
        if (call && call.room_key && !map[call.room_key]) {
          map[call.room_key] = call
        }
      }
      return map
    })

    const visibleRecentCalls = computed(() => {
      if (!recentOnlyDisplayed.value) {
        return recentCalls.value
      }
      const allowed = displayKeySet.value
      return recentCalls.value.filter((item) => allowed.has(item.room_key))
    })

    const pickerFilteredRooms = computed(() => {
      const kw = pickerSearch.value.toLowerCase()
      if (!kw) return sortedAllRooms.value
      return sortedAllRooms.value.filter((room) => {
        const idStr = String(room.room_id || '').toLowerCase()
        const nameStr = String(room.room_name || '').toLowerCase()
        return idStr.includes(kw) || nameStr.includes(kw)
      })
    })

    function isRoomSubscribed(roomKey) {
      return subscribedSet.value.has(roomKey)
    }

    function isRoomDisplayed(roomKey) {
      if (displayAll.value) return true
      return displayKeySet.value.has(roomKey)
    }

    function toggleRoomDisplay(roomKey) {
      if (displayAll.value) {
        // Transition from all-mode to custom subset excluding this room
        customDisplayRoomKeys.value = rooms.value
          .map((r) => r.room_key)
          .filter((key) => key !== roomKey)
        displayAll.value = false
        return
      }
      const next = new Set(customDisplayRoomKeys.value)
      if (next.has(roomKey)) {
        next.delete(roomKey)
      } else {
        next.add(roomKey)
      }
      if (next.size >= rooms.value.length && rooms.value.every((r) => next.has(r.room_key))) {
        displayAll.value = true
        customDisplayRoomKeys.value = []
      } else {
        customDisplayRoomKeys.value = [...next]
      }
    }

    function selectAllDisplayGroups() {
      displayAll.value = true
      customDisplayRoomKeys.value = []
    }

    function clearAllDisplayGroups() {
      displayAll.value = false
      customDisplayRoomKeys.value = []
    }

    function selectOnlySpeakingDisplayGroups() {
      displayAll.value = false
      customDisplayRoomKeys.value = rooms.value.filter((r) => r.active).map((r) => r.room_key)
    }

    function selectOnlySubscribedDisplayGroups() {
      displayAll.value = false
      customDisplayRoomKeys.value = [...subscribedRoomKeys.value]
    }

    function resetAllFilters() {
      displayAll.value = true
      customDisplayRoomKeys.value = []
      searchKeyword.value = ''
      viewFilter.value = 'all'
    }

    async function handleToggleRoom(roomKey) {
      const ok = await monitor.toggleRoomSubscription(roomKey)
      if (!ok && !wsConnected.value) {
        ElMessage.warning(t('monitor.wsDisconnectedTip'))
      }
    }

    async function handleListenAllFiltered() {
      const keys = filteredRooms.value.map((r) => r.room_key)
      if (keys.length === 0) return
      const ok = await monitor.subscribeRooms(keys)
      if (!ok) {
        ElMessage.warning(t('monitor.audioInitFailed'))
      }
    }

    function handleClearAllListening() {
      monitor.unsubscribeAll()
    }

    async function handleListenSelectedDisplayGroups() {
      const keys = displayScopeRooms.value.map((r) => r.room_key)
      if (keys.length === 0) return
      const ok = await monitor.subscribeRooms(keys)
      if (ok) {
        pickerVisible.value = false
      } else {
        ElMessage.warning(t('monitor.audioInitFailed'))
      }
    }

    function onVolumeInput(event) {
      monitor.setVolume(Number(event.target.value))
    }

    function toggleLanguage() {
      const nextLang = language.value === 'zh' ? 'en' : 'zh'
      appStore.setLanguage(nextLang)
      setI18nLanguage(nextLang)
    }

    function switchTheme(key) {
      settingsStore.setPlatformTheme(key)
      setPlatformTheme(key)
    }

    function handleFullscreenChange() {
      isFullscreen.value = Boolean(screenfull && screenfull.isFullscreen)
    }

    async function toggleFullscreen() {
      if (!screenfull || !screenfull.isEnabled) {
        ElMessage.warning(t('monitor.fullscreenUnsupported'))
        return
      }
      try {
        await screenfull.toggle()
      } catch {
        // Ignore user-cancelled fullscreen errors
      }
    }

    function goHome() {
      if (screenfull && screenfull.isEnabled && screenfull.isFullscreen) {
        screenfull.exit().catch(() => {})
      }
      const target = getToken() ? '/dashboard' : '/login'
      router.push(target)
    }

    function formatCallTimeOnly(value) {
      if (!value) return ''
      const str = String(value).trim()
      const match = str.match(/(\d{2}:\d{2}(?::\d{2})?)/)
      return match ? match[1] : str
    }

    let clockTimer = null

    onMounted(() => {
      setPlatformTheme(settingsStore.platformThemeKey)
      monitor.connect()
      window.addEventListener('beforeunload', monitor.handleWindowUnload)
      window.addEventListener('pagehide', monitor.handleWindowUnload)

      if (screenfull && screenfull.isEnabled) {
        screenfull.on('change', handleFullscreenChange)
      }

      clockTimer = window.setInterval(() => {
        currentTimeText.value = formatClock(new Date())
      }, 1000)

      getplatforminfo()
        .then((res) => {
          const name = res?.data?.items?.name
          if (name) {
            platformTitle.value = name
          }
        })
        .catch(() => {})
    })

    onBeforeUnmount(() => {
      if (clockTimer) {
        clearInterval(clockTimer)
        clockTimer = null
      }
      if (screenfull && screenfull.isEnabled) {
        screenfull.off('change', handleFullscreenChange)
      }
      window.removeEventListener('beforeunload', monitor.handleWindowUnload)
      window.removeEventListener('pagehide', monitor.handleWindowUnload)
      monitor.destroy()
    })

    return {
      themes,
      platformTitle,
      currentTimeText,
      pulseStyle,
      wsConnected,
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
      displayAll,
      displayScopeRooms,
      displaySpeakingCount,
      displaySubscribedCount,
      searchKeyword,
      viewFilter,
      compactMode,
      showRecentPanel,
      recentOnlyDisplayed,
      pickerVisible,
      pickerSearch,
      pickerFilteredRooms,
      filteredRooms,
      activeRooms,
      allFilteredSubscribed,
      latestCallByRoom,
      visibleRecentCalls,
      fullscreenSupported,
      isFullscreen,
      language,
      platformThemeKey,
      currentTheme,
      currentThemeLabel,
      isRoomSubscribed,
      isRoomDisplayed,
      toggleRoomDisplay,
      selectAllDisplayGroups,
      clearAllDisplayGroups,
      selectOnlySpeakingDisplayGroups,
      selectOnlySubscribedDisplayGroups,
      resetAllFilters,
      handleToggleRoom,
      handleListenAllFiltered,
      handleClearAllListening,
      handleListenSelectedDisplayGroups,
      onVolumeInput,
      toggleMute: monitor.toggleMute,
      toggleLanguage,
      switchTheme,
      toggleFullscreen,
      goHome,
      formatCallTimeOnly,
      roomSpeakerCount,
      roomSpeakerText,
    }
  },
}
</script>

<style lang="scss" scoped>
@mixin themed-scrollbar($size: 8px) {
  scrollbar-width: thin;
  scrollbar-color: var(--platform-accent-42) var(--platform-surface-soft);

  &::-webkit-scrollbar {
    width: $size;
    height: $size;
  }

  &::-webkit-scrollbar-track {
    background: var(--platform-surface-soft);
    border-radius: 999px;
  }

  &::-webkit-scrollbar-thumb {
    background: linear-gradient(
      180deg,
      var(--platform-accent-62) 0%,
      var(--platform-accent-72) 100%
    );
    border-radius: 999px;
    border: 2px solid var(--platform-surface-0);
    background-clip: padding-box;
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
  }

  &::-webkit-scrollbar-thumb:hover {
    background: linear-gradient(
      180deg,
      var(--platform-accent-85) 0%,
      var(--platform-accent-88) 100%
    );
  }

  &::-webkit-scrollbar-corner {
    background: var(--platform-surface-soft);
  }
}

.monitor-wall {
  @include themed-scrollbar(8px);
  width: 100vw;
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  color: var(--platform-ink);
  background:
    radial-gradient(1100px 520px at 14% -10%, var(--platform-accent-22) 0%, transparent 62%),
    radial-gradient(900px 480px at 88% 110%, var(--platform-accent-18) 0%, transparent 64%),
    linear-gradient(160deg, var(--platform-deep-98) 0%, var(--platform-deep-90) 100%);
  position: relative;
}

.monitor-wall::before {
  content: '';
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(var(--platform-border-lighter) 1px, transparent 1px),
    linear-gradient(90deg, var(--platform-border-lighter) 1px, transparent 1px);
  background-size: 40px 40px;
  opacity: 0.45;
  pointer-events: none;
  z-index: 0;
}

.wall-header,
.wall-toolbar,
.speaking-spotlight,
.wall-main,
.wall-footer {
  position: relative;
  z-index: 1;
}

/* Header HUD */
.wall-header {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 20px;
  background: var(--platform-shell);
  border-bottom: 1px solid var(--platform-border);
  backdrop-filter: blur(12px);
}

.wall-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.wall-logo {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  object-fit: contain;
  flex-shrink: 0;
}

.wall-title-group {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.wall-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.wall-title-row h1 {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0.3px;
  color: var(--platform-ink);
  white-space: nowrap;
}

.ws-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  border: 1px solid var(--platform-border);
  background: var(--platform-surface-soft);
}

.ws-badge.is-online {
  color: var(--platform-accent);
  border-color: var(--platform-border-strong);
}

.ws-badge.is-offline {
  color: #f59e0b;
  border-color: rgba(245, 158, 11, 0.45);
}

.ws-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
  box-shadow: 0 0 8px currentColor;
}

.wall-clock-row {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--platform-ink-dim);
  font-variant-numeric: tabular-nums;
}

/* Telemetry Strip */
.wall-telemetry {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: nowrap;
}

.telemetry-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 82px;
  padding: 6px 12px;
  border-radius: 12px;
  background: var(--platform-surface);
  border: 1px solid var(--platform-border);
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.telemetry-item.is-speaking {
  border-color: var(--platform-accent-2);
  box-shadow: 0 0 14px var(--platform-accent-22);
}

.telemetry-item.is-listening {
  border-color: var(--platform-accent);
  box-shadow: 0 0 14px var(--platform-accent-18);
}

.telemetry-label {
  font-size: 11px;
  color: var(--platform-ink-dim);
  white-space: nowrap;
}

.telemetry-value {
  font-size: 20px;
  line-height: 1.15;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--platform-accent);
}

.telemetry-item.is-speaking .telemetry-value {
  color: var(--platform-accent-2);
}

/* Header Actions */
.wall-header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.audio-control {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 10px 4px 6px;
  border-radius: 12px;
  background: var(--platform-surface);
  border: 1px solid var(--platform-border);
}

.audio-control.is-muted {
  opacity: 0.72;
}

.icon-action-btn {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--platform-ink);
  width: 28px;
  height: 28px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 16px;
}

.icon-action-btn:hover {
  background: var(--platform-accent-12);
  color: var(--platform-accent);
}

.vu-meter {
  display: inline-flex;
  align-items: flex-end;
  gap: 2px;
  height: 16px;
}

.vu-bar {
  width: 3px;
  border-radius: 999px;
  background: var(--platform-border);
  transition: background 0.08s ease;
}

.vu-bar:nth-child(1) {
  height: 5px;
}
.vu-bar:nth-child(2) {
  height: 8px;
}
.vu-bar:nth-child(3) {
  height: 11px;
}
.vu-bar:nth-child(4) {
  height: 14px;
}
.vu-bar:nth-child(5) {
  height: 16px;
}

.vu-bar.active {
  background: var(--platform-accent);
  box-shadow: 0 0 6px var(--platform-accent);
}

.volume-slider {
  width: 66px;
  accent-color: var(--platform-accent);
  cursor: pointer;
}

.hud-btn {
  appearance: none;
  border: 1px solid var(--platform-border);
  background: var(--platform-surface);
  color: var(--platform-ink);
  height: 36px;
  padding: 0 12px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: all 0.18s ease;
  white-space: nowrap;
}

.hud-btn:hover {
  border-color: var(--platform-border-strong);
  background: var(--platform-accent-12);
  color: var(--platform-accent);
}

.hud-btn.is-active {
  border-color: var(--platform-accent);
  color: var(--platform-accent);
  background: var(--platform-accent-18);
}

.hud-btn--back {
  border-color: var(--platform-border-strong);
}

.theme-option {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 120px;
}

.theme-check {
  margin-left: auto;
  color: var(--platform-accent);
}

/* Toolbar */
.wall-toolbar {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 20px;
  background: var(--platform-deep-86);
  border-bottom: 1px solid var(--platform-border);
  flex-wrap: wrap;
}

.toolbar-left,
.toolbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.search-box {
  position: relative;
  display: inline-flex;
  align-items: center;
  width: 230px;
}

.search-icon {
  position: absolute;
  left: 11px;
  color: var(--platform-ink-dim);
  font-size: 14px;
  pointer-events: none;
}

.search-input {
  width: 100%;
  height: 36px;
  padding: 0 30px 0 32px;
  border-radius: 10px;
  border: 1px solid var(--platform-border-input);
  background: var(--platform-surface);
  color: var(--platform-ink);
  font-size: 13px;
  outline: none;
  transition: border-color 0.18s ease;
}

.search-input::placeholder {
  color: var(--platform-ink-dim);
}

.search-input:focus {
  border-color: var(--platform-accent);
}

.search-clear {
  position: absolute;
  right: 6px;
  border: none;
  background: transparent;
  color: var(--platform-ink-dim);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 6px;
}

.search-clear:hover {
  color: var(--platform-ink);
  background: var(--platform-accent-10);
}

.view-filter-tabs {
  display: inline-flex;
  align-items: center;
  padding: 3px;
  border-radius: 10px;
  background: var(--platform-surface-soft);
  border: 1px solid var(--platform-border);
  gap: 2px;
}

.filter-tab {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--platform-ink-dim);
  height: 30px;
  padding: 0 11px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: all 0.18s ease;
}

.filter-tab:hover {
  color: var(--platform-ink);
}

.filter-tab.active {
  background: var(--platform-accent-18);
  color: var(--platform-accent);
  box-shadow: 0 0 0 1px var(--platform-border-strong) inset;
}

.tab-count {
  font-size: 11px;
  opacity: 0.85;
  font-variant-numeric: tabular-nums;
}

.toolbar-btn,
.action-btn {
  appearance: none;
  height: 36px;
  padding: 0 13px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: all 0.18s ease;
  white-space: nowrap;
}

.toolbar-btn {
  border: 1px solid var(--platform-border);
  background: var(--platform-surface);
  color: var(--platform-ink);
}

.toolbar-btn:hover {
  border-color: var(--platform-border-strong);
  color: var(--platform-accent);
}

.toolbar-btn.is-toggled,
.toolbar-btn.is-filtered {
  border-color: var(--platform-accent);
  background: var(--platform-accent-12);
  color: var(--platform-accent);
}

.btn-badge {
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  background: var(--platform-surface-soft);
  border: 1px solid var(--platform-border);
}

.action-btn--primary {
  border: 1px solid var(--platform-accent);
  background: linear-gradient(135deg, var(--platform-accent-25) 0%, var(--platform-accent-16) 100%);
  color: var(--platform-ink);
  box-shadow: 0 0 0 1px var(--platform-accent-20) inset;
}

.action-btn--primary:hover:not(:disabled) {
  background: linear-gradient(135deg, var(--platform-accent-34) 0%, var(--platform-accent-22) 100%);
  box-shadow: 0 6px 18px var(--platform-accent-20);
  transform: translateY(-1px);
}

.action-btn--danger {
  border: 1px solid rgba(248, 113, 113, 0.42);
  background: rgba(239, 68, 68, 0.14);
  color: var(--platform-ink);
}

.action-btn--danger:hover:not(:disabled) {
  border-color: rgba(248, 113, 113, 0.75);
  background: rgba(239, 68, 68, 0.24);
}

.action-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

/* Live Speaking Spotlight */
.speaking-spotlight {
  @include themed-scrollbar(5px);
  flex-shrink: 0;
  height: 46px;
  min-height: 46px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 20px;
  background: linear-gradient(90deg, var(--platform-accent-16) 0%, var(--platform-surface-68) 100%);
  border-bottom: 1px solid var(--platform-border-strong);
  overflow-x: auto;
  overflow-y: hidden;
  transition:
    background 0.2s ease,
    border-color 0.2s ease;
}

.speaking-spotlight.is-idle {
  background: var(--platform-deep-86);
  border-bottom-color: var(--platform-border);
}

.spotlight-label {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  font-weight: 700;
  color: var(--platform-accent);
  white-space: nowrap;
  flex-shrink: 0;
}

.speaking-spotlight.is-idle .spotlight-label {
  color: var(--platform-ink-dim);
}

.live-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #ef4444;
  box-shadow: 0 0 10px #ef4444;
  animation: liveBlink 1s ease-in-out infinite;
}

.live-dot.is-idle {
  background: var(--platform-ink-dim);
  opacity: 0.45;
  box-shadow: none;
  animation: none;
}

.spotlight-empty {
  font-size: 12px;
  color: var(--platform-ink-dim);
  opacity: 0.78;
  white-space: nowrap;
}

.spotlight-chips {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: nowrap;
}

.spotlight-chip {
  appearance: none;
  border: 1px solid var(--platform-accent-2);
  background: var(--platform-surface-88);
  color: var(--platform-ink);
  padding: 5px 11px;
  border-radius: 999px;
  font-size: 12px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  white-space: nowrap;
  transition: transform 0.15s ease;
}

.spotlight-chip:hover {
  transform: translateY(-1px);
}

.spotlight-chip.is-subscribed {
  border-color: var(--platform-accent);
  box-shadow: 0 0 12px var(--platform-accent-25);
}

.spot-room {
  font-weight: 600;
  color: var(--platform-ink-dim);
}

.spot-caller {
  font-weight: 700;
  color: var(--platform-accent);
}

.spot-listen-icon {
  color: var(--platform-accent);
}

/* Main Split Workspace */
.wall-main {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  overflow: hidden;
}

.wall-main.has-sidebar {
  grid-template-columns: minmax(0, 1fr) 340px;
}

.matrix-section {
  @include themed-scrollbar(8px);
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  padding: 16px 20px 20px;
}

.matrix-empty {
  height: 100%;
  min-height: 280px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: var(--platform-ink-dim);
  text-align: center;
}

.empty-icon {
  font-size: 40px;
  color: var(--platform-accent);
  opacity: 0.7;
}

.group-matrix {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(256px, 1fr));
  gap: 12px;
  align-content: start;
}

.group-matrix.is-compact {
  grid-template-columns: repeat(auto-fill, minmax(196px, 1fr));
  gap: 9px;
}

/* Group Card */
.group-card {
  appearance: none;
  position: relative;
  border: 1px solid var(--platform-border);
  border-radius: 16px;
  background: var(--platform-shell);
  color: var(--platform-ink);
  padding: 12px 14px;
  text-align: left;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 6px;
  min-height: 112px;
  cursor: pointer;
  overflow: hidden;
  transition:
    transform 0.18s ease,
    border-color 0.2s ease,
    box-shadow 0.2s ease,
    background 0.2s ease;
}

.group-matrix.is-compact .group-card {
  min-height: 90px;
  padding: 9px 11px;
  gap: 4px;
  border-radius: 13px;
}

.group-card::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 4px;
  background: transparent;
  transition: background 0.2s ease;
}

.group-card:hover {
  transform: translateY(-2px);
  border-color: var(--platform-border-strong);
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.26);
}

.group-card.is-subscribed {
  border-color: var(--platform-accent);
  background: linear-gradient(
    145deg,
    var(--platform-accent-18) 0%,
    var(--platform-surface-88) 100%
  );
  box-shadow:
    0 0 0 1px var(--platform-accent-34) inset,
    0 8px 24px var(--platform-accent-18);
}

.group-card.is-subscribed::before {
  background: var(--platform-accent);
}

.group-card.is-speaking {
  border-color: var(--platform-accent-2);
  box-shadow:
    0 0 0 1px var(--platform-accent-2) inset,
    0 0 22px var(--platform-accent-22);
  animation: speakingPulse 0.8s ease-in-out infinite;
  animation-delay: var(--speaking-pulse-delay);
}

.group-card.is-speaking::before {
  background: var(--platform-accent-2);
}

.group-card.is-subscribed.is-speaking {
  border-color: var(--platform-accent);
  box-shadow:
    0 0 0 1px var(--platform-accent) inset,
    0 0 26px var(--platform-accent-34);
}

.group-card.is-subscribed.is-speaking::before {
  background: linear-gradient(180deg, var(--platform-accent) 0%, var(--platform-accent-2) 100%);
}

.card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.card-room-ident {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex: 1;
}

.card-room-id {
  flex-shrink: 0;
  padding: 2px 7px;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  background: var(--platform-surface-soft);
  border: 1px solid var(--platform-border);
  color: var(--platform-accent);
}

.card-room-name {
  font-size: 15px;
  font-weight: 700;
  color: var(--platform-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.group-matrix.is-compact .card-room-name {
  font-size: 13px;
}

.listen-pill {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  color: var(--platform-ink-dim);
  background: var(--platform-surface-soft);
  border: 1px solid var(--platform-border);
}

.listen-pill.is-on {
  color: var(--platform-accent);
  border-color: var(--platform-accent);
  background: var(--platform-accent-12);
}

.eq-bars {
  display: inline-flex;
  align-items: flex-end;
  gap: 2px;
  height: 11px;
}

.eq-bars i {
  display: block;
  width: 2px;
  border-radius: 2px;
  background: currentColor;
  height: 5px;
}

.listen-pill.is-live .eq-bars i:nth-child(1) {
  animation: eqBounce 0.55s ease-in-out infinite;
}
.listen-pill.is-live .eq-bars i:nth-child(2) {
  animation: eqBounce 0.45s ease-in-out 0.15s infinite;
}
.listen-pill.is-live .eq-bars i:nth-child(3) {
  animation: eqBounce 0.6s ease-in-out 0.3s infinite;
}

.listen-pill.is-on:not(.is-live) .eq-bars i:nth-child(2) {
  height: 8px;
}

.card-middle {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 30px;
  padding: 2px 0;
}

.group-matrix.is-compact .card-middle {
  min-height: 24px;
}

.card-speaking-box {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  max-width: 100%;
  min-width: 0;
  text-align: center;
}

.tx-tag {
  flex-shrink: 0;
  padding: 2px 6px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.5px;
  background: #ef4444;
  color: #ffffff;
  box-shadow: 0 0 10px rgba(239, 68, 68, 0.55);
}

.card-caller {
  font-size: 18px;
  font-weight: 800;
  letter-spacing: 0.4px;
  color: var(--platform-accent);
  line-height: 1.25;
  word-break: break-word;
}

.group-matrix.is-compact .card-caller {
  font-size: 15px;
}

.card-bottom {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 24px;
}

.card-last-call {
  flex: 1;
  min-width: 0;
  font-size: 11px;
  color: var(--platform-ink-dim);
  font-variant-numeric: tabular-nums;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-last-call-placeholder {
  flex: 1;
}

/* Right Sidebar: Recent Calls */
.recent-sidebar {
  min-height: 0;
  display: flex;
  flex-direction: column;
  border-left: 1px solid var(--platform-border);
  background: var(--platform-deep-86);
  padding: 14px 14px 12px;
}

.sidebar-header {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 10px;
  margin-bottom: 10px;
  border-bottom: 1px solid var(--platform-border);
}

.sidebar-title-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
}

.sidebar-header h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: var(--platform-ink);
}

.sidebar-count {
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  background: var(--platform-surface);
  border: 1px solid var(--platform-border);
  color: var(--platform-accent);
}

.sidebar-filter-toggle {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--platform-ink-dim);
  cursor: pointer;
  user-select: none;
}

.sidebar-filter-toggle input {
  accent-color: var(--platform-accent);
  cursor: pointer;
}

.sidebar-empty {
  padding: 24px 8px;
  text-align: center;
  font-size: 13px;
  color: var(--platform-ink-dim);
}

.recent-feed {
  @include themed-scrollbar(8px);
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-right: 4px;
}

.recent-card {
  appearance: none;
  width: 100%;
  text-align: left;
  border: 1px solid var(--platform-border);
  border-radius: 12px;
  background: var(--platform-surface);
  color: var(--platform-ink);
  padding: 9px 11px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  cursor: pointer;
  transition: all 0.16s ease;
}

.recent-card:hover {
  border-color: var(--platform-border-strong);
}

.recent-card.is-subscribed {
  border-color: var(--platform-accent);
}

.recent-card.is-active {
  border-color: var(--platform-accent-2);
  box-shadow: 0 0 14px var(--platform-accent-22);
}

.recent-card-top,
.recent-card-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.recent-room-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--platform-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.recent-duration {
  flex-shrink: 0;
  font-size: 12px;
  font-weight: 700;
  color: var(--platform-accent-2);
  font-variant-numeric: tabular-nums;
}

.recent-caller {
  font-size: 13px;
  font-weight: 700;
  color: var(--platform-accent);
}

.recent-time {
  font-size: 11px;
  color: var(--platform-ink-dim);
  font-variant-numeric: tabular-nums;
}

/* Footer */
.wall-footer {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 7px 20px;
  font-size: 12px;
  color: var(--platform-ink-dim);
  background: var(--platform-shell);
  border-top: 1px solid var(--platform-border);
}

.footer-right {
  font-variant-numeric: tabular-nums;
}

/* Group Picker Drawer Body */
.picker-body {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.picker-search-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.picker-search-input {
  width: 100%;
  height: 36px;
  padding: 0 30px 0 32px;
  border-radius: 10px;
  border: 1px solid var(--platform-border-input);
  background: var(--platform-surface);
  color: var(--platform-ink);
  font-size: 13px;
  outline: none;
}

.picker-search-input:focus {
  border-color: var(--platform-accent);
}

.picker-quick-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.picker-chip-btn {
  appearance: none;
  border: 1px solid var(--platform-border);
  background: var(--platform-surface);
  color: var(--platform-ink);
  padding: 5px 10px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.picker-chip-btn:hover {
  border-color: var(--platform-accent);
  color: var(--platform-accent);
}

.picker-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-right: 4px;
}

.picker-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 10px;
  border-radius: 10px;
  border: 1px solid var(--platform-border);
  background: var(--platform-surface-soft);
  color: var(--platform-ink);
  cursor: pointer;
  user-select: none;
}

.picker-item.is-checked {
  border-color: var(--platform-border-strong);
  background: var(--platform-accent-10);
}

.picker-item input {
  accent-color: var(--platform-accent);
  width: 15px;
  height: 15px;
  cursor: pointer;
}

.picker-room-id {
  font-size: 12px;
  font-weight: 700;
  color: var(--platform-accent);
  font-variant-numeric: tabular-nums;
}

.picker-room-name {
  flex: 1;
  font-size: 13px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.picker-tag {
  font-size: 10px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 999px;
}

.picker-tag--tx {
  background: #ef4444;
  color: #ffffff;
}

.picker-tag--listen {
  background: var(--platform-accent-18);
  color: var(--platform-accent);
  border: 1px solid var(--platform-border-strong);
}

.picker-empty {
  text-align: center;
  padding: 24px 0;
  font-size: 13px;
  color: var(--platform-ink-dim);
}

.picker-footer {
  flex-shrink: 0;
  padding-top: 12px;
  border-top: 1px solid var(--platform-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.picker-summary {
  font-size: 12px;
  color: var(--platform-ink-dim);
}

.picker-footer-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

@keyframes speakingPulse {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-1px);
  }
}

@keyframes liveBlink {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.35;
  }
}

@keyframes eqBounce {
  0%,
  100% {
    height: 4px;
  }
  50% {
    height: 11px;
  }
}

/* Responsive Breakpoints */
@media (max-width: 1360px) {
  .hide-lg {
    display: none;
  }
}

@media (max-width: 1100px) {
  .hide-md {
    display: none;
  }

  .wall-main.has-sidebar {
    grid-template-columns: minmax(0, 1fr) 290px;
  }
}

@media (max-width: 860px) {
  .monitor-wall {
    height: auto;
    min-height: 100vh;
    overflow: auto;
  }

  .wall-header {
    flex-wrap: wrap;
    padding: 10px 14px;
  }

  .wall-telemetry {
    order: 3;
    width: 100%;
    justify-content: space-between;
  }

  .telemetry-item {
    flex: 1;
    min-width: 0;
  }

  .wall-toolbar {
    padding: 10px 14px;
  }

  .search-box {
    width: 100%;
  }

  .wall-main,
  .wall-main.has-sidebar {
    grid-template-columns: minmax(0, 1fr);
    overflow: visible;
  }

  .matrix-section {
    overflow: visible;
    padding: 12px 14px;
  }

  .recent-sidebar {
    border-left: none;
    border-top: 1px solid var(--platform-border);
    max-height: 420px;
  }

  .hide-sm {
    display: none;
  }
}
</style>

<style lang="scss">
.monitor-picker-drawer {
  background: var(--platform-deep-98) !important;
  color: var(--platform-ink) !important;
  border-left: 1px solid var(--platform-border) !important;

  .el-drawer__header {
    color: var(--platform-ink);
    margin-bottom: 0;
    padding: 16px 20px;
    border-bottom: 1px solid var(--platform-border);
  }

  .el-drawer__title {
    font-weight: 700;
    color: var(--platform-ink);
  }

  .el-drawer__close-btn {
    color: var(--platform-ink-dim);
  }

  .el-drawer__body {
    padding: 16px 20px;
    overflow: hidden;
  }

  .picker-list {
    scrollbar-width: thin;
    scrollbar-color: var(--platform-accent-42) var(--platform-surface-soft);

    &::-webkit-scrollbar {
      width: 8px;
      height: 8px;
    }

    &::-webkit-scrollbar-track {
      background: var(--platform-surface-soft);
      border-radius: 999px;
    }

    &::-webkit-scrollbar-thumb {
      background: linear-gradient(
        180deg,
        var(--platform-accent-62) 0%,
        var(--platform-accent-72) 100%
      );
      border-radius: 999px;
      border: 2px solid var(--platform-surface-0);
      background-clip: padding-box;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
    }

    &::-webkit-scrollbar-thumb:hover {
      background: linear-gradient(
        180deg,
        var(--platform-accent-85) 0%,
        var(--platform-accent-88) 100%
      );
    }

    &::-webkit-scrollbar-corner {
      background: var(--platform-surface-soft);
    }
  }
}
</style>
