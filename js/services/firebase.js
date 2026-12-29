import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js';

export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDaF9ZgIJiIh-LBKfHUymt64zkWgcXDOSY',
  appId: '1:1087666383690:web:f2601a88eb4248475e6fb3',
  authDomain: 'an-gi-hom-nay-bg.firebaseapp.com',
  messagingSenderId: '1087666383690',
  projectId: 'an-gi-hom-nay-bg',
  projectNumber: '1087666383690',
  storageBucket: 'an-gi-hom-nay-bg.firebasestorage.app',
  version: '2',
  firestoreDatabaseId: '(default)',
};

export const ADMIN_EMAIL = 'vanngancabg@gmail.com';

const app = initializeApp(FIREBASE_CONFIG);
export const auth = getAuth(app);
export const db = getFirestore(app, FIREBASE_CONFIG.firestoreDatabaseId);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
};

export function handleFirestoreError(error, operationType, path) {
  const u = auth.currentUser;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid || null,
      emailVerified: u?.emailVerified ?? null,
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  return new Error(error instanceof Error ? error.message : String(error));
}

export function isFirebaseAdminUser(user = auth.currentUser) {
  return Boolean(
    user &&
      user.emailVerified &&
      String(user.email || '').toLowerCase() === ADMIN_EMAIL
  );
}

export function isFirebaseSignedIn() {
  return Boolean(auth.currentUser);
}

export function getFirebaseUser() {
  return auth.currentUser;
}

export function normalizeLocalhostUrl() {
  if (typeof window === 'undefined') return null;
  const u = new URL(window.location.href);
  if (u.hostname === '127.0.0.1') {
    u.hostname = 'localhost';
    return u.toString();
  }
  return u.toString();
}

export async function signInWithGoogle() {
  if (typeof window !== 'undefined' && window.location.hostname === '127.0.0.1') {
    const nextUrl = normalizeLocalhostUrl();
    if (nextUrl) window.location.replace(nextUrl);
    return null;
  }
  try {
    const cred = await signInWithPopup(auth, googleProvider);
    return cred.user;
  } catch (err) {
    const code = err?.code || '';
    const wrapped = new Error(
      code === 'auth/popup-blocked'
        ? 'Trình duyệt đang chặn cửa sổ đăng nhập Google. Hãy mở trang trong trình duyệt ngoài và thử lại.'
        : code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request'
          ? 'Bạn đã đóng cửa sổ đăng nhập Google trước khi hoàn tất.'
          : code === 'auth/unauthorized-domain'
            ? 'Tên miền này chưa được phép đăng nhập Google. Vui lòng thử trên https://bacninh.food/.'
            : err?.message || 'Không thể đăng nhập bằng Google lúc này.'
    );
    wrapped.code = code;
    wrapped.needsExternalBrowser =
      code === 'auth/popup-blocked' ||
      code === 'auth/unauthorized-domain' ||
      (typeof window !== 'undefined' && window.self !== window.top);
    throw wrapped;
  }
}

export async function signOutFirebase() {
  await signOut(auth);
}

export function watchFirebaseAuth(callback) {
  return onAuthStateChanged(auth, callback);
}

