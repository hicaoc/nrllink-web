<template>
  <div class="sidebar-logo-container" :class="{ collapse: collapse }">
    <transition name="sidebarLogoFade">
      <router-link v-if="collapse" key="collapse" class="sidebar-logo-link" to="/dashboard">
        <img v-if="logo" :src="logourl" class="sidebar-logo" />
        <h1 v-else class="sidebar-title">{{ title }}</h1>
      </router-link>
      <router-link v-else key="expand" class="sidebar-logo-link" to="/dashboard">
        <img v-if="logo" :src="logourl" class="sidebar-logo" />
        <h1 class="sidebar-title">{{ title }}</h1>
      </router-link>
    </transition>
  </div>
</template>

<script>
import { getplatforminfo } from '@/api/platform'
import { useSettingsStore } from '@/store/modules/settings'

export default {
  name: 'SidebarLogo',
  props: {
    collapse: {
      type: Boolean,
      required: true,
    },
  },
  data() {
    return {
      title: '',
      logo: false,
      logourl: '',
    }
  },

  created() {
    getplatforminfo().then((response) => {
      this.title = response.data.items.name + response.data.items.version
      this.logourl = response.data.items.logourl

      const settingsStore = useSettingsStore()
      settingsStore.changeSetting({
        key: 'title',
        value: this.title,
      })
    })
  },
}
</script>

<style lang="scss" scoped>
.sidebarLogoFade-enter-active {
  transition: opacity 1.5s;
}

.sidebarLogoFade-enter-from,
.sidebarLogoFade-leave-to {
  opacity: 0;
}

.sidebar-logo-container {
  position: relative;
  width: 100%;
  height: 50px;
  line-height: 50px;
  background: var(--platform-shell);
  border-bottom: 1px solid var(--platform-border);
  text-align: center;
  overflow: hidden;

  & .sidebar-logo-link {
    height: 100%;
    width: 100%;

    & .sidebar-logo {
      width: 180px;
      height: 45px;
      vertical-align: middle;
      margin: 0 12px;
    }

    & .sidebar-title {
      display: inline-block;
      margin: 0;
      color: var(--platform-ink);
      font-weight: 600;
      line-height: 50px;
      font-size: 14px;
      font-family:
        Avenir,
        Helvetica Neue,
        Arial,
        Helvetica,
        sans-serif;
      vertical-align: middle;
    }
  }

  &.collapse {
    .sidebar-logo {
      margin-right: 0px;
    }
  }
}
</style>
