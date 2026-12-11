<template>
  <div class="account-box">
    <div class="head-opt">
      <Icon v-perm="'account:add'" class="icon add" icon="ion:add-outline" width="23" height="23" @click="add"/>
      <Icon class="icon refresh" icon="ion:reload" width="18" height="18" @click="refresh"/>
    </div>
    <div class="filter-bar">
      <el-input v-model="searchKey" placeholder="搜索邮箱地址" clearable size="small">
        <template #prefix>
          <Icon icon="iconoir:search" width="15" height="15"/>
        </template>
      </el-input>
      <div class="domain-filter" ref="domainFilterRef">
        <button class="domain-bar" :class="{open: domainOpen}" type="button" @click="domainOpen = !domainOpen">
          <span class="domain-bar-label">{{ domainFilter || '全部域名' }}</span>
          <span class="domain-bar-count">{{ domainFilter ? countByDomain(domainFilter) : accounts.length }}</span>
          <Icon class="domain-bar-chevron" icon="mingcute:down-small-fill" width="16" height="16"/>
        </button>
        <Transition name="domain-pop">
        <div class="domain-panel" v-if="domainOpen">
          <div class="domain-row" :class="{active: !domainFilter}" @click="selectDomain('')">
            <span class="domain-check"><Icon v-if="!domainFilter" icon="ion:checkmark" width="14" height="14"/></span>
            <span class="domain-name">全部域名</span>
            <span class="domain-count">{{ accounts.length }}</span>
          </div>
          <div v-for="d in domainOptions" :key="d" class="domain-row" :class="{active: domainFilter === d}"
               @click="selectDomain(d)">
            <span class="domain-check"><Icon v-if="domainFilter === d" icon="ion:checkmark" width="14" height="14"/></span>
            <span class="domain-name">{{ d }}</span>
            <span class="domain-count">{{ countByDomain(d) }}</span>
          </div>
        </div>
        </Transition>
      </div>
    </div>
    <el-scrollbar class="scrollbar" ref="scrollbarRef">
      <div v-infinite-scroll="getAccountList" :infinite-scroll-distance="600" :infinite-scroll-immediate="false">
        <template v-for="group in displayGroups" :key="group.domain">
          <div class="group-head">{{ group.label || '@' + group.domain }}<span class="group-count">{{ group.items.length }} 个</span></div>
          <el-card class="item" :class="itemBg(item.accountId)" v-for="item in group.items" :key="item.accountId"
                   @click="changeAccount(item)">
          <div class="account">
            {{ item.email }}
          </div>
          <div class="meta-row">
            <div class="meta-left" @click.stop>
              <Icon class="receive-toggle" @click="setAllReceive(item)" v-if="!item.allReceive" icon="eva:email-fill" width="18" height="18" color="#fccb1a"/>
              <Icon class="receive-toggle" @click="setAllReceive(item)" v-else icon="flat-color-icons:folder" width="18" height="18" color="#23c4f1" />
              <span class="remark" v-if="item.remark" :title="item.remark">{{ item.remark }}</span>
            </div>
            <div class="meta-right" @click.stop>
              <span class="latest-time" v-if="item.latestEmailTime">{{ fmtLatest(item.latestEmailTime) }}</span>
              <Icon class="act" icon="fluent-color:clipboard-24" width="18" height="18" @click.stop="copyAccount(item.email)"/>
              <Icon class="act" icon="fluent:settings-24-filled" width="18" height="18" color="#909399"
                    v-if="showNullSetting(item)"/>
              <el-dropdown v-else>
                <Icon class="act" icon="fluent:settings-24-filled" width="18" height="18" color="#909399"/>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item @click="openRemark(item)">备注</el-dropdown-item>
                    <el-dropdown-item v-if="hasPerm('email:send')" @click="openSetName(item)">{{ $t('rename') }}</el-dropdown-item>
                    <el-dropdown-item v-if="item.accountId !== userStore.user.account.accountId" @click="setAsTop(item)">{{ $t('pin') }}</el-dropdown-item>
                    <el-dropdown-item v-if="item.accountId !== userStore.user.account.accountId && hasPerm('account:delete')"
                                      @click="remove(item)">{{ $t('delete') }}
                    </el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
          </div>
          </el-card>
        </template>

        <!-- Initial Loading Skeleton -->
        <template v-if="loading">
          <el-skeleton v-for="i in skeletonRows" :key="i" animated>
            <template #template>
              <el-card class="item">
                <el-skeleton-item variant="text" style="width: 70%; height: 14px"/>
                <div style="display: flex; justify-content: space-between; margin-top: 9px">
                  <el-skeleton-item variant="text" style="width: 38%"/>
                  <el-skeleton-item variant="text" style="width: 44px"/>
                </div>
              </el-card>
            </template>
          </el-skeleton>
        </template>

        <!-- Follow Loading Skeleton -->
        <template v-if="accounts.length > 0 && !noLoading">
          <el-skeleton animated>
            <template #template>
              <el-card class="item">
                <el-skeleton-item variant="text" style="width: 70%; height: 14px"/>
                <div style="display: flex; justify-content: space-between; margin-top: 9px">
                  <el-skeleton-item variant="text" style="width: 38%"/>
                  <el-skeleton-item variant="text" style="width: 44px"/>
                </div>
              </el-card>
            </template>
          </el-skeleton>
        </template>

        <div class="noLoading" v-if="noLoading && displayCount > 0">
          <div>{{ $t('noMoreData') }}</div>
        </div>
        <div class="empty" v-if="noLoading && accounts.length === 0">
          <el-empty :image-size="64" :description="$t('noMessagesFound')"/>
        </div>
        <div class="empty" v-if="noLoading && accounts.length > 0 && displayCount === 0">
          <el-empty :image-size="64" description="没有符合条件的邮箱"/>
        </div>
      </div>

    </el-scrollbar>
    <el-dialog v-model="showAdd" :title="$t('addAccount')">
      <div class="container">
        <el-input v-model="addForm.email" ref="addRef" type="text" :placeholder="$t('emailAccount')" autocomplete="off" @keyup.enter="submit">
          <template #append>
            <div @click.stop="openSelect">
              <el-select
                  ref="mySelect"
                  v-model="addForm.suffix"
                  :placeholder="$t('select')"
                  class="select"
              >
                <el-option
                    v-for="item in domainList"
                    :key="item"
                    :label="item"
                    :value="item"
                />
              </el-select>
              <div>
                <span>{{ addForm.suffix }}</span>
                <Icon class="setting-icon" icon="mingcute:down-small-fill" width="20" height="20"/>
              </div>
            </div>
          </template>
        </el-input>
        <div class="btn-row">
          <el-button class="btn-random" @click="randomPrefix">{{ $t('randomPrefix') }}</el-button>
          <el-button class="btn-add" type="primary" @click="submit" :loading="addLoading"
          >{{ $t('add') }}
          </el-button>
        </div>
      </div>
      <div
          ref="turnstileContainer"
          :key="turnstileContainerKey"
          class="add-email-turnstile"
          :class="verifyShow ? 'turnstile-show' : 'turnstile-hide'"
          :data-sitekey="settingStore.settings.siteKey"
          data-callback="onTurnstileSuccess"
          data-error-callback="onTurnstileError"
      >
        <span style="font-size: 12px;color: #F56C6C" v-if="botJsError">{{ $t('verifyModuleFailed', {action: $t('add')}) }}</span>
      </div>
    </el-dialog>
    <el-dialog v-model="setNameShow" :title="$t('changeUserName')">
      <div class="container">
        <el-input v-model="accountName" type="text" :placeholder="$t('username')" autocomplete="off" @keyup.enter="setName">
        </el-input>
        <el-button class="btn" type="primary" @click="setName" :loading="setNameLoading"
        >{{ $t('save') }}
        </el-button>
      </div>
    </el-dialog>
    <el-dialog v-model="remarkShow" title="邮箱备注">
      <div class="container">
        <el-input v-model="remarkText" type="textarea" :rows="3" maxlength="200" show-word-limit
                  placeholder="比如：注册了某某网站、用来收什么验证码" autocomplete="off">
        </el-input>
        <el-button class="btn" type="primary" @click="setRemark" :loading="remarkLoading"
        >{{ $t('save') }}
        </el-button>
      </div>
    </el-dialog>
  </div>
