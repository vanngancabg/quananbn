import {
  getState,
  updateState,
  addAudit,
  saveActiveUserPersonalData,
  loadUserPersonalData,
} from '../services/store.js';

/**
 * Mô-đun xác thực tài khoản (Đăng ký, Đăng nhập, Đăng xuất, Hồ sơ, Đổi mật khẩu).
 * Bản xem trước xử lý cục bộ trên trình duyệt và băm mật khẩu bằng SHA-256 (Web Crypto).
 * Khi kết nối backend thật (Firebase Auth / Supabase Auth), chỉ cần thay thế logic trong file này.
 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^(?:0|\+84)[35789]\d{8}$/;

export function normalizeIdentifier(raw = '') {
  return String(raw).trim().toLowerCase().replace(/\s+/g, '');
}

export function validateIdentifier(raw) {
  const id = normalizeIdentifier(raw);
  if (!id) return { ok: false, error: 'Vui lòng nhập Email hoặc Số điện thoại.' };
  if (EMAIL_RE.test(id)) return { ok: true, kind: 'email', value: id };
  const phoneClean = id.replace(/^\+84/, '0');
  if (PHONE_RE.test(phoneClean)) return { ok: true, kind: 'phone', value: phoneClean };
  return { ok: false, error: 'Email hoặc Số điện thoại Việt Nam chưa đúng định dạng.' };
}

export async function hashPassword(password, salt) {
  const input = `${salt}:${password}`;
  if (globalThis.crypto?.subtle) {
    const data = new TextEncoder().encode(input);
    const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback nhẹ nếu trình duyệt không có crypto.subtle
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 'fb-' + (h >>> 0).toString(16);
}

function makeSalt() {
  return 'aghn-' + Math.random().toString(36).slice(2, 10);
}

function applySession(st, account) {
  st.currentUserId = account.id;
  st.currentRole = account.role;
  st.currentUserName = account.name;
  st.vipExpiresAt = account.vipExpiresAt || null;
  st.ownerUpgraded = Boolean(account.ownerUpgraded);
  loadUserPersonalData(st, account.id);
}

export async function registerAccount({ name, identifier, password, confirmPassword }) {
  const cleanName = String(name || '').trim();
  if (cleanName.length < 2) {
    throw new Error('Họ tên hiển thị cần ít nhất 2 ký tự.');
  }
  const idCheck = validateIdentifier(identifier);
  if (!idCheck.ok) {
    throw new Error(idCheck.error);
  }
  if (!password || password.length < 6) {
    throw new Error('Mật khẩu cần ít nhất 6 ký tự.');
  }
  if (password !== confirmPassword) {
    throw new Error('Mật khẩu nhập lại không khớp.');
  }

  const s = getState();
  const exists = (s.accounts || []).some(
    (a) =>
      normalizeIdentifier(a.email) === idCheck.value ||
      normalizeIdentifier(a.phone) === idCheck.value
  );
  if (exists) {
    throw new Error('Email hoặc Số điện thoại này đã được đăng ký.');
  }

  const salt = makeSalt();
  const passwordHash = await hashPassword(password, salt);
  const newAccount = {
    id: 'u-' + Date.now(),
    name: cleanName,
    email: idCheck.kind === 'email' ? idCheck.value : '',
    phone: idCheck.kind === 'phone' ? idCheck.value : '',
    role: 'member',
    salt,
    passwordHash,
    vipExpiresAt: null,
    ownerUpgraded: false,
    favoriteNote: '',
    contributions: 0,
    createdAt: Date.now(),
    isDemo: false,
  };

  updateState((st) => {
    saveActiveUserPersonalData(st);
    st.accounts.push(newAccount);
    st.users.push({
      id: newAccount.id,
      name: newAccount.name,
      email: newAccount.email || newAccount.phone,
      role: newAccount.role,
      contributions: 0,
    });
    applySession(st, newAccount);
    addAudit(`Tài khoản mới đăng ký: ${newAccount.name}`, newAccount.name);
  });

  return newAccount;
}

export async function loginAccount({ identifier, password }) {
  const idCheck = validateIdentifier(identifier);
  if (!idCheck.ok) {
    throw new Error(idCheck.error);
  }
  if (!password) {
    throw new Error('Vui lòng nhập mật khẩu.');
  }

  const s = getState();
  const account = (s.accounts || []).find(
    (a) =>
      normalizeIdentifier(a.email) === idCheck.value ||
      normalizeIdentifier(a.phone) === idCheck.value
  );
  if (!account) {
    throw new Error('Không tìm thấy tài khoản với Email / SĐT này.');
  }

  const candidateHash = await hashPassword(password, account.salt);
  if (candidateHash !== account.passwordHash) {
    throw new Error('Mật khẩu chưa chính xác. Bạn thử kiểm tra lại nhé.');
  }

  updateState((st) => {
    saveActiveUserPersonalData(st);
    applySession(st, account);
  });

  return account;
}

export function loginAsDemoAccount(accountId) {
  const s = getState();
  const account = (s.accounts || []).find((a) => a.id === accountId);
  if (!account) throw new Error('Không tìm thấy tài khoản mẫu.');
  updateState((st) => {
    saveActiveUserPersonalData(st);
    applySession(st, account);
  });
  return account;
}

export function logoutAccount() {
  updateState((st) => {
    saveActiveUserPersonalData(st);
    st.currentUserId = null;
    st.currentRole = 'guest';
    st.currentUserName = 'Khách';
    st.vipExpiresAt = null;
    st.ownerUpgraded = false;
    st.history = [];
    st.favorites = [];
  });
}

export function updateAccountProfile({ name, phone, favoriteNote }) {
  const cleanName = String(name || '').trim();
  if (cleanName.length < 2) {
    throw new Error('Tên hiển thị cần ít nhất 2 ký tự.');
  }
  const cleanPhone = String(phone || '').trim().replace(/\s+/g, '').replace(/^\+84/, '0');
  if (cleanPhone && !PHONE_RE.test(cleanPhone)) {
    throw new Error('Số điện thoại chưa đúng định dạng Việt Nam.');
  }

  updateState((st) => {
    const acc = st.accounts.find((a) => a.id === st.currentUserId);
    if (!acc) throw new Error('Vui lòng đăng nhập để sửa hồ sơ.');
    acc.name = cleanName;
    acc.phone = cleanPhone;
    acc.favoriteNote = String(favoriteNote || '').trim();
    st.currentUserName = cleanName;

    const uRow = st.users.find((u) => u.id === acc.id);
    if (uRow) {
      uRow.name = cleanName;
      if (!uRow.email && cleanPhone) uRow.email = cleanPhone;
    }
    addAudit(`Cập nhật hồ sơ cá nhân: ${cleanName}`, cleanName);
  });
}

export async function changeAccountPassword({ currentPassword, newPassword, confirmPassword }) {
  const s = getState();
  const acc = s.accounts.find((a) => a.id === s.currentUserId);
  if (!acc) throw new Error('Bạn chưa đăng nhập.');

  const curHash = await hashPassword(currentPassword || '', acc.salt);
  if (curHash !== acc.passwordHash) {
    throw new Error('Mật khẩu hiện tại không đúng.');
  }
  if (!newPassword || newPassword.length < 6) {
    throw new Error('Mật khẩu mới cần ít nhất 6 ký tự.');
  }
  if (newPassword !== confirmPassword) {
    throw new Error('Mật khẩu mới nhập lại không khớp.');
  }

  const newSalt = makeSalt();
  const newHash = await hashPassword(newPassword, newSalt);
  updateState((st) => {
    const target = st.accounts.find((a) => a.id === st.currentUserId);
    if (target) {
      target.salt = newSalt;
      target.passwordHash = newHash;
    }
    addAudit('Đổi mật khẩu tài khoản');
  });
}

export async function resetDemoPassword({ identifier, newPassword, confirmPassword }) {
  const idCheck = validateIdentifier(identifier);
  if (!idCheck.ok) throw new Error(idCheck.error);
  if (!newPassword || newPassword.length < 6) {
    throw new Error('Mật khẩu mới cần ít nhất 6 ký tự.');
  }
  if (newPassword !== confirmPassword) {
    throw new Error('Mật khẩu nhập lại không khớp.');
  }

  const s = getState();
  const acc = s.accounts.find(
    (a) =>
      normalizeIdentifier(a.email) === idCheck.value ||
      normalizeIdentifier(a.phone) === idCheck.value
  );
  if (!acc) throw new Error('Không tìm thấy tài khoản khớp Email / SĐT này.');

  const newSalt = makeSalt();
  const newHash = await hashPassword(newPassword, newSalt);
  updateState((st) => {
    const target = st.accounts.find((a) => a.id === acc.id);
    if (target) {
      target.salt = newSalt;
      target.passwordHash = newHash;
    }
  });
  return acc;
}