function sanitizeHttpsUrl(url = '', maxLen = 500) {
  const s = String(url || '').trim();
  if (!s || s.length > maxLen) return '';
  if (!/^https:\/\//i.test(s)) return '';
  return `https://${s.slice(8)}`;
}

function sanitizePlaceImage(val = '') {
  const s = String(val || '').trim();
  if (!s || s.length > 400000) return '';
  if (s.length <= 2000 && /^https:\/\//i.test(s)) {
    return `https://${s.slice(8)}`;
  }
  const dataMatch = s.match(/^(data:image\/(?:jpeg|jpg|webp);base64,)([A-Za-z0-9+/=]+)$/i);
  if (dataMatch) {
    return `${dataMatch[1].toLowerCase()}${dataMatch[2]}`;
  }
  return '';
}

function sanitizeLocation(loc = {}) {
  const out = {};
  const latRaw = loc?.lat;
  const lngRaw = loc?.lng;
  if (latRaw !== null && latRaw !== undefined && String(latRaw).trim() !== '' && Number.isFinite(Number(latRaw)) && Math.abs(Number(latRaw)) <= 90) {
    out.lat = Number(latRaw);
  }
  if (lngRaw !== null && lngRaw !== undefined && String(lngRaw).trim() !== '' && Number.isFinite(Number(lngRaw)) && Math.abs(Number(lngRaw)) <= 180) {
    out.lng = Number(lngRaw);
  }
  const url = sanitizeHttpsUrl(loc?.mapsUrl || '', 1000);
  if (url) out.mapsUrl = url;
  if (loc?.source) out.source = String(loc.source).slice(0, 40);
  return out;
}


function safeDisplayName(val) {
  return (String(val ?? '').trim() || 'Thành viên').slice(0, 80);
}

function toMs(ts) {
  if (ts?.toMillis) return ts.toMillis();
  const n = Number(ts);
  return Number.isFinite(n) && n > 0 ? n : Date.now();
}

/* ==================== USERS ==================== */
export async function syncFirebaseUserProfile(user) {
  if (!user) return null;
  const userRef = doc(db, 'users', user.uid);
  const path = `users/${user.uid}`;
  const admin = isFirebaseAdminUser(user);
  const displayName = safeDisplayName(user.displayName);
  const photoURL = sanitizeHttpsUrl(user.photoURL);

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      const role = admin ? 'admin' : 'member';
      await setDoc(userRef, {
        uid: user.uid,
        displayName,
        photoURL,
        role,
        ownerUpgraded: false,
        createdAt: serverTimestamp(),
      });
      return { uid: user.uid, displayName, photoURL, role, ownerUpgraded: false };
    }
    const existing = snap.data() || {};
    const role = admin ? 'admin' : (existing.role || 'member');
    return {
      uid: user.uid,
      displayName: existing.displayName || displayName,
      photoURL: existing.photoURL || photoURL,
      role,
      ownerUpgraded: Boolean(existing.ownerUpgraded),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
    return {
      uid: user.uid,
      displayName,
      photoURL,
      role: admin ? 'admin' : 'member',
      ownerUpgraded: false,
    };
  }
}

export async function updateCloudMyProfile({ displayName }) {
  const user = auth.currentUser;
  if (!user) throw new Error('Vui lòng đăng nhập bằng Google.');
  const cleanName = String(displayName || '').trim().slice(0, 80);
  if (cleanName.length < 2) throw new Error('Tên hiển thị cần ít nhất 2 ký tự.');
  try {
    await updateDoc(doc(db, 'users', user.uid), {
      displayName: cleanName,
      updatedAt: serverTimestamp(),
    });
    return cleanName;
  } catch (err) {
    throw handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
  }
}

export async function setCloudOwnerUpgraded(value = true) {
  const user = auth.currentUser;
  if (!user) throw new Error('Vui lòng đăng nhập bằng Google.');
  try {
    await updateDoc(doc(db, 'users', user.uid), {
      ownerUpgraded: Boolean(value),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    throw handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
  }
}

export function subscribeAllUsersForAdmin(onUpdate, onError) {
  const q = query(collection(db, 'users'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data() || {};
        return {
          id: d.id,
          uid: data.uid || d.id,
          name: data.displayName || 'Thành viên',
          photoURL: data.photoURL || '',
          role: data.role || 'member',
          ownerUpgraded: Boolean(data.ownerUpgraded),
          createdAt: toMs(data.createdAt),
        };
      });
      list.sort((a, b) => b.createdAt - a.createdAt);
      onUpdate(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'users');
      if (onError) onError(err);
    }
  );
}

