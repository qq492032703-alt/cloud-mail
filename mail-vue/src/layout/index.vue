<template>
  <el-container class="layout">
    <el-aside
        class="aside"
        :class="uiStore.asideShow ? 'aside-show' : 'el-aside-hide'">
      <Aside />
    </el-aside>
    <div
        :class="(uiStore.asideShow && isMobile)? 'overlay-show':'overlay-hide'"
        @click="uiStore.asideShow = false"
    ></div>
    <el-container class="main-container">
      <el-main>
        <el-header>
            <Header />
        </el-header>
        <Main />
      </el-main>
    </el-container>
  </el-container>
  <writer ref="writerRef" />
  <CmdK />
</template>

<script setup>
import Aside from '@/layout/aside/index.vue'
import Header from '@/layout/header/index.vue'
import Main from '@/layout/main/index.vue'
import { ref, onMounted, onBeforeUnmount } from 'vue'
import {useUiStore} from "@/store/ui.js";
import writer from '@/layout/write/index.vue'
import CmdK from '@/layout/cmdk/index.vue'

const uiStore = useUiStore();
const writerRef = ref({})
const isMobile = ref(window.innerWidth < 1025)
const handleResize = () => {
  isMobile.value = window.innerWidth < 1025
  uiStore.asideShow = window.innerWidth > 1024;
}

onMounted(() => {
  uiStore.writerRef = writerRef

  window.addEventListener('resize', handleResize)
  handleResize()
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
})
</script>

<style lang="scss" scoped>
/* Motion Prompt #050 · MIT License (c) 2026 Shohei Ohtaki
   Sidebar drawer: 380ms easeOutCubic slide, scrim to 0.36 */
.el-aside-hide {
  position: fixed;
  left: 0;
  height: 100%;
  z-index: 100;
  transform: translateX(-100%);
  transition: transform var(--cm-motion-drawer) var(--cm-ease-out);
}

.aside-show {
  box-shadow: inset -1px 0 0 0 var(--cm-hairline);
  transform: translateX(0);
  transition: transform var(--cm-motion-drawer) var(--cm-ease-out);
  z-index: 101;
  @media (max-width: 1025px) {
    position: fixed;
    top: 0;
    left: 0;
    z-index: 101;
    height: 100%;
    background: var(--cm-surface-2);
  }
}

.el-aside {
  width: auto;
  transition: transform var(--cm-motion-drawer) var(--cm-ease-out);
  background: var(--cm-bg);
}

.layout {
  height: 100%;
  position: fixed;
  width: 100%;
  top: 0;
  left: 0;
  overflow: hidden;
}

.main-container {
  min-height: 100%;
  background: var(--cm-bg);
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.el-main {
  padding: 0;
}

.el-header {
  /* Liquid Glass: the header is a floating control layer above content */
  background: var(--cm-glass-bg);
  -webkit-backdrop-filter: var(--cm-glass-filter);
  backdrop-filter: var(--cm-glass-filter);
  box-shadow: var(--cm-glass-highlight), inset 0 -1px 0 0 var(--cm-hairline);
  border-bottom: none;
  position: relative;
  z-index: 50;
  padding: 0 0 0 0;

  @media (prefers-reduced-transparency: reduce) {
    background: var(--cm-surface);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
  @media (max-width: 767px) {
    height: 50px;
  }
}

.overlay-show {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(0, 0, 0, 0.36);
  -webkit-backdrop-filter: blur(4px);
  backdrop-filter: blur(4px);
  z-index: 99;
  transition: opacity var(--cm-motion-drawer) var(--cm-ease-out);
}

.overlay-hide {
  display: flex;
  pointer-events: none;
  opacity: 0;
}
</style>