</template>
<script setup>
import {Icon} from "@iconify/vue";
import {computed, nextTick, onMounted, onUnmounted, reactive, ref, watch} from "vue";
import {
  accountList,
  accountAdd,
  accountDelete,
  accountSetName,
  accountSetRemark,
  accountSetAllReceive,
  accountSetAsTop
} from "@/request/account.js";
import {sleep} from "@/utils/time-utils.js"
import {isEmail} from "@/utils/verify-utils.js";
import {useSettingStore} from "@/store/setting.js";
import {useAccountStore} from "@/store/account.js";
import {useEmailStore} from "@/store/email.js";
import {useUserStore} from "@/store/user.js";
import {hasPerm} from "@/perm/perm.js"
import {useI18n} from "vue-i18n";
import {AccountAllReceiveEnum} from "@/enums/account-enum.js";
import {reloadTurnstileScript} from "@/utils/turnstile-script.js";

const {t} = useI18n();
const userStore = useUserStore();
const accountStore = useAccountStore();
const settingStore = useSettingStore();
const emailStore = useEmailStore();
const showAdd = ref(false)
const addLoading = ref(false);
const domainList = computed(() => settingStore.domainList)
const accounts = reactive([])
const searchKey = ref('')
const domainFilter = ref('')
const domainOpen = ref(false)
const domainFilterRef = ref(null)
function selectDomain(d) {
  domainFilter.value = d
  domainOpen.value = false
}
function onDomainDocClick(e) {
  if (domainOpen.value && domainFilterRef.value && !domainFilterRef.value.contains(e.target)) {
    domainOpen.value = false
  }
}
function onDomainKeydown(e) {
  if (e.key === 'Escape') domainOpen.value = false
}
onMounted(() => {
  document.addEventListener('click', onDomainDocClick)
  document.addEventListener('keydown', onDomainKeydown)
})
onUnmounted(() => {
  document.removeEventListener('click', onDomainDocClick)
  document.removeEventListener('keydown', onDomainKeydown)
})
const domainOf = (email) => (String(email || '').split('@')[1] || '').toLowerCase()
const domainOptions = computed(() => {
  const seen = []
  for (const d of (settingStore.domainList || [])) {
    const dd = String(d).toLowerCase().replace(/^@/, '')
    if (dd && !seen.includes(dd)) seen.push(dd)
  }
  for (const a of accounts) {
    const d = domainOf(a.email)
    if (d && !seen.includes(d)) seen.push(d)
  }
  return seen
})
const countByDomain = (d) => accounts.filter(a => domainOf(a.email) === d).length
const timeVal = (a) => a.latestEmailTime ? new Date(String(a.latestEmailTime).replace(' ', 'T') + 'Z').getTime() || 0 : 0
const sortByActivity = (list) => [...list].sort((x, y) => {
  const tx = timeVal(x), ty = timeVal(y)
  if (tx !== ty) return ty - tx
  return (y.sort - x.sort) || (y.accountId - x.accountId)
})
const fmtLatest = (ts) => {
  const d = new Date(String(ts).replace(' ', 'T') + 'Z')
  if (isNaN(d)) return ''
  return d.toLocaleString('zh-CN', {timeZone: 'Asia/Shanghai', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false})
}
const recentItems = computed(() => {
  if (searchKey.value.trim() || domainFilter.value) return []
  return sortByActivity(accounts.filter(a => a.latestEmailTime)).slice(0, 5)
})
const displayGroups = computed(() => {
  const key = searchKey.value.trim().toLowerCase()
  const filtered = accounts.filter(a =>
      (!domainFilter.value || domainOf(a.email) === domainFilter.value) &&
      (!key || a.email.toLowerCase().includes(key) || (a.remark || '').toLowerCase().includes(key))
  )
  const recentIds = new Set(recentItems.value.map(a => a.accountId))
  const sorted = sortByActivity(filtered.filter(a => !recentIds.has(a.accountId)))
  const groups = []
  if (recentItems.value.length) {
    groups.push({domain: '__recent__', label: '最近收信', items: recentItems.value})
  }
  for (const d of domainOptions.value) {
    const items = sorted.filter(a => domainOf(a.email) === d)
    if (items.length) groups.push({domain: d, items})
  }
  const known = new Set(domainOptions.value)
  const rest = sorted.filter(a => !known.has(domainOf(a.email)))
  if (rest.length) groups.push({domain: domainOf(rest[0].email), items: rest})
  return groups
})
const displayCount = computed(() => displayGroups.value.reduce((n, g) => n + g.items.length, 0))
const noLoading = ref(false)
const loading = ref(false)
const followLoading = ref(false);
const verifyShow = ref(false)
const setNameShow = ref(false)
const setNameLoading = ref(false)
const accountName = ref(null)
const remarkShow = ref(false)
const remarkLoading = ref(false)
const remarkText = ref('')
const addRef = ref({})
const scrollbarRef = ref({})
let account = null
let turnstileId = null
const botJsError = ref(false)
let verifyToken = ''
let verifyErrorCount = 0
let turnstileRecoveryAttempted = false
const turnstileContainer = ref(null)
const turnstileContainerKey = ref(0)
let first = true
const addForm = reactive({
  email: '',
  suffix: settingStore.domainList[0]
})
let skeletonRows = 10
const queryParams = {
  size: 30
}