export async function updateCloudUserRole(userId, newRole) {
  if (!['member', 'trusted', 'vip', 'owner', 'admin'].includes(newRole)) {
    throw new Error('Vai trò không hợp lệ.');
  }
  try {
    await updateDoc(doc(db, 'users', userId), {
      role: newRole,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    throw handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
  }
}

/* ==================== PLACES ==================== */
function clampHour(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(24, n));
}

function sanitizeTimeRanges(rawList, fallbackOpen, fallbackClose) {
  const list = Array.isArray(rawList) ? rawList : [];
  const clean = list
    .map((r) => ({
      openHour: clampHour(r?.openHour),
      closeHour: clampHour(r?.closeHour),
    }))
    .filter((r) => Number.isFinite(r.openHour) && Number.isFinite(r.closeHour))
    .slice(0, 6);
  if (clean.length) return clean;
  return [{ openHour: clampHour(fallbackOpen), closeHour: clampHour(fallbackClose) }];
}

const DEFAULT_OPEN_DAYS = [1, 2, 3, 4, 5, 6, 0];

function sanitizeOpenDays(rawList) {
  const list = Array.isArray(rawList) ? rawList : [];
  const seen = new Set();
  for (const item of list) {
    const n = Number(item);
    if (Number.isInteger(n) && n >= 0 && n <= 6) {
      seen.add(n);
    }
  }
  if (!seen.size) return [...DEFAULT_OPEN_DAYS];
  return DEFAULT_OPEN_DAYS.filter((d) => seen.has(d));
}

function mapPlaceDoc(d) {
  const data = d.data() || {};
  const coverImage = data.coverImage || '';
  const venueImage = data.venueImage || '';
  const venueImage2 = data.venueImage2 || '';
  const images = [coverImage, venueImage, venueImage2].filter(Boolean);
  const openHour = clampHour(data.openHour);
  const closeHour = clampHour(data.closeHour);
  const timeRanges = sanitizeTimeRanges(data.timeRanges, openHour, closeHour);
  const openDays = sanitizeOpenDays(data.openDays);
  return {
    id: d.id,
    name: data.name || '',
    areaId: data.areaId || 'bg-ward-bac-giang',
    venueType: data.venueType === 'drink' ? 'drink' : 'food',
    street: data.street || '',
    address: data.address || '',
    phone: data.phone || '',
    cuisine: data.cuisine || '',
    foodTypes: Array.isArray(data.foodTypes) ? data.foodTypes : [],
    slots: Array.isArray(data.slots) ? data.slots : ['sang'],
    openHour,
    closeHour,
    timeRanges,
    openDays,
    priceMin: Number(data.priceMin) || 0,
    priceMax: Number(data.priceMax) || 0,
    priceTier: ['low', 'mid', 'high'].includes(data.priceTier) ? data.priceTier : 'mid',
    distanceKm: Number(data.distanceKm) || 1,
    parking: data.parking || '',
    tags: Array.isArray(data.tags) ? data.tags : [],
    reason: data.reason || '',
    voucher: data.voucher || '',
    coverImage,
    venueImage,
    venueImage2,
    image: coverImage,
    images,
    location: data.location || {},
    verified: Boolean(data.verified),
    status: data.status === 'approved' ? 'approved' : 'pending',
    submittedBy: data.submittedBy || 'Cộng đồng',
    submittedByUid: data.submittedByUid || '',
    ownerUid: data.ownerUid || '',
    createdAt: toMs(data.createdAt),
    updatedAt: data.updatedAt ? toMs(data.updatedAt) : null,
    stats: { views: 0, goClicks: 0, returnYes: 0, returnMaybe: 0, returnNo: 0 },
    source: 'cloud',
  };
}

export function subscribeApprovedPlaces(onUpdate, onError) {
  const q = query(
    collection(db, 'places'),
    where('status', '==', 'approved'),
    limit(200)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map(mapPlaceDoc).sort((a, b) => b.createdAt - a.createdAt);
      onUpdate(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'places');
      if (onError) onError(err);
    }
  );
}

