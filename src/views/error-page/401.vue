<template>
  <div class="platform-theme-page error-page">
    <div class="error-card">
      <div class="error-code">401</div>
      <h1 class="error-title">您没有权限访问该页面</h1>
      <p class="error-desc">当前账号权限不足，请联系管理员或返回首页。</p>
      <div class="error-actions">
        <el-button type="primary" @click="back">
          <el-icon><ArrowLeft /></el-icon>
          <span>返回</span>
        </el-button>
        <router-link to="/dashboard" class="error-home-link">返回首页</router-link>
      </div>
    </div>
  </div>
</template>

<script>
import { ArrowLeft } from '@element-plus/icons-vue'

export default {
  name: 'Page401',
  components: {
    ArrowLeft,
  },
  methods: {
    back() {
      if (this.$route.query.noGoBack) {
        this.$router.push({ path: '/dashboard' })
      } else {
        this.$router.go(-1)
      }
    },
  },
}
</script>

<style lang="scss" scoped>
.error-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.error-card {
  width: min(520px, 100%);
  padding: 40px 32px;
  border-radius: 24px;
  background: var(--platform-shell);
  border: 1px solid var(--platform-border);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.3);
  text-align: center;
}

.error-code {
  font-size: clamp(56px, 14vw, 88px);
  font-weight: 800;
  line-height: 1;
  color: var(--platform-accent);
  letter-spacing: 0.04em;
}

.error-title {
  margin: 18px 0 10px;
  font-size: 22px;
  font-weight: 700;
  color: var(--platform-ink);
}

.error-desc {
  margin: 0 0 28px;
  font-size: 14px;
  line-height: 1.65;
  color: var(--platform-ink-dim);
}

.error-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 12px;
}

.error-home-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 112px;
  height: 36px;
  padding: 0 18px;
  border-radius: 999px;
  border: 1px solid var(--platform-border-strong);
  background: var(--platform-surface);
  color: var(--platform-ink);
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
  transition: all 0.2s ease;

  &:hover {
    border-color: var(--platform-accent);
    transform: translateY(-1px);
  }
}
</style>