const mySelect = ref()

if (hasPerm('account:query')) {
  getAccountList()
}

watch(() => accountStore.changeUserAccountName, () => {
  accounts[0].name = accountStore.changeUserAccountName
})

watch(() => settingStore.domainList, (list) => {
  if (!addForm.suffix && list.length > 0) {
    addForm.suffix = list[0]
  }
}, {immediate: true})


const openSelect = () => {
  mySelect.value.toggleMenu()
}

async function recoverTurnstile() {
  if (turnstileRecoveryAttempted) return
  turnstileRecoveryAttempted = true
  botJsError.value = false
  verifyToken = ''
  turnstileId = null
  turnstileContainerKey.value++
  try {
    const api = await reloadTurnstileScript()
    await nextTick()
    if (!showAdd.value || !turnstileContainer.value) return
    turnstileId = api.render(turnstileContainer.value)
  } catch (error) {
    botJsError.value = true
    console.warn('Turnstile recovery failed', error)
  } finally {
    turnstileRecoveryAttempted = false
  }
}

window.onTurnstileError = (e) => {
  if (verifyErrorCount >= 4) {
    return
  }
  verifyErrorCount++
  console.warn('人机验加载失败', e)
  setTimeout(() => {
    nextTick(() => {
      if (!turnstileId) {
        turnstileId = window.turnstile.render('.add-email-turnstile')
      } else {
        window.turnstile.reset(turnstileId);
      }
    })
  }, 1500)
};