export function subscribeAllPlacesForAdmin(onUpdate, onError) {
  const q = query(collection(db, 'places'), limit(250));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map(mapPlaceDoc).sort((a, b) => b.createdAt - a.createdAt);
      onUpdate(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'places');
      if (onError) onError(err);
    }
  );
}

export function subscribeMySubmittedPlaces(uid, onUpdate, onError) {
  const q = query(
    collection(db, 'places'),
    where('submittedByUid', '==', uid),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map(mapPlaceDoc).sort((a, b) => b.createdAt - a.createdAt);
      onUpdate(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'places');
      if (onError) onError(err);
    }
  );
}

export async function createCloudPlace(input, { status = 'pending', submittedBy = 'Thành viên' } = {}) {
  const user = auth.currentUser;
  if (!user) throw new Error('Vui lòng đăng nhập bằng Google để đóng góp quán.');
  const coverImage = sanitizePlaceImage(input.coverImage);
  if (!coverImage) throw new Error('Ảnh bìa không hợp lệ hoặc quá dung lượng.');
  const venueImage = sanitizePlaceImage(input.venueImage || '');
  const venueImage2 = sanitizePlaceImage(input.venueImage2 || '');
  if (coverImage.length + venueImage.length + venueImage2.length > 920000) {
    throw new Error('Tổng dung lượng 3 ảnh quá lớn, vui lòng chọn ảnh nhẹ hơn hoặc bớt 1 ảnh.');
  }

  const firstOpen = clampHour(input.openHour);
  const firstClose = clampHour(input.closeHour);
  const timeRanges = sanitizeTimeRanges(input.timeRanges, firstOpen, firstClose);
  const openDays = sanitizeOpenDays(input.openDays);

  const payload = {
    name: String(input.name || '').trim().slice(0, 120),
    areaId: String(input.areaId || 'bg-ward-bac-giang').slice(0, 80),
    venueType: input.venueType === 'drink' ? 'drink' : 'food',
    street: String(input.street || '').trim().slice(0, 100),
    address: String(input.address || '').trim().slice(0, 250),
    phone: String(input.phone || '').trim().slice(0, 30),
    cuisine: String(input.cuisine || '').trim().slice(0, 160),
    foodTypes: (Array.isArray(input.foodTypes) ? input.foodTypes : []).slice(0, 15).map((x) => String(x).slice(0, 40)),
    slots: (Array.isArray(input.slots) ? input.slots : ['sang']).slice(0, 5),
    openHour: timeRanges[0].openHour,
    closeHour: timeRanges[0].closeHour,
    timeRanges,
    openDays,
    priceMin: Math.max(0, Math.min(10000000, Math.round(Number(input.priceMin) || 0))),
    priceMax: Math.max(
      Math.max(0, Math.min(10000000, Math.round(Number(input.priceMin) || 0))),
      Math.min(10000000, Math.round(Number(input.priceMax) || 0))
    ),
    priceTier: ['low', 'mid', 'high'].includes(input.priceTier) ? input.priceTier : 'mid',
    distanceKm: Math.max(0, Math.min(100, Number.isFinite(Number(input.distanceKm)) ? Number(input.distanceKm) : 1)),
    parking: String(input.parking || '').trim().slice(0, 120),
    tags: (Array.isArray(input.tags) ? input.tags : []).slice(0, 15).map((x) => String(x).slice(0, 40)),
    reason: String(input.reason || '').trim().slice(0, 500),
    voucher: String(input.voucher || '').trim().slice(0, 200),
    coverImage,
    venueImage,
    venueImage2,
    location: sanitizeLocation(input.location || {}),
    verified: isFirebaseAdminUser(user) ? Boolean(input.verified) : false,
    status: status === 'approved' ? 'approved' : 'pending',
    submittedBy: safeDisplayName(submittedBy || user.displayName),
    submittedByUid: user.uid,
    ownerUid: isFirebaseAdminUser(user) ? String(input.ownerUid || '').slice(0, 128) : '',
    createdAt: serverTimestamp(),
  };

  try {
    const ref = await addDoc(collection(db, 'places'), payload);
    return ref.id;
  } catch (err) {
    let tokenDiag = {};
    try {
      const tr = await user.getIdTokenResult();
      tokenDiag = {
        emailMatchesAdmin: tr.claims?.email === ADMIN_EMAIL,
        tokenEmailVerified: Boolean(tr.claims?.email_verified),
      };
    } catch {}
    console.error('Place Create Diag:', JSON.stringify({
      code: err?.code || '',
      tokenDiag,
      isAdminClient: isFirebaseAdminUser(user),
      nameLen: payload.name.length,
      areaId: payload.areaId,
      venueType: payload.venueType,
      streetLen: payload.street.length,
      addressLen: payload.address.length,
      phoneLen: payload.phone.length,
      cuisineLen: payload.cuisine.length,
      foodTypesCount: payload.foodTypes.length,
      slots: payload.slots,
      openHour: payload.openHour,
      closeHour: payload.closeHour,
      timeRanges: payload.timeRanges,
      openDays: payload.openDays,
      openDaysTypes: payload.openDays.map((x) => `${typeof x}:${Number.isInteger(x)}`),
      priceMin: payload.priceMin,
      priceMax: payload.priceMax,
      priceTier: payload.priceTier,
      distanceKm: payload.distanceKm,
      parkingLen: payload.parking.length,
      tagsCount: payload.tags.length,
      reasonLen: payload.reason.length,
      voucherLen: payload.voucher.length,
      coverLen: payload.coverImage.length,
      coverPrefix: payload.coverImage.slice(0, 24),
      venue1Len: payload.venueImage.length,
      venue1Prefix: payload.venueImage.slice(0, 24),
      venue2Len: payload.venueImage2.length,
      venue2Prefix: payload.venueImage2.slice(0, 24),
      totalImgLen: payload.coverImage.length + payload.venueImage.length + payload.venueImage2.length,
      locationKeys: Object.keys(payload.location || {}),
      locationLat: payload.location?.lat ?? null,
      locationLng: payload.location?.lng ?? null,
      mapsUrlLen: (payload.location?.mapsUrl || '').length,
      mapsUrlPrefix: (payload.location?.mapsUrl || '').slice(0, 12),
      locationSource: payload.location?.source || '',
      verified: payload.verified,
      status: payload.status,
      submittedByLen: payload.submittedBy.length,
      uidMatch: payload.submittedByUid === user.uid,
      ownerUidLen: payload.ownerUid.length,
    }));
    throw handleFirestoreError(err, OperationType.CREATE, 'places');
  }
}

