import { DEFAULT_CONFIG, FOOD_TYPES } from '../config.js';
import { SEED_PLACES, SEED_USERS, SEED_AUDIT_LOG } from '../data/seed-places.js';

const STORAGE_KEY = 'angihomnay_state_v1';
const SCHEMA_VERSION = 4;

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
    customFoodTypes: [], // [{ id, label, venueType: 'food'|'drink' }]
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
  if (/(cà phê|cafe)/.test(text)) out.push('ca-phe');
  if (/(trà sữa|trà đào|trà hoa quả)/.test(text)) out.push('tra-sua');
  if (/(nước ép|sinh tố)/.test(text)) out.push('nuoc-ep');
  if (/(trà chanh)/.test(text)) out.push('tra-chanh');
  if (/(chè|tào phớ|sữa chua)/.test(text)) out.push('che-ngot');
  if (/(chay)/.test(text)) out.push('chay');
  return out.length ? [...new Set(out)] : ['lon'];
}

function normalizeSlots(slots = []) {
  const valid = new Set(['sang', 'trua', 'chieu', 'toi', 'dem']);
  const mapped = [];
  slots.forEach((s) => {
    if (valid.has(s)) mapped.push(s);
    else if (s === 'an-vat') mapped.push('chieu', 'toi');
    else if (s === 'quan-nuoc') mapped.push('sang', 'trua', 'chieu', 'toi');
  });
  return mapped.length ? [...new Set(mapped)] : ['trua'];
}

function inferVenueType(place) {
  if (place.venueType === 'food' || place.venueType === 'drink') return place.venueType;
  const fts = place.foodTypes || [];
  const drinkIds = new Set(['ca-phe', 'tra-sua', 'nuoc-ep', 'tra-chanh', 'che-ngot', 'tra-nuoc']);
  if (fts.length && fts.every((id) => drinkIds.has(id))) return 'drink';
  if ((place.slots || []).includes('quan-nuoc') && !fts.some((id) => !drinkIds.has(id))) return 'drink';
  return 'food';
}

function migrateState(merged) {
  const seedById = new Map(SEED_PLACES.map((p) => [p.id, p]));
  let changed = false;

  if (!Array.isArray(merged.customFoodTypes)) {
    merged.customFoodTypes = [];
    changed = true;
  }

  merged.places = (merged.places || []).map((p) => {
    const seed = seedById.get(p.id);
    let next = { ...p };
    if (!Array.isArray(next.foodTypes) || !next.foodTypes.length) {
      next.foodTypes = seed?.foodTypes ? [...seed.foodTypes] : inferFoodTypes(next);
      changed = true;
    }
    if (next.foodTypes.includes('tra-nuoc')) {
      next.foodTypes = next.foodTypes.map((id) => (id === 'tra-nuoc' ? 'tra-sua' : id));
      changed = true;
    }
    if ((merged.schemaVersion || 1) < SCHEMA_VERSION && seed) {
      next.slots = [...seed.slots];
      next.openHour = seed.openHour;
      next.closeHour = seed.closeHour;
      changed = true;
    } else {
      const cleanSlots = normalizeSlots(next.slots);
      if (JSON.stringify(cleanSlots) !== JSON.stringify(next.slots)) {
        next.slots = seed?.slots ? [...seed.slots] : cleanSlots;
        changed = true;
      }
    }
    if (!next.venueType) {
      next.venueType = seed?.venueType || inferVenueType(next);
      changed = true;
    }
    return next;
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

export function getAllFoodTypes(venueType) {
  const combined = [...FOOD_TYPES, ...(state.customFoodTypes || [])];
  if (!venueType || venueType === 'all') return combined;
  return combined.filter((f) => f.venueType === venueType);
}

export function addCustomFoodType(label, venueType) {
  const clean = String(label || '').trim();
  if (!clean) return null;
  const existing = getAllFoodTypes(venueType).find(
    (f) => f.label.toLowerCase() === clean.toLowerCase()
  );
  if (existing) return existing;
  const slug =
    'custom-' +
    clean
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') +
    '-' +
    String(Date.now()).slice(-4);
  const entry = { id: slug, label: clean, venueType: venueType === 'drink' ? 'drink' : 'food', custom: true };
  state.customFoodTypes.push(entry);
  addAudit(`Thêm loại ${venueType === 'drink' ? 'đồ uống' : 'món ăn'} mới: "${clean}"`);
  persist();
  return entry;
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
        customFoodTypes: state.customFoodTypes,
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
  if (Array.isArray(d.customFoodTypes)) state.customFoodTypes = d.customFoodTypes;
  state.places = d.places;
  state.schemaVersion = 1;
  migrateState(state);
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
