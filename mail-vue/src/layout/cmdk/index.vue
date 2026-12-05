<template>
  <Transition name="cmdk">
    <div v-if="open" class="cmdk-mask" @click.self="close">
      <div class="cmdk-panel" role="dialog" aria-modal="true" aria-label="快速跳转">
        <div class="cmdk-input-row">
          <Icon icon="iconoir:search" width="18" height="18" class="cmdk-search-icon"/>
          <input
              ref="inputRef"
              v-model="query"
              class="cmdk-input"
              type="text"
              placeholder="搜索邮箱账号、文件夹…"
              autocomplete="off"
              @keydown="onInputKeydown"
          />
          <kbd class="cmdk-esc">esc</kbd>
        </div>
        <div class="cmdk-list" ref="listRef">
          <template v-for="group in groupedItems" :key="group.key">
            <div class="cmdk-group-label">{{ group.label }}</div>
            <div
                v-for="item in group.items"
                :key="item.id"
                class="cmdk-item"
                :class="{ active: flatItems[activeIndex] && flatItems[activeIndex].id === item.id }"
                @mouseenter="setActive(item)"
                @click="run(item)"
            >
              <Icon :icon="item.icon" width="17" height="17" class="cmdk-item-icon"/>
              <span class="cmdk-item-label">{{ item.label }}</span>
              <span class="cmdk-item-sub" v-if="item.sub">{{ item.sub }}</span>
            </div>
          </template>
          <div class="cmdk-empty" v-if="!flatItems.length">
            {{ loadingAccounts ? '正在加载邮箱账号…' : '没有匹配的结果' }}
          </div>
        </div>
        <div class="cmdk-footer">
          <span><kbd>↑</kbd><kbd>↓</kbd> 选择</span>
          <span><kbd>Enter</kbd> 打开</span>
          <span><kbd>Esc</kbd> 关闭</span>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from "vue";
import { Icon } from "@iconify/vue";
import { useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import { accountList } from "@/request/account.js";
import { useAccountStore } from "@/store/account.js";
import { useUiStore } from "@/store/ui.js";
import { hasPerm } from "@/perm/perm.js";

const { t } = useI18n();
const router = useRouter();
const accountStore = useAccountStore();
const uiStore = useUiStore();

const open = ref(false);
const query = ref('');
const activeIndex = ref(0);
const inputRef = ref(null);
const listRef = ref(null);
const allAccounts = ref([]);
const accountsLoaded = ref(false);
const loadingAccounts = ref(false);

const FOLDERS = [
  { route: 'email', labelKey: 'inbox', icon: 'hugeicons:mailbox-01' },
  { route: 'send', labelKey: 'sent', icon: 'cil:send', perm: 'email:send' },
  { route: 'draft', labelKey: 'drafts', icon: 'ep:document', perm: 'email:send' },
  { route: 'star', labelKey: 'starred', icon: 'solar:star-line-duotone' },
  { route: 'setting', labelKey: 'settings', icon: 'fluent:settings-48-regular' },
];

const groupedItems = computed(() => {
  const q = query.value.trim().toLowerCase();
  const match = (text) => !q || String(text || '').toLowerCase().includes(q);
  const groups = [];

  const actions = [];
  if (hasPerm('email:send') && match(t('compose'))) {
    actions.push({ id: 'act-compose', kind: 'action', label: t('compose'), icon: 'hugeicons:quill-write-01', run: () => uiStore.writerRef?.open() });
  }
  if (actions.length) groups.push({ key: 'actions', label: '操作', items: actions });

  const folders = FOLDERS
    .filter(f => !f.perm || hasPerm(f.perm))
    .filter(f => match(t(f.labelKey)))
    .map(f => ({
      id: 'folder-' + f.route,
      kind: 'folder',
      label: t(f.labelKey),
      icon: f.icon,
      run: () => router.push({ name: f.route }),
    }));
  if (folders.length) groups.push({ key: 'folders', label: '文件夹', items: folders });

  const accounts = allAccounts.value
    .filter(a => match(a.email) || match(a.remark))
    .slice(0, q ? 30 : 8)
    .map(a => ({
      id: 'account-' + a.accountId,
      kind: 'account',
      label: a.email,
      sub: a.remark || '',
      icon: 'mdi-light:email',
      run: () => {
        accountStore.currentAccountId = a.accountId;
        accountStore.currentAccount = a;
        if (!['email', 'send', 'draft', 'star', 'content'].includes(router.currentRoute.value.name)) {
          router.push({ name: 'email' });
        }
      },
    }));
  if (accounts.length) groups.push({ key: 'accounts', label: '邮箱账号', items: accounts });

  return groups;
});

const flatItems = computed(() => groupedItems.value.flatMap(g => g.items));

function setActive(item) {
  const idx = flatItems.value.findIndex(i => i.id === item.id);
  if (idx > -1) activeIndex.value = idx;
}

function run(item) {
  if (!item) return;
  close();
  item.run();
}

function onInputKeydown(e) {
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    activeIndex.value = Math.min(activeIndex.value + 1, flatItems.value.length - 1);
    scrollActiveIntoView();
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    activeIndex.value = Math.max(activeIndex.value - 1, 0);
    scrollActiveIntoView();
  } else if (e.key === 'Enter') {
    e.preventDefault();
    run(flatItems.value[activeIndex.value]);
  }
}