export async function updateCloudPlace(placeId, updates) {
  const user = auth.currentUser;
  if (!user) throw new Error('Vui lòng đăng nhập bằng Google.');
  const allowed = {};
  if ('name' in updates) allowed.name = String(updates.name || '').trim().slice(0, 120);
  if ('street' in updates) allowed.street = String(updates.street || '').trim().slice(0, 100);
  if ('address' in updates) allowed.address = String(updates.address || '').trim().slice(0, 250);
  if ('phone' in updates) allowed.phone = String(updates.phone || '').trim().slice(0, 30);
  if ('cuisine' in updates) allowed.cuisine = String(updates.cuisine || '').trim().slice(0, 160);
  if ('foodTypes' in updates) allowed.foodTypes = (Array.isArray(updates.foodTypes) ? updates.foodTypes : []).slice(0, 15).map((x) => String(x).slice(0, 40));
  if ('slots' in updates) allowed.slots = (Array.isArray(updates.slots) ? updates.slots : []).filter((x) => ['sang', 'trua', 'chieu', 'toi', 'dem'].includes(x)).slice(0, 5);
  if ('timeRanges' in updates && Array.isArray(updates.timeRanges) && updates.timeRanges.length) {
    const ranges = sanitizeTimeRanges(updates.timeRanges, updates.openHour, updates.closeHour);
    allowed.timeRanges = ranges;
    allowed.openHour = ranges[0].openHour;
    allowed.closeHour = ranges[0].closeHour;
  } else {
    if ('openHour' in updates) allowed.openHour = clampHour(updates.openHour);
    if ('closeHour' in updates) allowed.closeHour = clampHour(updates.closeHour);
  }
  if ('openDays' in updates && Array.isArray(updates.openDays) && updates.openDays.length) {
    allowed.openDays = sanitizeOpenDays(updates.openDays);
  }
  if ('parking' in updates) allowed.parking = String(updates.parking || '').trim().slice(0, 120);
  if ('tags' in updates) allowed.tags = (Array.isArray(updates.tags) ? updates.tags : []).slice(0, 15).map((x) => String(x).slice(0, 40));
  if ('reason' in updates) allowed.reason = String(updates.reason || '').trim().slice(0, 500);
  if ('voucher' in updates) allowed.voucher = String(updates.voucher || '').trim().slice(0, 200);
  if (isFirebaseAdminUser(user)) {
    if ('status' in updates) allowed.status = updates.status === 'approved' ? 'approved' : 'pending';
    if ('verified' in updates) allowed.verified = Boolean(updates.verified);
    if ('ownerUid' in updates) allowed.ownerUid = String(updates.ownerUid || '').slice(0, 128);
  }
  allowed.updatedAt = serverTimestamp();

  try {
    await updateDoc(doc(db, 'places', placeId), allowed);
  } catch (err) {
    throw handleFirestoreError(err, OperationType.UPDATE, `places/${placeId}`);
  }
}