window.onTurnstileSuccess = (token) => {
  verifyToken = token;
};

function getSkeletonRows() {
  if (accounts.length > 20) return skeletonRows = 20
  if (accounts.length === 0) return skeletonRows = 1
  skeletonRows = accounts.length
}

function setName() {

  if (setNameLoading.value) return

  let name = accountName.value

  if (name === account.name) {
    setNameShow.value = false
    return
  }

  if (!name) {
    ElMessage({
      message: t('emptyUserNameMsg'),
      type: 'error',
      plain: true,
    })
    return;
  }

  setNameLoading.value = true
  accountSetName(account.accountId, name).then(() => {
    account.name = name
    setNameShow.value = false

    if (account.accountId === userStore.user.account.accountId) {
      userStore.user.name = name
    }

    ElMessage({
      message: t('saveSuccessMsg'),
      type: "success",
      plain: true
    })
  }).finally(() => {
    setNameLoading.value = false
  })
}

function openSetName(accountItem) {
  accountName.value = accountItem.name
  account = accountItem
  setNameShow.value = true
}

function openRemark(accountItem) {
  remarkText.value = accountItem.remark || ''
  account = accountItem
  remarkShow.value = true
}

function setRemark() {

  if (remarkLoading.value) return

  remarkLoading.value = true
  accountSetRemark(account.accountId, remarkText.value).then(() => {
    account.remark = remarkText.value
    remarkShow.value = false
    ElMessage({
      message: t('saveSuccessMsg'),
      type: "success",
      plain: true
    })
  }).finally(() => {
    remarkLoading.value = false
  })
}