function scrollActiveIntoView() {
  nextTick(() => {
    listRef.value?.querySelector('.cmdk-item.active')?.scrollIntoView({ block: 'nearest' });
  });
}

async function loadAccounts() {
  if (accountsLoaded.value || loadingAccounts.value) return;
  loadingAccounts.value = true;
  try {
    const list = [];
    let lastId = 0;
    let lastSort = null;
    // Same read-only pagination the account panel uses; loads every page.
    for (let page = 0; page < 20; page++) {
      const chunk = await accountList(lastId, 50, lastSort);
      list.push(...chunk);
      if (chunk.length < 50) break;
      lastId = chunk.at(-1).accountId;
      lastSort = chunk.at(-1).sort;
    }
    allAccounts.value = list;
    accountsLoaded.value = true;
  } catch (e) {
    console.error('cmdk account load failed', e);
  } finally {
    loadingAccounts.value = false;
  }
}

function openPanel() {
  open.value = true;
  query.value = '';
  activeIndex.value = 0;
  loadAccounts();
  nextTick(() => inputRef.value?.focus());
}

function close() {
  open.value = false;
}

function onGlobalKeydown(e) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    // Don't hijack the shortcut while the compose window is up.
    const writeBox = document.querySelector('.write-box');
    if (writeBox && writeBox.offsetParent !== null) return;
    e.preventDefault();
    open.value ? close() : openPanel();
  } else if (e.key === 'Escape' && open.value) {
    close();
  }
}

onMounted(() => window.addEventListener('keydown', onGlobalKeydown));
onUnmounted(() => window.removeEventListener('keydown', onGlobalKeydown));
</script>

<style lang="scss" scoped>
/* Raycast-style quick jump: glass panel, scale 0.98 -> 1 + fade, 160ms, no overshoot */
.cmdk-mask {
  position: fixed;
  inset: 0;
  z-index: 2000;
  background: rgba(0, 0, 0, 0.36);
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: 16vh 16px 16px;
}

.cmdk-panel {
  width: min(580px, 100%);
  max-height: 62vh;
  display: flex;
  flex-direction: column;
  border-radius: var(--cm-radius-lg);
  background: var(--cm-glass-bg-strong);
  -webkit-backdrop-filter: var(--cm-glass-filter);
  backdrop-filter: var(--cm-glass-filter);
  border: 1px solid var(--cm-hairline);
  box-shadow: var(--cm-shadow-pop);
  overflow: hidden;
  animation: cmdk-in 160ms var(--cm-ease-out);

  @media (prefers-reduced-transparency: reduce) {
    background: var(--cm-surface);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
}

@keyframes cmdk-in {
  from { opacity: 0; transform: scale(0.98) translateY(-4px); }
  to   { opacity: 1; transform: scale(1) translateY(0); }
}

.cmdk-enter-active,
.cmdk-leave-active {
  transition: opacity 140ms var(--cm-ease-inout);
}

.cmdk-enter-from,
.cmdk-leave-to {
  opacity: 0;
}

.cmdk-input-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 16px;
  height: 52px;
  flex-shrink: 0;
  box-shadow: inset 0 -1px 0 0 var(--cm-hairline);

  .cmdk-search-icon {
    color: var(--cm-text-secondary);
    flex-shrink: 0;
  }

  .cmdk-input {
    flex: 1;
    min-width: 0;
    font-size: 15px;
    color: var(--cm-text);
    background: transparent;

    &::placeholder {
      color: var(--cm-text-tertiary);
    }
  }

  .cmdk-esc {
    flex-shrink: 0;
  }
}

.cmdk-list {
  overflow-y: auto;
  padding: 6px;
  min-height: 60px;
}

.cmdk-group-label {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--cm-text-secondary);
  padding: 8px 10px 4px;
}

.cmdk-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: var(--cm-radius-sm);
  font-size: 14px;
  color: var(--cm-text);
  cursor: pointer;

  .cmdk-item-icon {
    color: var(--cm-text-secondary);
    flex-shrink: 0;
  }

  .cmdk-item-label {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .cmdk-item-sub {
    margin-left: auto;
    padding-left: 12px;
    font-size: 12px;
    color: var(--cm-text-tertiary);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    max-width: 45%;
  }

  &.active {
    background: var(--cm-accent-soft);

    .cmdk-item-icon {
      color: var(--cm-accent);
    }
  }
}

.cmdk-empty {
  padding: 22px 0;
  text-align: center;
  font-size: 13px;
  color: var(--cm-text-secondary);
}

.cmdk-footer {
  display: flex;
  gap: 16px;
  padding: 9px 16px;
  flex-shrink: 0;
  box-shadow: inset 0 1px 0 0 var(--cm-hairline);
  font-size: 12px;
  color: var(--cm-text-secondary);
}

kbd {
  font-family: inherit;
  font-size: 11px;
  color: var(--cm-text-secondary);
  background: var(--cm-surface-3);
  border: 1px solid var(--cm-hairline);
  border-bottom-width: 2px;
  border-radius: 5px;
  padding: 1px 5px;
  margin-right: 2px;
}
</style>