export async function approveCloudPlace(placeId, { verified = true } = {}) {
  return updateCloudPlace(placeId, { status: 'approved', verified });
}

export async function deleteCloudPlace(placeId) {
  const user = auth.currentUser;
  if (!user) throw new Error('Vui lòng đăng nhập bằng Google.');
  try {
    await deleteDoc(doc(db, 'places', placeId));
  } catch (err) {
    throw handleFirestoreError(err, OperationType.DELETE, `places/${placeId}`);
  }
}

/* ==================== REVIEWS ==================== */
function mapReviewDoc(d) {
  const data = d.data() || {};
  return {
    id: d.id,
    placeId: data.placeId || '',
    placeName: data.placeName || '',
    userId: data.userId || '',
    by: data.authorName || 'Thành viên',
    authorPhoto: data.authorPhoto || '',
    userRole: data.authorRole || 'member',
    rating: Number(data.rating) || 0,
    comment: data.comment || '',
    note: data.comment || '',
    willReturn: data.willReturn || '',
    priceFeel: data.priceFeel || '',
    parkingFeel: data.parkingFeel || '',
    at: toMs(data.createdAt),
    updatedAt: data.updatedAt ? toMs(data.updatedAt) : null,
    source: 'cloud',
  };
}

export function subscribeAllReviews(onUpdate, onError) {
  const q = query(
    collection(db, 'reviews'),
    orderBy('createdAt', 'desc'),
    limit(200)
  );
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(snap.docs.map(mapReviewDoc));
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'reviews');
      if (onError) onError(err);
    }
  );
}

export async function createCloudReview({
  placeId,
  placeName,
  rating = 5,
  comment = '',
  willReturn = '',
  priceFeel = '',
  parkingFeel = '',
}) {
  const user = auth.currentUser;
  if (!user) throw new Error('Vui lòng đăng nhập bằng Google để gửi bình luận.');
  const payload = {
    placeId: String(placeId || '').slice(0, 80),
    placeName: String(placeName || '').slice(0, 160),
    userId: user.uid,
    authorName: safeDisplayName(user.displayName),
    authorPhoto: sanitizeHttpsUrl(user.photoURL),
    authorRole: isFirebaseAdminUser(user) ? 'admin' : 'member',
    rating: Math.max(0, Math.min(5, Math.round(Number(rating) || 0))),
    comment: String(comment || '').trim().slice(0, 400),
    willReturn: ['yes', 'maybe', 'no'].includes(willReturn) ? willReturn : '',
    priceFeel: ['dung-gia', 'hoi-re', 'tang-gia'].includes(priceFeel) ? priceFeel : '',
    parkingFeel: ['de-do', 'hoi-chat', 'dong-gio-cao'].includes(parkingFeel) ? parkingFeel : '',
    createdAt: serverTimestamp(),
  };
  try {
    const ref = await addDoc(collection(db, 'reviews'), payload);
    return ref.id;
  } catch (err) {
    throw handleFirestoreError(err, OperationType.CREATE, 'reviews');
  }
}

