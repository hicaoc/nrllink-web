<template>
  <div class="platform-theme-page error-page">
    <div class="error-card">
      <div class="error-code">404</div>
      <h1 class="error-title">{{ message }}</h1>
      <p class="error-desc">请检查访问地址是否正确，或点击下方按钮返回首页。</p>
      <div class="error-actions">
        <router-link to="/" class="error-btn error-btn--primary">返回首页</router-link>
        <button type="button" class="error-btn" @click="$router.go(-1)">返回上一页</button>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'Page404',
  computed: {
    message() {
      return '抱歉，您访问的页面不存在'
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
  gap: 12px;
}

.error-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 124px;
  height: 40px;
  padding: 0 18px;
  border-radius: 999px;
  border: 1px solid var(--platform-border-strong);
  background: var(--platform-surface);
  color: var(--platform-ink);
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    transform: translateY(-1px);
    border-color: var(--platform-accent);
  }
}

.error-btn--primary {
  border: none;
  background: linear-gradient(90deg, var(--platform-accent) 0%, var(--platform-accent-2) 100%);
  color: var(--platform-on-accent, #061322);
  box-shadow: 0 12px 26px var(--platform-accent-22);
}
</style>
