<template>
  <el-scrollbar class="scroll">
    <div>
      <div class="title" :class="{ 'title-display': titleUsesDisplayFont }">
        <img class="logo" :src="logoUrl" alt="" />
        <div>{{settingStore.settings.title}}</div>
      </div>
      <button v-perm="'email:send'" class="compose-bar" type="button" @click="openCompose">
        <Icon icon="hugeicons:quill-write-01" width="22" height="22" />
        <span>{{ $t('compose') }}</span>
      </button>
      <el-menu :collapse="false" text-color="var(--cm-text)" active-text-color="var(--cm-text)" style="margin-top: 6px">
        <el-menu-item @click="router.push({name: 'email'})" index="email"
                      :class="route.meta.name === 'email' ? 'choose-item' : ''">
          <Icon icon="hugeicons:mailbox-01" width="20" height="20" />
          <span class="menu-name" style="margin-left: 16px">{{$t('inbox')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'send'})" index="send" v-perm="'email:send'"
                      :class="route.meta.name === 'send' ? 'choose-item' : ''">
          <Icon icon="cil:send" width="20" height="20" />
          <span class="menu-name" style="margin-left: 16px">{{$t('sent')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'draft'})" index="draft" v-perm="'email:send'"
                      :class="route.meta.name === 'draft' ? 'choose-item' : ''">
          <Icon icon="ep:document" width="19" height="19" />
          <span class="menu-name" style="margin-left: 17px">{{$t('drafts')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'star'})" index="star"
                      :class="route.meta.name === 'star' ? 'choose-item' : ''">
          <Icon icon="solar:star-line-duotone" width="20" height="20" />
          <span class="menu-name" style="margin-left: 16px">{{$t('starred')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'setting'})" index="setting"
                      :class="route.meta.name === 'setting' ? 'choose-item' : ''">
          <Icon icon="fluent:settings-48-regular" width="20" height="20" />
          <span class="menu-name" style="margin-left: 16px">{{$t('settings')}}</span>
        </el-menu-item>
        <div class="manage-title" v-perm="['all-email:query','user:query','role:query','setting:query','analysis:query','reg-key:query']">
          <div>{{$t('manage')}}</div>
        </div>
        <el-menu-item @click="router.push({name: 'analysis'})" index="analysis" v-perm="'analysis:query'"
                      :class="route.meta.name === 'analysis' ? 'choose-item' : ''">
          <Icon icon="fluent:data-pie-20-regular" width="24" height="24" />
          <span class="menu-name" style="margin-left: 13px">{{$t('analytics')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'user'})" index="setting" v-perm="'user:query'"
                      :class="route.meta.name === 'user' ? 'choose-item' : ''">
          <Icon icon="si:user-alt-2-line" width="20" height="20" />
          <span class="menu-name" style="margin-left: 16px">{{$t('allUsers')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'all-email'})" index="all-email" v-perm="'all-email:query'"
                      :class="route.meta.name === 'all-email' ? 'choose-item' : ''">
          <Icon icon="fluent:mail-list-28-regular" width="22" height="22" />
          <span class="menu-name" style="margin-left: 15px">{{$t('allMail')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'role'})" index="setting" v-perm="'role:query'"
                      :class="route.meta.name === 'role' ? 'choose-item' : ''">
          <Icon icon="fluent:lock-closed-16-regular" width="22" height="22" />
          <span class="menu-name" style="margin-left: 15px">{{$t('permissions')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'reg-key'})" index="reg-key" v-perm="'reg-key:query'"
                      :class="route.meta.name === 'reg-key' ? 'choose-item' : ''">
          <Icon icon="fluent:fingerprint-20-filled" width="22" height="22" />
          <span class="menu-name" style="margin-left: 15px">{{$t('inviteCode')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'sys-setting'})" index="sys-setting" v-perm="'setting:query'"
                      :class="route.meta.name === 'sys-setting' ? 'choose-item' : ''">
          <Icon icon="eos-icons:system-ok-outlined" width="18" height="18" style="margin-left: 2px" />
          <span class="menu-name" style="margin-left: 17px">{{$t('SystemSettings')}}</span>
        </el-menu-item>
      </el-menu>
    </div>
  </el-scrollbar>