export async function updateCloudReview(reviewId, { rating, comment, willReturn }) {
  const user = auth.currentUser;
  if (!user) throw new Error('Vui lòng đăng nhập bằng Google để sửa bình luận.');
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      rating: Math.max(0, Math.min(5, Math.round(Number(rating) || 0))),
      comment: String(comment || '').trim().slice(0, 400),
      willReturn: ['yes', 'maybe', 'no'].includes(willReturn) ? willReturn : '',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    throw handleFirestoreError(err, OperationType.UPDATE, `reviews/${reviewId}`);
  }
}

export async function deleteCloudReview(reviewId) {
  const user = auth.currentUser;
  if (!user) throw new Error('Vui lòng đăng nhập bằng Google để xóa bình luận.');
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (err) {
    throw handleFirestoreError(err, OperationType.DELETE, `reviews/${reviewId}`);
  }
}

/* ==================== REPORTS & AREA REQUESTS ==================== */
export async function createCloudReport({ placeId, placeName, type, note }) {
  const user = auth.currentUser;
  if (!user) throw new Error('Vui lòng đăng nhập bằng Google để báo sai thông tin.');
  try {
    await addDoc(collection(db, 'reports'), {
      placeId: String(placeId || '').slice(0, 80),
      placeName: String(placeName || '').slice(0, 120),
      type: String(type || '').slice(0, 100),
      note: String(note || '').trim().slice(0, 500),
      userId: user.uid,
      by: safeDisplayName(user.displayName),
      status: 'open',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    throw handleFirestoreError(err, OperationType.CREATE, 'reports');
  }
}

export function subscribeReportsForAdmin(onUpdate, onError) {
  const q = query(collection(db, 'reports'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data() || {};
          return { id: d.id, ...data, createdAt: toMs(data.createdAt) };
        })
        .sort((a, b) => b.createdAt - a.createdAt);
      onUpdate(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'reports');
      if (onError) onError(err);
    }
  );
}

export async function resolveCloudReport(reportId) {
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status: 'resolved',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    throw handleFirestoreError(err, OperationType.UPDATE, `reports/${reportId}`);
  }
}

export async function createCloudAreaRequest(area) {
  const user = auth.currentUser;
  if (!user) throw new Error('Vui lòng đăng nhập bằng Google để đề xuất khu vực.');
  try {
    await addDoc(collection(db, 'areaRequests'), {
      area: String(area || '').trim().slice(0, 160),
      userId: user.uid,
      by: safeDisplayName(user.displayName),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    throw handleFirestoreError(err, OperationType.CREATE, 'areaRequests');
  }
}

export function subscribeAreaRequestsForAdmin(onUpdate, onError) {
  const q = query(collection(db, 'areaRequests'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data() || {};
          return { id: d.id, ...data, createdAt: toMs(data.createdAt) };
        })
        .sort((a, b) => b.createdAt - a.createdAt);
      onUpdate(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'areaRequests');
      if (onError) onError(err);
    }
  );
}