function setAllReceive(account) {
  let allReceiveAccount = accounts.find(account => account.allReceive === AccountAllReceiveEnum.ENABLED);
  if (allReceiveAccount && allReceiveAccount.accountId !== account.accountId) allReceiveAccount.allReceive = AccountAllReceiveEnum.DISABLED;
  account.allReceive = account.allReceive === AccountAllReceiveEnum.DISABLED ? AccountAllReceiveEnum.ENABLED : AccountAllReceiveEnum.DISABLED;
  accountSetAllReceive(account.accountId).catch(() => {
    account.allReceive = account.allReceive === AccountAllReceiveEnum.DISABLED ? AccountAllReceiveEnum.ENABLED : AccountAllReceiveEnum.DISABLED;
    if (allReceiveAccount) allReceiveAccount.allReceive = AccountAllReceiveEnum.ENABLED;
  }).then(() => {
    if (account.allReceive === AccountAllReceiveEnum.ENABLED) {
      ElMessage({
        message: t('setSuccess'),
        type: 'success',
        plain: true,
      })
    }
    changeAccount(account);
    emailStore.emailScroll?.refreshList();
    emailStore.sendScroll?.refreshList();
  })
}


function showNullSetting(item) {
  return !hasPerm('email:send') && !(item.accountId !== userStore.user.account.accountId && hasPerm('account:delete'))
}

function itemBg(accountId) {
  return accountStore.currentAccountId === accountId ? 'item-choose' : ''
}



function remove(account) {
  ElMessageBox.confirm(t('delConfirm', {msg: account.email}), {
    confirmButtonText: t('confirm'),
    cancelButtonText: t('cancel'),
    type: 'warning'
  }).then(() => {
    accountDelete(account.accountId).then(() => {
      const index = accounts.findIndex(item => item.accountId === account.accountId);
      accounts.splice(index, 1);
      if (accounts.length < queryParams.size) {
        getAccountList()
      }
      ElMessage({
        message: t('delSuccessMsg'),
        type: 'success',
        plain: true,
      })
    })
  });
}

function refresh() {
  if (loading.value) {
    return
  }
  loading.value = false
  followLoading.value = false
  noLoading.value = false
  queryParams.accountId = 0
  queryParams.lastSort = null
  getSkeletonRows();
  scrollbarRef.value.setScrollTop(0)
  accounts.splice(0, accounts.length)
  getAccountList()
}

function changeAccount(account) {
  accountStore.currentAccountId = account.accountId
  accountStore.currentAccount = account
}

function randomPrefix() {
  const letters = 'abcdefghijklmnopqrstuvwxyz'
  const chars = letters + '0123456789'
  const len = Math.max(10, settingStore.settings.minEmailPrefix || 0)
  const buf = new Uint32Array(len)
  crypto.getRandomValues(buf)
  let s = letters[buf[0] % letters.length]
  for (let i = 1; i < len; i++) s += chars[buf[i] % chars.length]
  addForm.email = s
}

function add() {
  addForm.suffix = addForm.suffix || settingStore.domainList[0]
  randomPrefix()
  showAdd.value = true
  setTimeout(() => {
    addRef.value.focus()
  }, 100)
}

function setAsTop(account) {
  accountSetAsTop(account.accountId).then(() => {
    ElMessage({
      message: t('setSuccess'),
      type: 'success',
      plain: true,
    })

    const index = accounts.findIndex(item => item.accountId === account.accountId);
    if (index > 1) {
      const [item] = accounts.splice(index, 1);
      accounts.splice(1, 0, item);
    }

  });
}

async function copyAccount(account) {
  try {
    await navigator.clipboard.writeText(account);
    ElMessage({
      message: t('copySuccessMsg'),
      type: 'success',
      plain: true,
    })
  } catch (err) {
    console.error(`${t('copyFailMsg')}:`, err);
    ElMessage({
      message: t('copyFailMsg'),
      type: 'error',
      plain: true,
    })
  }
}

