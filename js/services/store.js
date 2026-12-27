import { DEFAULT_CONFIG, FOOD_TYPES } from '../config.js';
import { SEED_PLACES, SEED_USERS, SEED_AUDIT_LOG, SEED_REVIEWS } from '../data/seed-places.js';

const STORAGE_KEY = 'angihomnay_state_v1';
const SCHEMA_VERSION = 6;

/**
 * Tài khoản mẫu (mật khẩu mặc định: 123456) để chủ web kiểm thử đủ 5 vai trò.
 * Mật khẩu được lưu dưới dạng SHA-256 kèm salt (seedHash = sha256(salt + ':123456')).
 */
export const DEMO_ACCOUNTS_SEED = [
  {
    id: 'u-3',
    name: 'Lê Minh Tuấn',
    email: 'thanhvien@angihomnay.vn',
    phone: '0912000001',
    role: 'member',
    salt: 'demo-mem',
    passwordHash: 'f315b19f89ea87ae6ac878a955dd4c99f9359d2b5b2d8eb083265e3f668123bf',
    favoriteNote: 'Thích phở bò, bún cá buổi sáng',
    contributions: 2,
    isDemo: true,
  },
  {
    id: 'u-1',
    name: 'Nguyễn Hải Đăng',
    email: 'thodia@angihomnay.vn',
    phone: '0912000002',
    role: 'trusted',
    salt: 'demo-tru',
    passwordHash: 'ee33154bee1944db95403e7f36af1cfc4118e8123a9b1302ac8b3f20552e066b',
    favoriteNote: 'Sành quán sáng & ăn đêm phường Bắc Giang',
    contributions: 14,
    isDemo: true,
  },
  {
    id: 'u-2',
    name: 'Trần Thu Hà',
    email: 'vip@angihomnay.vn',
    phone: '0912000003',
    role: 'vip',
    salt: 'demo-vip',
    passwordHash: '28dbf6eab99d41bb39c98fceba880947a29491824734b5ac86c1e64e8d511bac',
    favoriteNote: 'Ưa quán có điều hòa, chỗ đỗ ô tô',
    contributions: 5,
    vipExpiresAtOffsetDays: 30,
    isDemo: true,
  },
  {
    id: 'u-4',
    name: 'Phạm Quốc Bảo',
    email: 'chuquan@angihomnay.vn',
    phone: '0912000004',
    role: 'owner',
    salt: 'demo-own',
    passwordHash: 'afb2c98022a89171c0373714d1d1a9e6e08cc1ae2fbe5a9031bcde857a21e52a',
    favoriteNote: 'Chủ quán Phở Bò Gia Truyền Hùng Vương',
    contributions: 3,
    isDemo: true,
  },
  {
    id: 'u-admin',
    name: 'Admin Bắc Giang',
    email: 'admin@angihomnay.vn',
    phone: '0912000099',
    role: 'admin',
    salt: 'demo-adm',
    passwordHash: '005a49193e2fe90590397a9502789aab521357e4cfb7d5ca54b455a528a85ad3',
    favoriteNote: 'Quản trị hệ thống Ăn gì hôm nay',
    contributions: 8,
    isDemo: true,
  },
];

function hydrateSeedAccounts() {
  const now = Date.now();
  return DEMO_ACCOUNTS_SEED.map((a) => ({
    id: a.id,
    name: a.name,
    email: a.email,
    phone: a.phone,
    role: a.role,
    salt: a.salt,
    passwordHash: a.passwordHash,
    favoriteNote: a.favoriteNote,
    contributions: a.contributions,
    vipExpiresAt: a.vipExpiresAtOffsetDays ? now + a.vipExpiresAtOffsetDays * 86400000 : null,
    ownerUpgraded: false,
    createdAt: now - 15 * 86400000,
    isDemo: true,
  }));
}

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
    // Ban đầu người vào web luôn ở trạng thái Khách
    currentUserId: null,
    currentRole: 'guest',
    currentUserName: 'Khách',
    vipExpiresAt: null,
    ownerUpgraded: false,
    ownerPlaceId: 'p-sang-1',
    customFoodTypes: [], // [{ id, label, venueType: 'food'|'drink' }]
    places: structuredClone(SEED_PLACES),
    history: [],
    favorites: [],
    userData: {
      'u-3': {
        history: [{ placeId: 'p-sang-1', ateAt: twoDaysAgo, note: 'Ăn sáng với vợ (dữ liệu mẫu)' }],
        favorites: ['p-nuoc-1', 'p-trua-3'],
      },
      'u-2': {
        history: [{ placeId: 'p-trua-3', ateAt: twoDaysAgo, note: 'Ăn trưa gia đình (dữ liệu mẫu)' }],
        favorites: ['p-toi-5', 'p-nuoc-1'],
      },
    },
    reviews: structuredClone(SEED_REVIEWS),
    reports: [],
    areaRequests: [],
    accounts: hydrateSeedAccounts(),
    users: structuredClone(SEED_USERS),
    auditLog: structuredClone(SEED_AUDIT_LOG),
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

  if (!Array.isArray(merged.accounts) || !merged.accounts.length) {
    merged.accounts = hydrateSeedAccounts();
    changed = true;
  }

  if (!merged.userData || typeof merged.userData !== 'object') {
    merged.userData = {};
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
    if ((merged.schemaVersion || 1) < 4 && seed) {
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
    // Đảm bảo bản v5 trở lên: người chưa đăng nhập thật luôn về trạng thái Khách
    if (!merged.currentUserId) {
      merged.currentRole = 'guest';
      merged.currentUserName = 'Khách';
      merged.vipExpiresAt = null;
      merged.ownerUpgraded = false;
      merged.history = [];
      merged.favorites = [];
    }
    if (!Array.isArray(merged.reviews)) merged.reviews = [];
    if ((merged.schemaVersion || 1) < 6) {
      const revIds = new Set(merged.reviews.map((r) => r.id));
      SEED_REVIEWS.forEach((sr) => {
        if (!revIds.has(sr.id)) merged.reviews.push(structuredClone(sr));
      });
    }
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
    saveActiveUserPersonalData(state);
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

export function getCurrentAccount() {
  if (!state.currentUserId) return null;
  return (state.accounts || []).find((a) => a.id === state.currentUserId) || null;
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
  state.schemaVersion = 3;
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
