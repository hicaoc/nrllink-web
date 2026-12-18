<template>
  <div class="support-links-component">
    <ul>
      <li class="special-server">
        <a
          :href="'https://www.nrlptt.com/'"
          target="_blank"
          rel="noopener noreferrer"
          class="server-link special-link"
        >
          <div class="special-text">NRL技术交流官网</div>
        </a>
      </li>

      <li class="special-server">
        <a
          :href="'https://ota.nrlptt.com/'"
          target="_blank"
          rel="noopener noreferrer"
          class="server-link special-link"
        >
          <div class="special-text">NRL OTA固件升级管理站</div>
        </a>
      </li>

      <li class="special-server">
        <a
          :href="'https://dmr.nrlptt.com/'"
          target="_blank"
          rel="noopener noreferrer"
          class="server-link special-link"
        >
          <div class="special-text">NRL DMR数字模式通联</div>
        </a>
      </li>

      <li class="special-server">
        <a
          :href="'https://bh4tdv.taobao.com/'"
          target="_blank"
          rel="noopener noreferrer"
          class="server-link special-link"
        >
          <div class="special-text">支持NRL协议的设备 BH4TDV作坊</div>
        </a>
      </li>

      <li class="special-server">
        <a
          :href="'https://73ham.com/'"
          target="_blank"
          rel="noopener noreferrer"
          class="server-link special-link"
        >
          <div class="special-text">NRL安卓 73HAM APP BA4QGT</div>
        </a>
      </li>

      <li class="special-server">
        <a
          :href="'https://apps.apple.com/cn/app/nrl%E4%BA%92%E8%81%94/id6758810758'"
          target="_blank"
          rel="noopener noreferrer"
          class="server-link special-link"
        >
          <div class="special-text">NRL互联 苹果iOS APP BG4QG</div>
        </a>
      </li>

      <li class="special-server">
        <a
          :href="'https://apps.apple.com/cn/app/nrl工具集/id6756867499'"
          target="_blank"
          rel="noopener noreferrer"
          class="server-link special-link"
        >
          <div class="special-text">NRL工具集 苹果iOS APP BD1BHO</div>
        </a>
      </li>

      <li class="special-server">
        <a
          :href="'https://github.com/hicaoc/nrl-pulse/releases'"
          target="_blank"
          rel="noopener noreferrer"
          class="server-link special-link"
        >
          <div class="special-text">NRL桌面版(MacOS,Windows,Linux)</div>
        </a>
      </li>

      <li class="special-server">
        <a
          :href="'https://github.com/hicaoc/nrlnanny'"
          target="_blank"
          rel="noopener noreferrer"
          class="server-link special-link"
        >
          <div class="special-text">NRL保姆(录音，信标播放)</div>
        </a>
      </li>

      <li class="special-server">
        <a href="#" class="server-link special-link" @click.prevent="$emit('toggle-image', true)">
          <div class="special-text">NRL微信小程序</div>
        </a>
      </li>

      <li class="special-server">
        <router-link to="/serial" class="server-link special-link">
          <div class="special-text">{{ $t('serial.entry') }}</div>
        </router-link>
      </li>

      <li class="special-server">
        <a
          :href="'https://qnyunk-wiki.feishu.cn/wiki/WpB0wgTdEipD5nk2j1ucn1eanAe'"
          target="_blank"
          rel="noopener noreferrer"
          class="server-link special-link"
        >
          <div class="special-text">BG4SF 开拓者固件(适配盒子伴侣)</div>
        </a>
      </li>

      <li class="special-server">
        <a
          :href="'https://qm.qq.com/q/wu5lgyM5hK'"
          target="_blank"
          rel="noopener noreferrer"
          class="server-link special-link"
        >
          <div class="special-text">NRL技术交流QQ群：1039950103</div>
        </a>
      </li>
    </ul>
  </div>
</template>

<script>
export default {
  name: 'SupportLinks',
  emits: ['toggle-image'],
}
</script>

<style lang="scss" scoped>
.support-links-component {
  width: 100%;
  background: var(--platform-shell);
  border-radius: 18px;
  border: 1px solid var(--platform-border);
  padding: 10px 12px 12px;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.24);
  min-height: unset !important;
  height: auto;

  ul {
    list-style-type: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .special-server {
    margin: 0;
    padding: 0;
  }

  .special-link {
    display: block;
    padding: 12px 14px;
    text-align: center;
    border-radius: 12px;
    background: var(--platform-surface-68);
    border: 1px solid var(--platform-border);
    text-decoration: none;
    transition:
      border-color 0.2s ease,
      transform 0.2s ease,
      background 0.2s ease;
    margin: 0 !important;
  }

  .special-link:hover {
    border-color: var(--platform-accent);
    background: var(--platform-accent-10);
    transform: translateY(-1px);
  }

  .special-server + .special-server {
    margin-top: 0 !important;
  }

  .special-text {
    color: var(--platform-ink);
    font-weight: 600;
    font-size: 14px;
    line-height: 1.45;
  }
}
</style>