</template>

<script setup>
import router from "@/router/index.js";
import {computed} from "vue";
import { useRoute } from "vue-router";
import {Icon} from "@iconify/vue";
import {useSettingStore} from "@/store/setting.js";
import {useUiStore} from "@/store/ui.js";

const settingStore = useSettingStore();
const uiStore = useUiStore();
const route = useRoute();
const logoUrl = `${import.meta.env.BASE_URL}mail.png`
const titleUsesDisplayFont = computed(() => !/\p{Script=Han}/u.test(settingStore.settings.title || ''))

function openCompose() {
  uiStore.writerRef.open()
}

</script>

<style lang="scss" scoped>

@font-face {
  font-family: "BAHAMASB";
  src: url("/fonts/BAHAMASB.woff") format("woff");
  font-weight: normal;
  font-style: normal;
  font-display: swap;
}

.title {
  margin: 14px 6px 10px;
  height: 45px;
  border-radius: var(--cm-radius-md);
  display: flex;
  position: relative;
  font-size: 18px;
  font-weight: 600;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
  color: var(--cm-text);
  letter-spacing: -0.02em;
  transition: color var(--cm-duration) var(--cm-ease);
  max-width: 240px;
  padding: 0 10px;
  > div {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    max-width: calc(240px - 20px - 32px - 5px);
  }

  .logo {
    width: 36px;
    height: 36px;
    flex-shrink: 0;
    object-fit: contain;
  }

  .user-right-icon {
    align-self: center;
    position: absolute;
    font-size: 12px;
    right: 8px;
    color: var(--cm-text-secondary);
  }

}

.title.title-display {
  font-family: "BAHAMASB", Inter, "Helvetica Neue", Helvetica, sans-serif;
  font-size: 22px;
  font-weight: normal;
}

.compose-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: calc(100% - 24px);
  height: 42px;
  margin-right: 12px;
  margin-left: 12px;
  margin-bottom: 15px;
  border: 0;
  border-radius: var(--cm-radius-pill);
  background: var(--cm-accent);
  color: var(--cm-on-accent);
  font-family: inherit;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 1;
  cursor: pointer;
  box-shadow: var(--cm-shadow-float);
  transition: background-color var(--cm-duration) var(--cm-ease);

  &:hover {
    background: var(--cm-accent-hover);
  }

  &:active {
    background: var(--cm-accent-active);
  }

  @media (max-width: 767px) {
    display: none;
  }
}

.manage-title {
  margin-top: 20px;
  margin-bottom: 4px;
  padding-left: 22px;
  color: var(--cm-text-secondary);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.el-menu-item {
  margin: 2px 12px !important;
  border-radius: var(--cm-radius-sm);
  height: 38px;
  padding: 10px 12px !important;
  color: var(--cm-text) !important;
  transition: background-color 150ms var(--cm-ease), color 150ms var(--cm-ease);
}

.choose-item {
  font-weight: 600;
  color: var(--cm-accent) !important;
  background: var(--aside-menu-active-background) !important;
}

@media (hover: hover) {
  .el-menu-item:hover {
    background: var(--aside-menu-hover-background) !important;
  }
  .choose-item:hover {
    background: var(--aside-menu-active-background) !important;
  }
}

.menu-name {
  user-select: none;
}


:deep(.el-scrollbar__wrap--hidden-default ) {
  background: transparent !important;
}

:deep(.el-menu-item) {
  background: transparent;
}

:deep(.el-menu) {
  background: transparent;
}

.el-menu {
  border-right: 0;
  width: 260px;
}

:deep(.el-divider__text) {
  background: transparent;
  color: var(--cm-text);
}

.scroll {
  background: var(--aside-surface);
  -webkit-backdrop-filter: var(--cm-glass-filter);
  backdrop-filter: var(--cm-glass-filter);
  box-shadow: var(--cm-glass-highlight);
  height: 100%;

  @media (prefers-reduced-transparency: reduce) {
    background: var(--cm-surface-2);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
}
</style>