function getAccountList() {

  if (loading.value || followLoading.value || noLoading.value) return;

  if (accounts.length === 0) {
    loading.value = true
  } else {
    followLoading.value = true
  }

  let start = Date.now();

  const accountId = accounts.length > 0 ? accounts.at(-1).accountId : 0;
  const lastSort = accounts.length > 0 ? accounts.at(-1).sort : null;

  accountList(accountId, queryParams.size, lastSort).then(async list => {

    let end = Date.now();
    let duration = end - start;
    if (duration < 300) {
      await sleep(300 - duration)
    }

    if (list.length < queryParams.size) {
      noLoading.value = true
    }
    if (accounts.length === 0) {
      accountStore.currentAccount = list[0]
    }

    accounts.push(...list)

    loading.value = false
    followLoading.value = false
    first = false

    // Load every page up front so search / domain grouping / newest-first cover all accounts.
    if (list.length === queryParams.size && !noLoading.value) {
      getAccountList()
    }
  }).catch(() => {
    loading.value = false
    followLoading.value = false
  })
}


function submit() {

  if (addLoading.value) return

  if (!addForm.email) {
    ElMessage({
      message: t('emptyEmailMsg'),
      type: "error",
      plain: true
    })
    return
  }

  if (addForm.email.length < settingStore.settings.minEmailPrefix) {
    ElMessage({
      message: t('minEmailPrefix', {msg: settingStore.settings.minEmailPrefix}),
      type: 'error',
      plain: true,
    })
    return
  }

  if (!isEmail(addForm.email + addForm.suffix)) {
    ElMessage({
      message: t('notEmailMsg'),
      type: "error",
      plain: true
    })
    return
  }

  if (!verifyToken && (settingStore.settings.addEmailVerify === 0 || (settingStore.settings.addEmailVerify === 2 && settingStore.settings.addVerifyOpen))) {
    if (turnstileRecoveryAttempted) return
    if (!verifyShow.value) {
      verifyShow.value = true
      nextTick(() => {
        if (!turnstileId) {
          try {
            turnstileId = window.turnstile.render('.add-email-turnstile')
          } catch (e) {
            botJsError.value = true
            console.log('人机验证js加载失败')
            recoverTurnstile()
          }
        } else {
          window.turnstile.reset('.add-email-turnstile')
        }
      })
    } else if (botJsError.value) {
      recoverTurnstile()
    } else {
      ElMessage({
        message: t('botVerifyMsg'),
        type: "error",
        plain: true
      })
    }
    return;
  }

  addLoading.value = true
  accountAdd(addForm.email + addForm.suffix, verifyToken).then(account => {
    addLoading.value = false
    addForm.email = ''
    accounts.push(account)
    verifyToken = ''
    settingStore.settings.addVerifyOpen = account.addVerifyOpen
    ElMessage({
      message: t('addSuccessMsg'),
      type: "success",
      plain: true
    })
    verifyShow.value = false
    showAdd.value = false
    userStore.refreshUserInfo()
  }).catch(res => {
    if (res.code === 400) {
      verifyToken = ''
      if (turnstileId) {
        window.turnstile.reset(turnstileId)
      } else {
        nextTick(() => {
          turnstileId = window.turnstile.render('.add-email-turnstile')
        })
      }
      verifyShow.value = true
    }
    addLoading.value = false
  })
}
</script>
<style>
path[fill="#ffdda1"] {
  fill: #ffdd7d;
}
</style>
<style scoped lang="scss">
.account-box {

  border-right: 1px solid var(--el-border-color) !important;
  background-color: var(--el-bg-color);
  height: 100%;
  overflow: hidden;
  display: flex;
  flex-direction: column;

  .filter-bar {
    padding: 8px 12px 10px;
    border-bottom: 1px solid var(--cm-hairline);

    /* Quieter than the global header search: smaller, soft fill, no border */
    :deep(.el-input__wrapper) {
      height: 32px;
      border-radius: 8px;
      background: var(--cm-surface-3);
      box-shadow: none;
      padding: 0 10px;
    }

    :deep(.el-input__inner) {
      font-size: 13px;
    }

    :deep(.el-input__prefix) {
      color: var(--cm-text-secondary);
    }

    .domain-filter {
      position: relative;
      margin-top: 8px;
    }

    .domain-bar {
      width: 100%;
      height: 32px;
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 0 10px;
      border-radius: 8px;
      border: 1px solid transparent;
      background: var(--cm-surface-3);
      color: var(--cm-text);
      font-family: inherit;
      font-size: 13px;
      cursor: pointer;
      transition: background-color 150ms var(--cm-ease), border-color 150ms var(--cm-ease);

      &:hover {
        border-color: var(--cm-hairline);
      }

      /* Motion Prompt #053 · MIT License (c) 2026 Shohei Ohtaki
         Trigger border turns accent while the dropdown is open */
      &.open {
        border-color: var(--cm-accent);
        background: var(--cm-surface-2);
      }

      .domain-bar-label {
        flex: 1;
        min-width: 0;
        text-align: left;
        font-weight: 500;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
      }

      .domain-bar-count {
        font-size: 12px;
        color: var(--cm-text-secondary);
        font-variant-numeric: tabular-nums;
      }

      .domain-bar-chevron {
        color: var(--cm-text-secondary);
        flex-shrink: 0;
        transition: transform var(--cm-motion-panel) var(--cm-ease-out);
      }

      &.open .domain-bar-chevron {
        transform: rotate(180deg);
      }
    }

    /* Motion Prompt #053 · MIT License (c) 2026 Shohei Ohtaki
       Open 220ms (panel tier) easeOutCubic, fade + 6px slide;
       close 150ms easeInOutCubic */
    .domain-pop-enter-active {
      transition: opacity var(--cm-motion-panel) var(--cm-ease-out), transform var(--cm-motion-panel) var(--cm-ease-out);
    }

    .domain-pop-leave-active {
      transition: opacity 150ms var(--cm-ease-inout), transform 150ms var(--cm-ease-inout);
    }

    .domain-pop-enter-from,
    .domain-pop-leave-to {
      opacity: 0;
      transform: translateY(-6px);
    }

    @media (prefers-reduced-motion: reduce) {
      .domain-pop-enter-active,
      .domain-pop-leave-active {
        transition-duration: 1ms;
      }
      .domain-pop-enter-from,
      .domain-pop-leave-to {
        transform: none;
      }
      .domain-bar-chevron {
        transition: none;
      }
    }

    /* Floating glass panel — glass is reserved for floating control layers */
    .domain-panel {
      position: absolute;
      top: calc(100% + 6px);
      left: 0;
      right: 0;
      z-index: 60;
      max-height: 320px;
      overflow-y: auto;
      padding: 6px;
      border-radius: 14px;
      background: var(--cm-glass-bg-strong);
      -webkit-backdrop-filter: var(--cm-glass-filter);
      backdrop-filter: var(--cm-glass-filter);
      border: 1px solid var(--cm-hairline);
      box-shadow: var(--cm-shadow-pop);

      @media (prefers-reduced-transparency: reduce) {
        background: var(--cm-surface);
        -webkit-backdrop-filter: none;
        backdrop-filter: none;
      }
    }

    /* Motion Prompt #061 · MIT License (c) 2026 Shohei Ohtaki
       Selected row: check mark + accent soft fill */
    .domain-row {
      display: flex;
      align-items: center;
      gap: 6px;
      height: 32px;
      padding: 0 8px;
      border-radius: 8px;
      font-size: 13px;
      color: var(--cm-text);
      cursor: pointer;
      user-select: none;
      transition: background-color 120ms var(--cm-ease);

      &:hover {
        background: var(--cm-surface-3);
      }

      .domain-check {
        width: 16px;
        flex-shrink: 0;
        display: flex;
        align-items: center;
        color: var(--cm-accent);
      }

      .domain-name {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
      }

      .domain-count {
        font-size: 12px;
        color: var(--cm-text-secondary);
        font-variant-numeric: tabular-nums;
      }

      &.active {
        background: var(--cm-accent-soft);
        color: var(--cm-accent);
        font-weight: 600;

        .domain-count {
          color: var(--cm-accent);
        }
      }
    }
  }

  /* Sticky group header: regular glass + hairline while stuck;
     solid surface when backdrop-filter is unavailable or reduced */
  .group-head {
    position: sticky;
    top: 0;
    z-index: 6;
    display: flex;
    align-items: baseline;
    gap: 6px;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.02em;
    color: var(--cm-text-secondary);
    padding: 9px 14px 6px;
    background: var(--cm-glass-bg);
    -webkit-backdrop-filter: var(--cm-glass-filter);
    backdrop-filter: var(--cm-glass-filter);
    box-shadow: inset 0 -1px 0 0 var(--cm-hairline);

    @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
      background: var(--cm-surface);
    }

    @media (prefers-reduced-transparency: reduce) {
      background: var(--cm-surface);
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }

    .group-count {
      font-weight: 400;
      font-size: 11px;
      color: var(--cm-text-tertiary);
      font-variant-numeric: tabular-nums;
    }
  }

  .head-opt {
    display: flex;
    align-items: center;
    height: 44px;
    box-shadow: var(--header-actions-border);
    padding-left: 10px;
    padding-right: 10px;

    .icon {
      cursor: pointer;
    }

    .refresh {
      margin-left: 10px;
    }

    .add {
      margin-left: 2px;
    }

    .head-opt:not(.add) .refresh {
      margin-left: 5px;
    }
  }

  .scrollbar {
    width: 100%;
    flex: 1;
    min-height: 0;
    overflow: auto;

    .empty {
      display: flex;
      justify-content: center;
      align-items: center;
      height: 100%;
    }

    .noLoading {
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 10px 0;
      color: var(--secondary-text-color);
    }
  }

  .btn {
    width: 100%;
    margin-top: 15px;
  }

  .btn-row {
    display: flex;
    gap: 10px;
    margin-top: 15px;

    .btn-add {
      flex: 1;
    }
  }

  .item {
    background-color: var(--el-bg-color);
    border: 1px solid var(--cm-hairline);
    border-radius: var(--cm-radius-md);
    padding: 10px 12px;
    margin: 0 8px 6px;
    cursor: pointer;
    transition: border-color 150ms var(--cm-ease);

    &:hover {
      border-color: var(--cm-hairline-strong);
    }

    &:hover .act,
    &:focus-within .act {
      opacity: 1;
    }

    .account {
      font-weight: 500;
      font-size: 13.5px;
      line-height: 1.35;
      margin-bottom: 5px;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }

    .meta-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      min-height: 18px;
    }

    .meta-left {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;

      .receive-toggle {
        flex-shrink: 0;
        cursor: pointer;
      }

      .remark {
        font-size: 12px;
        line-height: 1.3;
        color: var(--cm-text-secondary);
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
      }
    }

    .meta-right {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;

      .latest-time {
        font-size: 11px;
        color: var(--cm-text-tertiary);
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }

      /* Card actions reveal on hover / keyboard focus (120ms, fast tier);
         always visible on touch devices that have no hover */
      .act {
        display: flex;
        cursor: pointer;
        opacity: 0;
        transition: opacity var(--cm-motion-fast) var(--cm-ease);

        @media (hover: none) {
          opacity: 0.55;
        }
      }
    }

    :deep(.el-card__body) {
      padding: 0;
    }
  }

  .item-choose {
    background: var(--choose-account-background);
  }
}


.setting-icon {
  position: relative;
  top: 6px;
}

:deep(.el-input-group__append) {
  padding: 0 !important;
  padding-left: 8px !important;
  background: var(--el-bg-color);
}

:deep(.el-dialog) {
  width: 400px !important;
  @media (max-width: 440px) {
    width: calc(100% - 40px) !important;
    margin-right: 20px !important;
    margin-left: 20px !important;
  }
}

.select {
  position: absolute;
  right: 30px;
  width: 100px;
  opacity: 0;
  pointer-events: none;
}

:deep(.el-pagination .el-select) {
  width: 100px;
  background: var(--el-bg-color);
}

.add-email-turnstile {
  margin-top: 15px;
}

.turnstile-show {
  opacity: 1;
}

.turnstile-hide {
  opacity: 0;
  pointer-events: none;
  position: fixed;
}

</style>
