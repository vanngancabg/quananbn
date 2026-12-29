import { DEFAULT_CONFIG, FOOD_TYPES } from '../config.js?v=20261229c';

const STORAGE_KEY = 'angihomnay_state_v1';
const SCHEMA_VERSION = 7;

/**
 * Store cục bộ gọn nhẹ phục vụ:
 * - Lưu khu vực đang chọn & tùy chỉnh bộ lọc trên thiết bị.
 * - Lưu lịch sử "Đã ăn" / "Đã lưu" riêng theo UID tài khoản Google.
 * Dữ liệu chung (quán ăn, bình luận, tài khoản, báo sai, cấu hình) đồng bộ trực tiếp qua Firebase Firestore.
 */
function buildInitialState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    config: structuredClone(DEFAULT_CONFIG),
    currentAreaId: DEFAULT_CONFIG.defaultAreaId,
    currentUserId: null,
    currentRole: 'guest',
    currentUserName: 'Khách',
    photoURL: '',
    vipExpiresAt: null,
    ownerUpgraded: false,
    ownerPlaceId: '',
    customFoodTypes: [],
    places: [],
    reviews: [],
    reports: [],
    areaRequests: [],
    history: [],
    favorites: [],
    userData: {},
    accounts: [],
    users: [],
    auditLog: [],
  };
}

export function saveActiveUserPersonalData(st) {
  if (!st.currentUserId) return;
  if (!st.userData) st.userData = {};
  st.userData[st.currentUserId] = {
    history: Array.isArray(st.history) ? [...st.history] : [],
    favorites: Array.isArray(st.favorites) ? [...st.favorites] : [],
  };
}

export function loadUserPersonalData(st, userId) {
  if (!st.userData) st.userData = {};
  const bucket = st.userData[userId];
  st.history = bucket ? [...bucket.history] : [];
  st.favorites = bucket ? [...bucket.favorites] : [];
}

function migrateState(merged) {
  let changed = false;

  if ((merged.schemaVersion || 1) < SCHEMA_VERSION) {
    // Xóa sạch toàn bộ dữ liệu mẫu / tài khoản test cũ khi chuyển sang chạy chính thức
    merged.places = [];
    merged.reviews = [];
    merged.reports = [];
    merged.areaRequests = [];
    merged.accounts = [];
    merged.users = [];
    merged.auditLog = [];
    if (merged.userData) {
      delete merged.userData['u-1'];
      delete merged.userData['u-2'];
      delete merged.userData['u-3'];
      delete merged.userData['u-4'];
      delete merged.userData['u-admin'];
    }
    if (!merged.authProvider || merged.authProvider !== 'firebase') {
      merged.currentUserId = null;
      merged.currentRole = 'guest';
      merged.currentUserName = 'Khách';
      merged.photoURL = '';
      merged.vipExpiresAt = null;
      merged.ownerUpgraded = false;
      merged.ownerPlaceId = '';
      merged.history = [];
      merged.favorites = [];
    }
    merged.config = {
      ...structuredClone(DEFAULT_CONFIG),
      ...(merged.config || {}),
      featureFlags: {
        ...DEFAULT_CONFIG.featureFlags,
        ...(merged.config?.featureFlags || {}),
      },
    };
    merged.schemaVersion = SCHEMA_VERSION;
    changed = true;
  }

  if (changed) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    } catch {
      // Bỏ qua nếu trình duyệt chặn localStorage
    }
  }
  return merged;
}

let state = loadState();
const listeners = new Set();
let lastPersistOk = true;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildInitialState();
    const parsed = JSON.parse(raw);
    const base = buildInitialState();
    const merged = {
      ...base,
      ...parsed,
      config: {
        ...base.config,
        ...(parsed.config || {}),
        featureFlags: {
          ...base.config.featureFlags,
          ...(parsed.config?.featureFlags || {}),
        },
      },
    };
    return migrateState(merged);
  } catch {
    return buildInitialState();
  }
}

function persist() {
  try {
    // Không lưu ảnh base64 quán từ cloud vào localStorage để tránh tràn quota trình duyệt
    const toSave = {
      ...state,
      places: [],
      reviews: [],
      reports: [],
      areaRequests: [],
      users: [],
      accounts: [],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    lastPersistOk = true;
  } catch {
    lastPersistOk = false;
  }
  listeners.forEach((fn) => fn(state));
}

export function wasLastSaveOk() {
  return lastPersistOk;
}

export function getState() {
  return state;
}

export function getCurrentAccount() {
  if (!state.currentUserId) return null;
  return {
    id: state.currentUserId,
    name: state.currentUserName,
    role: state.currentRole,
    photoURL: state.photoURL || '',
    ownerUpgraded: Boolean(state.ownerUpgraded),
  };
}

export function getAllFoodTypes(venueType = 'all') {
  const custom = Array.isArray(state.customFoodTypes) ? state.customFoodTypes : [];
  const merged = [...FOOD_TYPES, ...custom];
  if (venueType === 'all') return merged;
  return merged.filter((ft) => ft.venueType === venueType);
}

export function addCustomFoodType(label, venueType = 'food') {
  const clean = String(label || '').trim();
  if (!clean) return null;
  const slugBase = clean
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'loai-khac';
  const existing = getAllFoodTypes('all').find(
    (ft) =>
      ft.venueType === venueType &&
      ft.label.toLowerCase() === clean.toLowerCase()
  );
  if (existing) return existing;
  const item = {
    id: `custom-${slugBase}-${Date.now().toString(36).slice(-4)}`,
    label: clean,
    venueType,
    isCustom: true,
  };
  updateState((s) => {
    if (!Array.isArray(s.customFoodTypes)) s.customFoodTypes = [];
    s.customFoodTypes.push(item);
  });
  return item;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function updateState(mutator) {
  mutator(state);
  saveActiveUserPersonalData(state);
  persist();
}

export function addAudit(action, actor) {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  state.auditLog.unshift({
    id: 'log-' + Date.now(),
    time: `Hôm nay, ${hh}:${mm}`,
    actor: actor || state.currentUserName,
    action,
  });
  state.auditLog = state.auditLog.slice(0, 40);
}

export function isFreeLaunchMode() {
  return Boolean(state.config?.featureFlags?.freeLaunchMode);
}

export function isVipActive() {
  if (isFreeLaunchMode()) return true;
  if (state.currentRole === 'vip' || state.currentRole === 'admin') return true;
  if (state.vipExpiresAt && state.vipExpiresAt > Date.now()) return true;
  return false;
}

export function canPublishDirectly() {
  return state.currentRole === 'admin' || state.currentRole === 'trusted';
}

export function getAntiRepeatDays(customDays) {
  if (customDays && isVipActive()) return customDays;
  return isVipActive()
    ? state.config.antiRepeatDaysVip
    : state.config.antiRepeatDaysDefault;
}

export function hasEatenRecently(placeId, days) {
  const windowMs = days * 24 * 60 * 60 * 1000;
  const cutoff = Date.now() - windowMs;
  return state.history.some((h) => h.placeId === placeId && h.ateAt >= cutoff);
}

export function getLastEatenAt(placeId) {
  const matches = state.history
    .filter((h) => h.placeId === placeId)
    .sort((a, b) => b.ateAt - a.ateAt);
  return matches[0]?.ateAt || null;
}

export function exportBackupJson() {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      version: SCHEMA_VERSION,
      data: {
        places: state.places,
        reviews: state.reviews,
        config: state.config,
        customFoodTypes: state.customFoodTypes,
      },
    },
    null,
    2
  );
}
