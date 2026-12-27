import { DEFAULT_CONFIG } from '../config.js';
import { SEED_PLACES, SEED_USERS, SEED_AUDIT_LOG } from '../data/seed-places.js';

const STORAGE_KEY = 'angihomnay_state_v1';
const SCHEMA_VERSION = 2;

/**
 * Store lớp trừu tượng lưu trữ dữ liệu.
 * Bản xem trước lưu trên localStorage; khi chuyển sang Firebase/Backend chỉ cần
 * thay thế hàm load/save và đồng bộ trong file này mà không phải sửa UI.
 */
function buildInitialState() {
  const twoDaysAgo = Date.now() - 2 * 24 * 60 * 60 * 1000;
  return {
    schemaVersion: SCHEMA_VERSION,
    config: structuredClone(DEFAULT_CONFIG),
    currentAreaId: DEFAULT_CONFIG.defaultAreaId,
    currentRole: 'member',
    currentUserName: 'Bạn (Thành viên)',
    vipExpiresAt: null,
    ownerUpgraded: false,
    ownerPlaceId: 'p-sang-1',
    places: structuredClone(SEED_PLACES),
    history: [
      { placeId: 'p-sang-1', ateAt: twoDaysAgo, note: 'Ăn sáng với vợ (dữ liệu mẫu)' },
    ],
    favorites: ['p-nuoc-1', 'p-trua-3'],
    reviews: [],
    reports: [],
    areaRequests: [],
    users: structuredClone(SEED_USERS),
    auditLog: structuredClone(SEED_AUDIT_LOG),
  };
}

function inferFoodTypes(place) {
  const text = `${place.name || ''} ${place.cuisine || ''} ${place.reason || ''}`.toLowerCase();
  const out = [];
  if (/(bò|bo )/.test(text)) out.push('bo');
  if (/(gà|ga )/.test(text)) out.push('ga');
  if (/(vịt|ngan)/.test(text)) out.push('vit');
  if (/(lợn|sườn|chả|đậu|mọc|nem|cuốn|xôi thịt|thịt)/.test(text)) out.push('lon');
  if (/(cá|hải sản|bề bề|cua|tôm|mực|lẩu thái)/.test(text)) out.push('ca-hai-san');
  if (/(bánh|xôi)/.test(text)) out.push('banh-xoi');
  if (/(chè|tào phớ|sữa chua|bánh ngọt)/.test(text)) out.push('che-ngot');
  if (/(cà phê|cafe)/.test(text)) out.push('ca-phe');
  if (/(trà|nước ép)/.test(text)) out.push('tra-nuoc');
  if (/(chay)/.test(text)) out.push('chay');
  return out.length ? [...new Set(out)] : ['lon'];
}

function migrateState(merged) {
  const seedById = new Map(SEED_PLACES.map((p) => [p.id, p]));
  let changed = false;

  merged.places = (merged.places || []).map((p) => {
    if (!Array.isArray(p.foodTypes) || !p.foodTypes.length) {
      changed = true;
      const seed = seedById.get(p.id);
      return {
        ...p,
        foodTypes: seed?.foodTypes ? [...seed.foodTypes] : inferFoodTypes(p),
      };
    }
    return p;
  });

  if ((merged.schemaVersion || 1) < SCHEMA_VERSION) {
    const existingIds = new Set(merged.places.map((p) => p.id));
    SEED_PLACES.forEach((sp) => {
      if (!existingIds.has(sp.id)) {
        merged.places.push(structuredClone(sp));
      }
    });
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

let lastPersistOk = true;

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    lastPersistOk = true;
  } catch {
    lastPersistOk = false;
  }
  listeners.forEach((fn) => fn(state));
  return lastPersistOk;
}

export function wasLastSaveOk() {
  return lastPersistOk;
}

export function getState() {
  return state;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function updateState(mutator) {
  mutator(state);
  persist();
}

export function addAudit(action, actor) {
  const now = new Date();
  const timeStr = `Hôm nay, ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  state.auditLog.unshift({
    id: 'log-' + Date.now(),
    time: timeStr,
    actor: actor || state.currentUserName,
    action,
  });
  state.auditLog = state.auditLog.slice(0, 40);
}

export function isVipActive() {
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
      app: state.config.appName,
      version: SCHEMA_VERSION,
      data: {
        config: state.config,
        places: state.places,
        users: state.users,
        areaRequests: state.areaRequests,
        reports: state.reports,
        auditLog: state.auditLog,
      },
    },
    null,
    2
  );
}

export function importBackupJson(jsonText) {
  const parsed = JSON.parse(jsonText);
  const d = parsed.data || parsed;
  if (!Array.isArray(d.places)) {
    throw new Error('File sao lưu thiếu danh sách quán hợp lệ.');
  }
  state.places = d.places.map((p) => ({
    ...p,
    foodTypes: Array.isArray(p.foodTypes) && p.foodTypes.length ? p.foodTypes : inferFoodTypes(p),
  }));
  if (d.config) state.config = { ...state.config, ...d.config };
  if (Array.isArray(d.users)) state.users = d.users;
  if (Array.isArray(d.areaRequests)) state.areaRequests = d.areaRequests;
  if (Array.isArray(d.reports)) state.reports = d.reports;
  addAudit('Khôi phục dữ liệu từ bản sao lưu JSON');
  persist();
}

export function resetDemoData() {
  state = buildInitialState();
  persist();
}
