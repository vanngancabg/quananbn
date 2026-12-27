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
      email: u?.email || null,
      emailVerified: u?.emailVerified ?? null,
      isAnonymous: u?.isAnonymous ?? null,
      tenantId: u?.tenantId || null,
      providerInfo: (u?.providerData || []).map((p) => ({
        providerId: p.providerId,
        email: p.email,
      })),
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  return new Error(JSON.stringify(errInfo));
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
  // Firebase Auth pre-authorizes `localhost`, not `127.0.0.1`.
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
            ? 'Tên miền này chưa được phép đăng nhập Google. Vui lòng thử trên https://vanngancabg.github.io/quananbn/.'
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

function sanitizePhotoUrl(url = '') {
  const s = String(url || '').trim();
  if (!s || s.length > 500) return '';
  return /^https?:\/\//i.test(s) ? s : '';
}

export async function syncFirebaseUserProfile(user) {
  if (!user) return null;
  const userRef = doc(db, 'users', user.uid);
  const path = `users/${user.uid}`;
  const admin = isFirebaseAdminUser(user);
  const displayName = String(user.displayName || 'Thành viên').trim().slice(0, 80);
  const photoURL = sanitizePhotoUrl(user.photoURL);

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      const role = admin ? 'admin' : 'member';
      await setDoc(userRef, {
        uid: user.uid,
        displayName,
        photoURL,
        role,
        createdAt: serverTimestamp(),
      });
      return { uid: user.uid, displayName, photoURL, role };
    }
    const existing = snap.data() || {};
    const role = admin ? 'admin' : (existing.role || 'member');
    return {
      uid: user.uid,
      displayName: existing.displayName || displayName,
      photoURL: existing.photoURL || photoURL,
      role,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
    return {
      uid: user.uid,
      displayName,
      photoURL,
      role: admin ? 'admin' : 'member',
    };
  }
}

function mapReviewDoc(d) {
  const data = d.data() || {};
  const createdMs = data.createdAt?.toMillis
    ? data.createdAt.toMillis()
    : Number(data.createdAt) || Date.now();
  const updatedMs = data.updatedAt?.toMillis
    ? data.updatedAt.toMillis()
    : data.updatedAt
      ? Number(data.updatedAt) || null
      : null;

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
    at: createdMs,
    updatedAt: updatedMs,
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
      const list = snap.docs.map(mapReviewDoc);
      onUpdate(list);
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
  authorRole = 'member',
}) {
  const user = auth.currentUser;
  if (!user) throw new Error('Vui lòng đăng nhập bằng Google để gửi bình luận.');
  const cleanRole = isFirebaseAdminUser(user) ? 'admin' : 'member';
  const payload = {
    placeId: String(placeId || '').slice(0, 80),
    placeName: String(placeName || '').slice(0, 160),
    userId: user.uid,
    authorName: String(user.displayName || 'Thành viên').trim().slice(0, 80),
    authorPhoto: sanitizePhotoUrl(user.photoURL),
    authorRole: cleanRole || authorRole,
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
  const path = `reviews/${reviewId}`;
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      rating: Math.max(0, Math.min(5, Math.round(Number(rating) || 0))),
      comment: String(comment || '').trim().slice(0, 400),
      willReturn: ['yes', 'maybe', 'no'].includes(willReturn) ? willReturn : '',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    throw handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteCloudReview(reviewId) {
  const user = auth.currentUser;
  if (!user) throw new Error('Vui lòng đăng nhập bằng Google để xóa bình luận.');
  const path = `reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (err) {
    throw handleFirestoreError(err, OperationType.DELETE, path);
  }
}