/* ==================== FEEDBACKS ==================== */
export async function createCloudFeedback({ topic, message }) {
  const user = auth.currentUser;
  if (!user) throw new Error('Vui lòng đăng nhập bằng Google để gửi góp ý.');
  const allowedTopics = ['feature', 'bug', 'owner', 'copyright', 'other'];
  const cleanTopic = allowedTopics.includes(topic) ? topic : 'feature';
  const cleanMessage = String(message || '').trim().slice(0, 1000);
  if (cleanMessage.length < 5) {
    throw new Error('Vui lòng nhập nội dung góp ý tối thiểu 5 ký tự.');
  }
  try {
    await addDoc(collection(db, 'feedbacks'), {
      topic: cleanTopic,
      message: cleanMessage,
      userId: user.uid,
      authorName: safeDisplayName(user.displayName),
      status: 'open',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    throw handleFirestoreError(err, OperationType.CREATE, 'feedbacks');
  }
}

export function subscribeFeedbacksForAdmin(onUpdate, onError) {
  const q = query(collection(db, 'feedbacks'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data() || {};
          return { id: d.id, ...data, createdAt: toMs(data.createdAt) };
        })
        .sort((a, b) => b.createdAt - a.createdAt);
      onUpdate(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'feedbacks');
      if (onError) onError(err);
    }
  );
}

export async function resolveCloudFeedback(feedbackId) {
  try {
    await updateDoc(doc(db, 'feedbacks', feedbackId), {
      status: 'resolved',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    throw handleFirestoreError(err, OperationType.UPDATE, `feedbacks/${feedbackId}`);
  }
}

export async function deleteCloudFeedback(feedbackId) {
  try {
    await deleteDoc(doc(db, 'feedbacks', feedbackId));
  } catch (err) {
    throw handleFirestoreError(err, OperationType.DELETE, `feedbacks/${feedbackId}`);
  }
}

function sanitizeZaloUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  return /^https:\/\/zalo\.me\/[A-Za-z0-9._-]{3,80}$/.test(s) ? s : '';
}

/* ==================== APP CONFIG ==================== */
export function subscribeAppConfig(onUpdate) {
  return onSnapshot(
    doc(db, 'config', 'app'),
    (snap) => {
      if (snap.exists()) onUpdate(snap.data() || {});
    },
    () => {
      // Dùng cấu hình mặc định nếu chưa có doc config/app
    }
  );
}

export async function saveCloudAppConfig(cfg) {
  const user = auth.currentUser;
  if (!user || !isFirebaseAdminUser(user)) {
    throw new Error('Chỉ Admin mới có quyền lưu cấu hình hệ thống.');
  }
  const payload = {
    freeLaunchMode: Boolean(cfg.freeLaunchMode),
    antiRepeatDaysDefault: Math.max(1, Math.min(60, Math.round(Number(cfg.antiRepeatDaysDefault) || 7))),
    vipMonthlyPrice: Math.max(0, Math.min(5000000, Math.round(cfg.vipMonthlyPrice !== '' && cfg.vipMonthlyPrice !== null && cfg.vipMonthlyPrice !== undefined && Number.isFinite(Number(cfg.vipMonthlyPrice)) ? Number(cfg.vipMonthlyPrice) : 29000))),
    swipeMode: Boolean(cfg.swipeMode),
    coupleMatch: Boolean(cfg.coupleMatch),
    ownerPortal: Boolean(cfg.ownerPortal),
    customFoodTypes: Array.isArray(cfg.customFoodTypes) ? cfg.customFoodTypes.slice(0, 60) : [],
    updatedAt: serverTimestamp(),
  };
  if ('contactZaloUrl' in cfg) {
    const rawZalo = String(cfg.contactZaloUrl || '').trim();
    const cleanZalo = sanitizeZaloUrl(rawZalo);
    if (rawZalo && !cleanZalo) {
      throw new Error('Link Zalo không hợp lệ (cần đúng dạng https://zalo.me/...).');
    }
    payload.contactZaloUrl = cleanZalo;
  }
  try {
    await setDoc(doc(db, 'config', 'app'), payload, { merge: true });
  } catch (err) {
    throw handleFirestoreError(err, OperationType.WRITE, 'config/app');
  }
}
