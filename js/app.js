import {
  ALL_AREAS_ID,
  AREAS,
  VENUE_TYPES,
  MEAL_SLOTS,
  PARKING_OPTIONS,
  DELIVERY_MODES,
  DELIVERY_FILTERS,
  DELIVERY_ONLY_PARKING_LABEL,
  QUICK_TAGS,
  PRICE_TIERS,
  ROLE_DEFS,
  detectCurrentMealSlot,
  formatVND,
  getFoodTypeLabel,
  getVenueTypeLabel,
  normalizeDeliveryMode,
  getDeliveryModeMeta,
} from './config.js?v=20261230a';
import {
  getState,
  updateState,
  addAudit,
  isFreeLaunchMode,
  isVipActive,
  canPublishDirectly,
  getAntiRepeatDays,
  exportBackupJson,
  getAllFoodTypes,
  addCustomFoodType,
  sanitizeCustomFoodTypes,
  mergeCustomFoodTypes,
  hasUnsyncedCustomFoodTypes,
  getCurrentAccount,
  saveActiveUserPersonalData,
  loadUserPersonalData,
} from './services/store.js?v=20261230a';
import { clearLocalSession } from './modules/auth.js?v=20261230a';
import {
  ALL_OPEN_DAYS,
  MAX_OPEN_HOURS_RANGES,
  OPEN_DAY_OPTIONS,
  filterPlaces,
  formatHour,
  formatOpenDays,
  formatOpenDaysShort,
  formatOpenHours,
  formatPriceRange,
  getMapsUrl,
  getNextOpenLabel,
  getPlaceFreshStatus,
  getPlaceOpenDays,
  getPlaceReviewSummary,
  getPlaceTimeRanges,
  getReturnRate,
  isPlaceOpenNow,
  parseTimeToHour,
  inferMealSlotsFromRanges,
} from './modules/picker.js?v=20261230a';
import { MAX_PLACE_PHOTOS, compressImageFile } from './modules/image-upload.js?v=20261230a';
import {
  buildMapsExploreUrl,
  formatDistanceLabel,
  getCurrentGpsPosition,
  getPlaceDistanceKm,
  parseGoogleMapsInput,
} from './modules/location.js?v=20261230a';
import { LuckyWheel } from './modules/wheel.js?v=20261230a';
import { renderSwipeDeck } from './modules/swipe.js?v=20261230a';
import { renderCoupleMatch } from './modules/couple.js?v=20261230a';
import {
  isFirebaseSignedIn,
  isFirebaseAdminUser,
  getFirebaseUser,
  normalizeLocalhostUrl,
  signInWithGoogle,
  signOutFirebase,
  watchFirebaseAuth,
  syncFirebaseUserProfile,
  updateCloudMyProfile,
  setCloudOwnerUpgraded,
  subscribeAllUsersForAdmin,
  updateCloudUserRole,
  subscribeApprovedPlaces,
  subscribeAllPlacesForAdmin,
  subscribeMySubmittedPlaces,
  createCloudPlace,
  updateCloudPlace,
  approveCloudPlace,
  deleteCloudPlace,
  subscribeAllReviews,
  createCloudReview,
  updateCloudReview,
  deleteCloudReview,
  createCloudReport,
  subscribeReportsForAdmin,
  resolveCloudReport,
  createCloudAreaRequest,
  subscribeAreaRequestsForAdmin,
  createCloudFeedback,
  subscribeFeedbacksForAdmin,
  resolveCloudFeedback,
  deleteCloudFeedback,
  subscribeAppConfig,
  saveCloudAppConfig,
  saveCloudCustomFoodTypes,
} from './services/firebase.js?v=20261230a';

const GOOGLE_ICON_SVG = `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.2.8 3.9 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12z"/><path fill="#4285F4" d="M21.1 12.3c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.2 1-1 2.4-2.4 3.2l3.1 2.4c1.8-1.7 2.9-4.2 2.9-7.9z"/><path fill="#FBBC05" d="M6 12c0-.7.1-1.4.4-2.1L3.3 7.5C2.8 8.8 2.5 10.4 2.5 12s.3 3.2.8 4.5l3.1-2.4c-.3-.7-.4-1.4-.4-2.1z"/><path fill="#34A853" d="M12 21.5c2.6 0 4.8-.9 6.4-2.4l-3.1-2.4c-.9.6-2 1-3.3 1-2.5 0-4.7-1.7-5.5-4L3.3 16c1.6 3.2 4.9 5.5 8.7 5.5z"/></svg>`;

const ui = {
  view: 'pick',
  pickMode: 'list', // list | wheel | swipe | couple
  accountTab: 'history', // history | favorites | profile | owner | admin
  authError: '',
  authExternalUrl: '',
  cloudReviews: [],
  cloudUsers: [],
  cloudReports: [],
  cloudAreaRequests: [],
  cloudFeedbacks: [],
  cloudPlacesLoaded: false,
  cloudConfigLoaded: false,
  cloudConfigExists: false,
  lastRemoteCustomFoodTypes: [],
  lastCustomTypesSyncSig: '',
  cloudStatus: 'connecting', // connecting | live | offline
  openDetailPlaceId: null,
  foodTypeModalOpen: false,
  adminTab: 'pending', // pending | feedbacks | users | config
  moreFiltersOpen: false,
  wheelRerollsUsed: 0,
  wheelResult: null,
  wheelInstance: null,
  userLocation: null, // { lat, lng } — chỉ lưu tạm trên thiết bị, KHÔNG gửi lên server
  nearMeLoading: false,
  draftSubmit: {
    areaId: 'bg-ward-bac-giang',
    venueType: 'food',
    selectedFoodTypes: [],
    timeRanges: [{ openTime: '06:30', closeTime: '10:30' }],
    openDays: [...ALL_OPEN_DAYS],
    deliveryMode: 'none',
    coverImage: null, // { dataUrl, sizeKB, name } — bắt buộc, hiển thị làm ảnh bìa
    venueImage: null, // { dataUrl, sizeKB, name } — tùy chọn, ảnh quán 1
    venueImage2: null, // { dataUrl, sizeKB, name } — tùy chọn, ảnh quán 2
    locationInput: '',
    locationResult: null, // { valid, location?, error? }
    gpsLoading: false,
  },
  filters: {
    venueType: 'food', // food | drink
    slot: detectCurrentMealSlot(),
    foodTypes: [],
    deliveryFilter: 'all', // all | dine_in | has_delivery | delivery_only
    priceTier: 'all',
    street: 'all',
    tags: [],
    onlyOpen: false,
    freshMode: true,
    sortByNearest: false,
    customDays: null,
    search: '',
  },
  exploreFilters: {
    venueType: 'all',
    slot: 'all',
    foodType: 'all',
    deliveryFilter: 'all',
    street: 'all',
    search: '',
  },
};

const nowSlot = detectCurrentMealSlot();

function escapeHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getAllActiveStreets() {
  const seen = new Set();
  const out = [];
  for (const a of AREAS) {
    for (const st of a.streets || []) {
      if (!seen.has(st)) {
        seen.add(st);
        out.push(st);
      }
    }
  }
  return out;
}

function getCurrentArea() {
  const s = getState();
  if (!s.currentAreaId || s.currentAreaId === ALL_AREAS_ID) {
    return {
      id: ALL_AREAS_ID,
      province: 'Bắc Ninh',
      ward: 'Tất cả khu vực',
      status: 'active',
      streets: getAllActiveStreets(),
    };
  }
  return AREAS.find((a) => a.id === s.currentAreaId) || {
    id: ALL_AREAS_ID,
    province: 'Bắc Ninh',
    ward: 'Tất cả khu vực',
    status: 'active',
    streets: getAllActiveStreets(),
  };
}

function getAreaLabel(areaId) {
  return AREAS.find((a) => a.id === areaId)?.ward || '';
}

function getPlaceDistanceText(place) {
  if (!ui.userLocation) return '';
  const km = getPlaceDistanceKm(place, ui.userLocation);
  return formatDistanceLabel(km);
}

async function toggleNearMe() {
  if (ui.nearMeLoading) return;
  if (ui.filters.sortByNearest && ui.userLocation) {
    ui.filters.sortByNearest = false;
    showToast('Đã tắt sắp xếp gần tôi nhất.', 'info');
    renderActiveView();
    return;
  }
  if (ui.userLocation) {
    ui.filters.sortByNearest = true;
    showToast('Đang ưu tiên quán gần vị trí của bạn nhất!', 'success');
    renderActiveView();
    return;
  }
  ui.nearMeLoading = true;
  renderActiveView();
  try {
    const pos = await getCurrentGpsPosition({ context: 'nearme' });
    ui.userLocation = { lat: pos.lat, lng: pos.lng };
    ui.filters.sortByNearest = true;
    showToast('Đã bật tìm quán gần bạn nhất! Tọa độ chỉ giữ tạm trên máy của bạn.', 'success');
  } catch (err) {
    showToast(err?.message || 'Không lấy được vị trí GPS lúc này.', 'warn');
  } finally {
    ui.nearMeLoading = false;
    renderActiveView();
  }
}

function inferStreetFromAddress(address, area) {
  const low = String(address || '').toLowerCase();
  const matched = (area?.streets || []).find((st) => low.includes(st.toLowerCase()));
  return matched || 'Khác';
}

function showToast(message, type = 'default') {
  const box = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  box.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    setTimeout(() => el.remove(), 220);
  }, 2600);
}

function openModal(html) {
  const backdrop = document.getElementById('modal-backdrop');
  const sheet = document.getElementById('modal-sheet');
  sheet.innerHTML = html;
  backdrop.classList.add('open');
  backdrop.setAttribute('aria-hidden', 'false');
  sheet.querySelectorAll('[data-close-modal]').forEach((b) => {
    b.addEventListener('click', closeModal);
  });
}

function closeModal() {
  ui.openDetailPlaceId = null;
  ui.foodTypeModalOpen = false;
  const backdrop = document.getElementById('modal-backdrop');
  backdrop.classList.remove('open');
  backdrop.setAttribute('aria-hidden', 'true');
}

function getMergedReviews() {
  const local = (getState().reviews || []).filter((r) => r.source !== 'cloud');
  return [...ui.cloudReviews, ...local];
}

function getFirebaseReturnStats(place) {
  const s = place.stats || {};
  const cloudForPlace = ui.cloudReviews.filter((r) => r.placeId === place.id);
  const cYes = cloudForPlace.filter((r) => r.willReturn === 'yes').length;
  const cMaybe = cloudForPlace.filter((r) => r.willReturn === 'maybe').length;
  const cNo = cloudForPlace.filter((r) => r.willReturn === 'no').length;
  return getReturnRate({
    stats: {
      returnYes: (s.returnYes || 0) + cYes,
      returnMaybe: (s.returnMaybe || 0) + cMaybe,
      returnNo: (s.returnNo || 0) + cNo,
    },
  });
}

function getFilteredForPick() {
  const s = getState();
  const days = getAntiRepeatDays(ui.filters.customDays);
  return filterPlaces(
    s.places,
    {
      areaId: s.currentAreaId,
      venueType: ui.filters.venueType,
      slot: ui.filters.slot,
      foodTypes: ui.filters.foodTypes,
      deliveryFilter: ui.filters.deliveryFilter,
      priceTier: ui.filters.priceTier,
      street: ui.filters.street,
      tags: ui.filters.tags,
      onlyOpen: ui.filters.onlyOpen,
      freshMode: ui.filters.freshMode,
      userLocation: ui.userLocation,
      sortByNearest: ui.filters.sortByNearest,
    },
    days,
    s.customFoodTypes
  ).map((p) => {
    const label = getPlaceDistanceText(p);
    return label ? { ...p, _distanceLabel: label } : p;
  });
}

function choosePlace(place) {
  updateState((s) => {
    const target = s.places.find((p) => p.id === place.id);
    if (target) target.stats.goClicks = (target.stats.goClicks || 0) + 1;
    if (s.currentRole !== 'guest') {
      s.history.unshift({
        placeId: place.id,
        ateAt: Date.now(),
        note: `Chốt đi lúc ${formatHour(new Date().getHours() + new Date().getMinutes() / 60)}`,
      });
    }
  });
  const galleryItems = getPlaceGalleryItems(place);
  const galleryClass = galleryItems.length >= 3 ? 'cols-3' : galleryItems.length === 2 ? 'cols-2' : '';
  const hasExactPin = Boolean(place.location?.mapsUrl || Number.isFinite(place.location?.lat));
  const deliveryMeta = getDeliveryModeMeta(place.deliveryMode);
  const isDeliveryOnlyPlace = deliveryMeta.id === 'delivery_only';
  showToast(`Đã chốt "${place.name}"!`, 'success');
  openModal(`
    <div class="modal-head">
      <div>
        <span class="badge ${isDeliveryOnlyPlace ? 'badge-gold' : 'badge-fresh'}" style="margin-bottom:6px">${isDeliveryOnlyPlace ? 'Chỉ bán ship!' : 'Chốt đi thôi!'}</span>
        <h3 class="modal-title">${escapeHtml(place.name)}</h3>
      </div>
      <button class="modal-close" type="button" data-close-modal aria-label="Đóng">✕</button>
    </div>
    <div class="modal-gallery ${galleryClass}">
      ${galleryItems
        .map(
          (item) => `
        <div class="gallery-item">
          <img src="${item.src}" alt="${escapeHtml(place.name)} - ${item.label}">
          <span class="gallery-caption">${item.label}</span>
        </div>`
        )
        .join('')}
    </div>
    <p style="font-size:14px;color:var(--ink-secondary);margin-bottom:12px">
      ${isDeliveryOnlyPlace ? 'Khu vực giao: ' : ''}${escapeHtml(place.address)} · <strong class="tabular">${formatPriceRange(place)}</strong>${getPlaceDistanceText(place) ? ` · Cách bạn <strong class="tabular">${escapeHtml(getPlaceDistanceText(place))}</strong>` : ''}
      ${hasExactPin ? ' <span class="badge badge-fresh" style="margin-left:4px">Vị trí chính xác</span>' : ''}
    </p>
    <div class="place-reason" style="margin-bottom:14px">${escapeHtml(place.reason)}</div>
    <p style="font-size:13px;color:var(--ink-secondary);margin-bottom:14px">
      Giao hàng: <strong>${escapeHtml(deliveryMeta.detailLabel)}</strong>${isDeliveryOnlyPlace ? '' : ` · Gửi xe: <strong>${escapeHtml(place.parking)}</strong>`} · Giờ bán: <strong class="tabular">${escapeHtml(formatOpenHours(place))}</strong> (${escapeHtml(formatOpenDays(place))})${place.phone ? ` · SĐT: <strong class="tabular">${escapeHtml(place.phone)}</strong>` : ''}
    </p>
    ${place.voucher ? `<div class="place-voucher" style="margin-bottom:14px">Ưu đãi VIP: ${escapeHtml(place.voucher)}</div>` : ''}
    <div style="display:flex;flex-direction:column;gap:8px">
      ${isDeliveryOnlyPlace && place.phone
        ? `<a class="btn btn-primary btn-block" href="tel:${escapeHtml(String(place.phone).replace(/[^\d+]/g, ''))}">Gọi đặt ship (${escapeHtml(place.phone)})</a>
           <a class="btn btn-jade btn-block" href="${getMapsUrl(place)}" target="_blank" rel="noopener noreferrer">Xem khu vực bếp trên Google Maps</a>`
        : `<a class="btn btn-primary btn-block" href="${getMapsUrl(place)}" target="_blank" rel="noopener noreferrer">${hasExactPin ? (isDeliveryOnlyPlace ? 'Xem khu vực bếp trên Google Maps' : 'Mở Google Maps tới đúng vị trí ghim') : 'Mở Google Maps chỉ đường'}</a>
           ${place.phone ? `<a class="btn btn-jade btn-block" href="tel:${escapeHtml(String(place.phone).replace(/[^\d+]/g, ''))}">${deliveryMeta.id === 'both' ? `Gọi đặt ship / liên hệ (${escapeHtml(place.phone)})` : `Gọi liên hệ quán (${escapeHtml(place.phone)})`}</a>` : ''}`}
      <button class="btn btn-secondary btn-block" type="button" id="modal-open-detail">Xem chi tiết &amp; bình luận quán</button>
      <button class="btn btn-secondary btn-block" type="button" id="modal-open-review">Ăn xong rồi? Đánh giá 3 câu nhanh</button>
    </div>
    ${getState().currentRole === 'guest'
      ? '<p style="font-size:12px;color:var(--ink-muted);margin-top:10px;text-align:center">Đăng nhập tài khoản để tự động lưu lịch sử chống ăn lặp lại.</p>'
      : '<p style="font-size:12px;color:var(--jade);margin-top:10px;text-align:center">Đã lưu vào lịch sử để lần sau ưu tiên quán mới hơn.</p>'}
  `);
  document.getElementById('modal-open-detail')?.addEventListener('click', () => openPlaceDetailModal(place));
  document.getElementById('modal-open-review')?.addEventListener('click', () => openReviewModal(place, { returnToDetail: true }));
  refreshChrome();
}

function requireLogin(message) {
  if (isFirebaseSignedIn()) return true;
  showToast(message || 'Vui lòng đăng nhập bằng Google để sử dụng tính năng này!', 'warn');
  ui.authError = '';
  switchView('account');
  return false;
}

function markAte(place) {
  if (!requireLogin('Đăng nhập để lưu lịch sử Đã ăn và chống lặp lại quán cũ!')) return;
  updateState((s) => {
    s.history.unshift({
      placeId: place.id,
      ateAt: Date.now(),
      note: 'Đánh dấu đã ăn hôm nay',
    });
  });
  showToast(`Đã ghi nhận "${place.name}" — sẽ tạm ẩn khi bật Đổi gió!`, 'success');
  renderActiveView();
}

function toggleFavorite(place) {
  if (!requireLogin('Đăng nhập để lưu quán yêu thích vào sổ tay riêng!')) return;
  let added = false;
  updateState((s) => {
    const idx = s.favorites.indexOf(place.id);
    if (idx >= 0) {
      s.favorites.splice(idx, 1);
    } else {
      s.favorites.push(place.id);
      added = true;
    }
  });
  showToast(added ? `Đã lưu "${place.name}"` : `Đã bỏ lưu "${place.name}"`);
  renderActiveView();
}

function adjustReturnStat(target, oldVal, newVal) {
  if (!target) return;
  if (!target.stats) target.stats = { views: 0, goClicks: 0, returnYes: 0, returnMaybe: 0, returnNo: 0 };
  const mapKey = (v) => (v === 'yes' ? 'returnYes' : v === 'maybe' ? 'returnMaybe' : v === 'no' ? 'returnNo' : null);
  const oldKey = mapKey(oldVal);
  const newKey = mapKey(newVal);
  if (oldKey && oldKey !== newKey) {
    target.stats[oldKey] = Math.max(0, (target.stats[oldKey] || 0) - 1);
  }
  if (newKey && newKey !== oldKey) {
    target.stats[newKey] = (target.stats[newKey] || 0) + 1;
  }
}

function openReviewModal(place, { returnToDetail = false } = {}) {
  if (!requireLogin('Đăng nhập tài khoản để gửi đánh giá cho quán!')) return;
  let willReturn = 'yes';
  let priceFeel = 'dung-gia';
  let parkingFeel = 'de-do';

  openModal(`
    <div class="modal-head">
      <div>
        <h3 class="modal-title">Đánh giá nhanh 3 câu</h3>
        <p style="font-size:13px;color:var(--ink-secondary)">${escapeHtml(place.name)}</p>
      </div>
      <button class="modal-close" type="button" data-close-modal aria-label="Đóng">✕</button>
    </div>
    <div class="form-grid">
      <div class="field">
        <label>1. Bạn có muốn quay lại không?</label>
        <div class="choice-row" data-group="return">
          <button type="button" class="choice-pill active" data-val="yes">Có, ngon</button>
          <button type="button" class="choice-pill" data-val="maybe">Phân vân</button>
          <button type="button" class="choice-pill" data-val="no">Không</button>
        </div>
      </div>
      <div class="field">
        <label>2. Giá thực tế thế nào?</label>
        <div class="choice-row" data-group="price">
          <button type="button" class="choice-pill active" data-val="dung-gia">Đúng giá</button>
          <button type="button" class="choice-pill" data-val="hoi-re">Hợp lý / Rẻ</button>
          <button type="button" class="choice-pill" data-val="tang-gia">Hơi cao / Tăng</button>
        </div>
      </div>
      <div class="field">
        <label>3. Chỗ đỗ xe &amp; giờ đông?</label>
        <div class="choice-row" data-group="parking">
          <button type="button" class="choice-pill active" data-val="de-do">Dễ đỗ xe</button>
          <button type="button" class="choice-pill" data-val="hoi-chat">Hơi chật</button>
          <button type="button" class="choice-pill" data-val="dong-gio-cao">Đông giờ cao điểm</button>
        </div>
      </div>
      <div class="field">
        <label for="rev-note">Ghi chú ngắn (không bắt buộc)</label>
        <input class="input" id="rev-note" maxlength="400" placeholder="VD: Nước dùng đậm, đi trước 7h30 không phải chờ">
      </div>
      <button class="btn btn-primary btn-block" type="button" id="rev-submit">Gửi đánh giá thực dụng</button>
    </div>
  `);

  document.querySelectorAll('[data-group]').forEach((group) => {
    group.querySelectorAll('.choice-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        group.querySelectorAll('.choice-pill').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        if (group.dataset.group === 'return') willReturn = btn.dataset.val;
        if (group.dataset.group === 'price') priceFeel = btn.dataset.val;
        if (group.dataset.group === 'parking') parkingFeel = btn.dataset.val;
      });
    });
  });

  document.getElementById('rev-submit').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const note = document.getElementById('rev-note').value.trim();
    if (isFirebaseSignedIn()) {
      btn.disabled = true;
      btn.textContent = 'Đang gửi...';
      try {
        await createCloudReview({
          placeId: place.id,
          placeName: place.name,
          rating: 0,
          comment: note,
          willReturn,
          priceFeel,
          parkingFeel,
        });
        showToast('Đã lưu đánh giá lên Firebase cho cả cộng đồng!', 'success');
      } catch (err) {
        btn.disabled = false;
        btn.textContent = 'Gửi đánh giá thực dụng';
        showToast('Không gửi được đánh giá lên Firebase — vui lòng thử lại.', 'warn');
        return;
      }
    } else {
      updateState((s) => {
        const target = s.places.find((p) => p.id === place.id);
        adjustReturnStat(target, null, willReturn);
        s.reviews.unshift({
          id: 'rev-' + Date.now(),
          placeId: place.id,
          placeName: place.name,
          userId: s.currentUserId,
          userRole: s.currentRole,
          willReturn,
          priceFeel,
          parkingFeel,
          note,
          comment: note,
          by: s.currentUserName,
          at: Date.now(),
        });
      });
      showToast('Đã lưu đánh giá tạm trên máy (đăng nhập Google để lưu thật).', 'success');
    }
    renderActiveView();
    if (returnToDetail) {
      const fresh = getState().places.find((p) => p.id === place.id) || place;
      openPlaceDetailModal(fresh);
    } else {
      closeModal();
    }
  });
}

function openReportModal(place) {
  if (!requireLogin('Đăng nhập Google để báo sai thông tin quán!')) return;
  openModal(`
    <div class="modal-head">
      <div>
        <h3 class="modal-title">Báo cập nhật quán</h3>
        <p style="font-size:13px;color:var(--ink-secondary)">${escapeHtml(place.name)}</p>
      </div>
      <button class="modal-close" type="button" data-close-modal aria-label="Đóng">✕</button>
    </div>
    <div class="form-grid">
      <div class="field">
        <label for="rep-type">Vấn đề cần báo</label>
        <select class="select" id="rep-type">
          <option value="Quán nghỉ / chuyển địa điểm">Quán nghỉ bán hoặc chuyển địa điểm</option>
          <option value="Đổi giờ mở cửa">Đổi giờ mở cửa</option>
          <option value="Tăng giá">Giá thực tế đã tăng</option>
          <option value="Sai thông tin đỗ xe">Sai thông tin chỗ đỗ xe</option>
        </select>
      </div>
      <div class="field">
        <label for="rep-note">Chi tiết thêm</label>
        <textarea class="textarea" id="rep-note" maxlength="500" placeholder="VD: Quán chỉ bán đến 9h sáng..."></textarea>
      </div>
      <button class="btn btn-primary btn-block" type="button" id="rep-send">Gửi cho Admin / Thổ địa</button>
    </div>
  `);
  document.getElementById('rep-send').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const type = document.getElementById('rep-type').value;
    const note = document.getElementById('rep-note').value.trim();
    btn.disabled = true;
    btn.textContent = 'Đang gửi...';
    try {
      await createCloudReport({ placeId: place.id, placeName: place.name, type, note });
      closeModal();
      showToast('Đã gửi báo cáo — cảm ơn bạn giữ dữ liệu luôn chính xác!', 'success');
    } catch {
      btn.disabled = false;
      btn.textContent = 'Gửi cho Admin / Thổ địa';
      showToast('Không thể gửi báo cáo lúc này — vui lòng thử lại.', 'warn');
    }
  });
}

function openAreaModal() {
  const s = getState();
  const isAll = !s.currentAreaId || s.currentAreaId === ALL_AREAS_ID;
  openModal(`
    <div class="modal-head">
      <div>
        <h3 class="modal-title">Chọn khu vực ăn uống</h3>
        <p style="font-size:13px;color:var(--ink-secondary)">Mở rộng toàn tỉnh Bắc Ninh — bật vị trí để ưu tiên quán gần nhất</p>
      </div>
      <button class="modal-close" type="button" data-close-modal aria-label="Đóng">✕</button>
    </div>
    <div class="stack-list" style="margin-bottom:16px">
      <div class="row-item">
        <div class="row-main">
          <div class="row-title">Tất cả khu vực <span class="badge badge-fresh" style="margin-left:4px">Khuyên dùng</span></div>
          <div class="row-sub">Hiển thị toàn bộ quán trên Bacninh.food (không giới hạn ranh giới phường)</div>
        </div>
        <button class="btn ${isAll ? 'btn-jade' : 'btn-secondary'} btn-sm area-select-btn" data-id="${ALL_AREAS_ID}">${isAll ? 'Đang chọn' : 'Chọn'}</button>
      </div>
      ${AREAS.map((a) => {
        const count = s.places.filter((p) => p.status === 'approved' && p.areaId === a.id).length;
        const selected = s.currentAreaId === a.id;
        return `
        <div class="row-item">
          <div class="row-main">
            <div class="row-title">${escapeHtml(a.ward)}</div>
            <div class="row-sub">${escapeHtml(a.province)} · ${count > 0 ? `${count} quán` : a.status === 'active' ? 'Đang hoạt động' : 'Đang mở rộng'}</div>
          </div>
          ${a.status === 'active' || count > 0
            ? `<button class="btn ${selected ? 'btn-jade' : 'btn-secondary'} btn-sm area-select-btn" data-id="${a.id}">${selected ? 'Đang chọn' : 'Chọn'}</button>`
            : `<button class="btn btn-soft btn-sm area-vote-btn" data-ward="${escapeHtml(a.ward)}">Đề xuất mở sớm</button>`}
        </div>`;
      }).join('')}
    </div>
    <div class="divider"></div>
    <div class="field">
      <label for="new-area-input">Khu vực của bạn chưa có tên?</label>
      <div style="display:flex;gap:8px">
        <input class="input" id="new-area-input" maxlength="160" placeholder="VD: Phường Tân Tiến, Bắc Ninh...">
        <button class="btn btn-primary btn-sm" id="btn-submit-area" type="button">Gửi</button>
      </div>
    </div>
  `);

  document.querySelectorAll('.area-select-btn').forEach((b) => {
    b.addEventListener('click', () => {
      updateState((st) => { st.currentAreaId = b.dataset.id; });
      ui.filters.street = 'all';
      ui.exploreFilters.street = 'all';
      closeModal();
      refreshChrome();
      renderActiveView();
    });
  });

  document.querySelectorAll('.area-vote-btn').forEach((b) => {
    b.addEventListener('click', async () => {
      if (!requireLogin('Đăng nhập Google để gửi đề xuất khu vực!')) return;
      try {
        await createCloudAreaRequest(b.dataset.ward);
        showToast(`Đã ghi nhận đề xuất mở ${b.dataset.ward}!`, 'success');
      } catch {
        showToast('Không thể gửi đề xuất lúc này.', 'warn');
      }
    });
  });

  document.getElementById('btn-submit-area')?.addEventListener('click', async () => {
    const val = document.getElementById('new-area-input').value.trim();
    if (!val) return;
    if (!requireLogin('Đăng nhập Google để gửi đề xuất khu vực!')) return;
    try {
      await createCloudAreaRequest(val);
      closeModal();
      showToast(`Cảm ơn! Đã gửi đề xuất khu vực "${val}".`, 'success');
    } catch {
      showToast('Không thể gửi đề xuất lúc này.', 'warn');
    }
  });
}

function openVipCheckoutModal(plan, kind = 'vip') {
  if (!requireLogin('Vui lòng đăng nhập Google trước khi kích hoạt quyền lợi!')) return;
  const freeMode = isFreeLaunchMode();

  if (freeMode) {
    openModal(`
      <div class="modal-head">
        <div>
          <span class="badge badge-fresh" style="margin-bottom:6px">${kind === 'owner' ? 'Đang mở · Free' : 'VIP đang phát triển · Free'}</span>
          <h3 class="modal-title">${kind === 'owner' ? 'Bật Cổng Chủ quán miễn phí' : 'Tính năng VIP đã mở miễn phí'}</h3>
        </div>
        <button class="modal-close" type="button" data-close-modal aria-label="Đóng">✕</button>
      </div>
      <div style="text-align:center;padding:10px 0 14px">
        <div style="font-size:32px;font-weight:800;color:var(--jade)" class="tabular">0đ</div>
        <p style="font-size:13.5px;color:var(--ink-secondary);margin-top:6px;line-height:1.5">
          ${kind === 'owner'
            ? 'Giai đoạn đầu mở miễn phí toàn bộ quyền <strong>Chủ quán</strong> (quản lý quán do bạn đóng góp hoặc Admin gán quyền, cập nhật giờ bán, SĐT, voucher).'
            : 'Hiện toàn bộ tính năng <strong>VIP</strong> đã được mở sẵn miễn phí cho mọi người dùng — không cần đăng ký hay thanh toán!'}
        </p>
        <p style="font-size:12px;color:var(--ink-muted);margin-top:8px">
          (Giá dự kiến khi thu phí trong tương lai: ${formatVND(plan.price)}/tháng)
        </p>
      </div>
      <button class="btn btn-jade btn-lg btn-block" id="btn-free-activate" type="button">
        ${kind === 'owner' ? 'Mở Cổng Chủ quán miễn phí ngay' : 'Đã hiểu, quay lại trải nghiệm'}
      </button>
    `);
    document.getElementById('btn-free-activate')?.addEventListener('click', async (e) => {
      if (kind !== 'owner') {
        closeModal();
        return;
      }
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.textContent = 'Đang kích hoạt...';
      try {
        await setCloudOwnerUpgraded(true);
        updateState((st) => { st.ownerUpgraded = true; });
        ui.accountTab = 'owner';
        closeModal();
        showToast('Đã bật Cổng Chủ quán miễn phí!', 'success');
        refreshChrome();
        switchView('account');
      } catch {
        btn.disabled = false;
        btn.textContent = 'Mở Cổng Chủ quán miễn phí ngay';
        showToast('Không thể kích hoạt lúc này — vui lòng thử lại.', 'warn');
      }
    });
    return;
  }

  openModal(`
    <div class="modal-head">
      <div>
        <span class="badge badge-gold" style="margin-bottom:6px">Thông báo gói nâng cấp</span>
        <h3 class="modal-title">${kind === 'owner' ? 'Gói Chủ quán' : 'Gói VIP'} — ${escapeHtml(plan.label)}</h3>
      </div>
      <button class="modal-close" type="button" data-close-modal aria-label="Đóng">✕</button>
    </div>
    <p style="font-size:14px;color:var(--ink-secondary);line-height:1.5;margin-bottom:14px">
      Giá niêm yết: <strong class="tabular">${formatVND(plan.price)}</strong>. Cổng thanh toán tự động VietQR sẽ được Admin bật khi chính thức thu phí. Vui lòng liên hệ quản trị viên để kích hoạt thủ công.
    </p>
    <button class="btn btn-primary btn-block" type="button" data-close-modal>Đóng</button>
  `);
}

function getPlaceGalleryItems(place) {
  if (place.coverImage) {
    const venueUrls = [place.venueImage, place.venueImage2].filter(Boolean);
    return [
      { src: place.coverImage, label: 'Ảnh bìa' },
      ...venueUrls.map((src, i) => ({
        src,
        label: venueUrls.length > 1 ? `Ảnh quán ${i + 1}` : 'Ảnh quán',
      })),
    ];
  }
  const list = Array.isArray(place.images) && place.images.length ? place.images : [place.image];
  return list.filter(Boolean).map((src, i) => ({
    src,
    label: i === 0 ? 'Ảnh bìa' : (list.length > 2 ? `Ảnh quán ${i}` : 'Ảnh quán'),
  }));
}

function getMainDishText(place, customFoodTypes = []) {
  if (place.cuisine && String(place.cuisine).trim()) return String(place.cuisine).trim();
  const labels = (place.foodTypes || []).map((ft) => getFoodTypeLabel(ft, customFoodTypes)).filter(Boolean);
  return labels.length ? labels.join(', ') : (place.venueType === 'drink' ? 'Đồ uống' : 'Món ăn');
}

function renderStarsText(rating) {
  const n = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
  return '★'.repeat(n) + '☆'.repeat(5 - n);
}

function renderRoleBadge(role) {
  if (role === 'trusted') return '<span class="badge badge-fresh">Thổ địa</span>';
  if (role === 'vip') return '<span class="badge badge-gold">VIP</span>';
  if (role === 'owner') return '<span class="badge badge-blue">Chủ quán</span>';
  if (role === 'admin') return '<span class="badge badge-fav">Admin</span>';
  return '';
}

function getPriceFeelLabel(val) {
  if (val === 'hoi-re') return 'Hợp lý / Rẻ';
  if (val === 'tang-gia') return 'Hơi cao';
  if (val === 'dung-gia') return 'Đúng giá';
  return '';
}

function getParkingFeelLabel(val) {
  if (val === 'de-do') return 'Dễ đỗ xe';
  if (val === 'hoi-chat') return 'Hơi chật';
  if (val === 'dong-gio-cao') return 'Đông giờ cao điểm';
  return '';
}

const STAR_LABELS = {
  1: 'Tệ',
  2: 'Chưa ưng',
  3: 'Ổn áp',
  4: 'Ngon',
  5: 'Rất ngon',
};

function renderPlaceCard(place, { hero = false } = {}) {
  const s = getState();
  const days = getAntiRepeatDays(ui.filters.customDays);
  const open = isPlaceOpenNow(place);
  const fresh = getPlaceFreshStatus(place.id, days);
  const revSum = getPlaceReviewSummary(getMergedReviews(), place.id);
  const mainDish = getMainDishText(place, s.customFoodTypes);
  const daysShort = formatOpenDaysShort(place);
  const hoursText = daysShort ? `${formatOpenHours(place)} · ${daysShort}` : formatOpenHours(place);
  const addressText = (place.address || place.street || '').trim() || 'Đang cập nhật';
  const distText = getPlaceDistanceText(place);
  const deliveryMeta = getDeliveryModeMeta(place.deliveryMode);
  const isDeliveryOnlyPlace = deliveryMeta.id === 'delivery_only';

  return `
    <article class="place-card is-clickable ${hero ? 'hero-pick' : ''}" data-open-detail="${place.id}" role="button" tabindex="0" aria-label="Xem chi tiết ${escapeHtml(place.name)}">
      <div class="place-media">
        <img src="${place.image}" alt="${escapeHtml(place.name)}" loading="lazy">
        <div class="place-media-top">
          <div class="media-pill-group">
            <span class="media-pill ${open ? 'open' : 'closed'}">${open ? 'Đang mở' : escapeHtml(getNextOpenLabel(place))}</span>
            ${isDeliveryOnlyPlace
              ? `<span class="media-pill delivery-only">${escapeHtml(deliveryMeta.shortLabel)}</span>`
              : deliveryMeta.id === 'both'
                ? `<span class="media-pill has-delivery">${escapeHtml(deliveryMeta.shortLabel)}</span>`
                : ''}
          </div>
          <span class="media-pill ${fresh.key === 'never' ? 'fresh' : ''}">${distText ? `Cách ${escapeHtml(distText)}` : escapeHtml(fresh.label)}</span>
        </div>
      </div>
      <div class="place-body place-body-compact">
        <div class="place-title-row">
          <h3 class="place-title">${escapeHtml(place.name)}</h3>
          ${revSum.avg !== null ? `<span class="place-star-pill tabular" title="Điểm trung bình ${revSum.avg}/5">★ ${revSum.avg.toFixed(1)}</span>` : ''}
        </div>
        <div class="place-basic-list">
          <div class="place-basic-item">
            <span class="place-basic-label">Giờ mở</span>
            <span class="place-basic-value tabular">${escapeHtml(hoursText)}</span>
          </div>
          <div class="place-basic-item">
            <span class="place-basic-label">${place.venueType === 'drink' ? 'Đồ uống' : 'Món chính'}</span>
            <span class="place-basic-value">${escapeHtml(mainDish)}</span>
          </div>
          <div class="place-basic-item">
            <span class="place-basic-label">${isDeliveryOnlyPlace ? 'Khu giao' : 'Địa chỉ'}</span>
            <span class="place-basic-value">${escapeHtml(addressText)}</span>
          </div>
        </div>
        <div class="place-card-foot">
          <span class="place-comment-count tabular">${revSum.count ? `${revSum.count} bình luận` : 'Chưa có bình luận'}</span>
          <span class="place-detail-link">Xem chi tiết ›</span>
        </div>
      </div>
    </article>`;
}

function renderDetailReviewsSection(container, placeId, uiState = { editingId: null, rating: 5, willReturn: 'yes' }) {
  const s = getState();
  const place = s.places.find((p) => p.id === placeId);
  if (!place || !container) return;

  const fbSignedIn = isFirebaseSignedIn();
  const fbUser = getFirebaseUser();
  const isGuest = s.currentRole === 'guest';
  const isAdmin = s.currentRole === 'admin' || isFirebaseAdminUser(fbUser);
  const allReviews = getMergedReviews();
  const placeReviews = allReviews
    .filter((r) => r.placeId === placeId)
    .sort((a, b) => (b.at || 0) - (a.at || 0));
  const summary = getPlaceReviewSummary(allReviews, placeId);

  const editingRev = uiState.editingId
    ? placeReviews.find((r) => r.id === uiState.editingId)
    : null;

  const selectedRating = editingRev ? (Number(editingRev.rating) || uiState.rating || 5) : (uiState.rating || 5);
  const selectedReturn = editingRev ? (editingRev.willReturn || '') : (uiState.willReturn ?? 'yes');
  const draftComment = editingRev ? (editingRev.comment || editingRev.note || '') : '';

  const cloudBadge = ui.cloudStatus === 'live'
    ? '<span class="badge badge-fresh">● Đồng bộ Firebase</span>'
    : ui.cloudStatus === 'offline'
      ? '<span class="badge badge-neutral">Ngoại tuyến</span>'
      : '<span class="badge badge-neutral">Đang kết nối...</span>';

  container.innerHTML = `
    <div class="review-section-head">
      <div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <h4 class="review-section-title">Đánh giá &amp; bình luận (${summary.count})</h4>
          ${cloudBadge}
        </div>
        <p class="review-section-sub">
          ${summary.avg !== null
            ? `<strong class="tabular" style="color:var(--gold)">★ ${summary.avg.toFixed(1)}/5</strong> từ ${summary.ratedCount} lượt chấm sao`
            : 'Hãy là người đầu tiên chia sẻ cảm nhận thật về quán này'}
        </p>
      </div>
    </div>

    ${!fbSignedIn
      ? `
      <div class="review-login-prompt">
        <div>
          <strong>Bạn đã ăn ở đây?</strong>
          <p>Đăng nhập Google để chấm sao, bình luận và chia sẻ cảm nhận thật cho cộng đồng.</p>
          ${ui.authExternalUrl ? `<a class="auth-link-btn" href="${escapeHtml(ui.authExternalUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:6px">Mở trên trình duyệt để đăng nhập Google ›</a>` : ''}
        </div>
        <button class="btn btn-google btn-sm" type="button" id="rev-google-btn">${GOOGLE_ICON_SVG}<span>Đăng nhập Google</span></button>
      </div>`
      : `
      <div class="review-composer">
        <div class="review-composer-head">
          <span>${editingRev ? 'Đang sửa bình luận của bạn' : `Bình luận dưới tên <strong>${escapeHtml(s.currentUserName)}</strong>`}</span>
          ${editingRev ? '<button class="auth-link-btn" type="button" id="rev-cancel-edit">Hủy sửa</button>' : ''}
        </div>
        <div class="star-picker-row">
          <div class="star-picker" role="radiogroup" aria-label="Chọn số sao">
            ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star-btn ${n <= selectedRating ? 'on' : ''}" data-star="${n}" aria-label="${n} sao">★</button>`).join('')}
          </div>
          <span class="star-label" id="rev-star-label">${selectedRating}/5 · ${STAR_LABELS[selectedRating]}</span>
        </div>
        <div class="review-return-row">
          <span class="review-return-label">Muốn quay lại?</span>
          <div class="choice-row" style="gap:6px">
            <button type="button" class="choice-pill ${selectedReturn === 'yes' ? 'active' : ''}" data-rev-ret="yes" style="padding:5px 10px;font-size:12px">Có, ngon</button>
            <button type="button" class="choice-pill ${selectedReturn === 'maybe' ? 'active' : ''}" data-rev-ret="maybe" style="padding:5px 10px;font-size:12px">Phân vân</button>
            <button type="button" class="choice-pill ${selectedReturn === 'no' ? 'active' : ''}" data-rev-ret="no" style="padding:5px 10px;font-size:12px">Không</button>
          </div>
        </div>
        <textarea class="textarea" id="detail-rev-text" maxlength="400" rows="3" placeholder="Chia sẻ vị món, độ đông, chỗ đỗ xe, mức giá thực tế...">${escapeHtml(draftComment)}</textarea>
        <div class="review-composer-foot">
          <span class="char-counter tabular" id="detail-rev-count">${draftComment.length}/400</span>
          <button class="btn btn-primary btn-sm" type="button" id="detail-rev-submit">${editingRev ? 'Lưu chỉnh sửa' : 'Gửi bình luận'}</button>
        </div>
      </div>`}

    <div class="review-list">
      ${placeReviews.length
        ? placeReviews.map((r) => {
            const isCloud = r.source === 'cloud';
            const isOwn = isCloud
              ? Boolean(fbUser && r.userId === fbUser.uid)
              : (!isGuest && ((r.userId && r.userId === s.currentUserId) || (!r.userId && r.by === s.currentUserName)));
            const canDelete = isCloud
              ? Boolean(fbUser && (r.userId === fbUser.uid || isFirebaseAdminUser(fbUser)))
              : (isOwn || isAdmin);
            const bodyText = (r.comment ?? r.note ?? '').trim();
            const retLabel = r.willReturn === 'yes' ? 'Muốn quay lại' : r.willReturn === 'maybe' ? 'Phân vân' : r.willReturn === 'no' ? 'Không quay lại' : '';
            const priceLabel = getPriceFeelLabel(r.priceFeel);
            const parkLabel = getParkingFeelLabel(r.parkingFeel);
            const avatarHtml = r.authorPhoto
              ? `<img class="review-avatar-img" src="${escapeHtml(r.authorPhoto)}" alt="${escapeHtml(r.by || 'Thành viên')}" referrerpolicy="no-referrer">`
              : `<div class="review-avatar" aria-hidden="true">${escapeHtml(getInitials(r.by || 'U'))}</div>`;
            return `
              <div class="review-item">
                <div class="review-item-head">
                  ${avatarHtml}
                  <div class="review-author-meta">
                    <div class="review-author-line">
                      <strong>${escapeHtml(r.by || 'Thành viên')}</strong>
                      ${renderRoleBadge(r.userRole)}
                      ${isOwn ? '<span class="badge badge-neutral">Bạn</span>' : ''}
                    </div>
                    <div class="review-date-line tabular">
                      ${r.rating ? `<span class="review-stars" aria-label="${r.rating} trên 5 sao">${renderStarsText(r.rating)}</span> · ` : ''}
                      <span>${formatDateVi(r.at)}</span>
                      ${r.updatedAt ? ' <span>(đã sửa)</span>' : ''}
                    </div>
                  </div>
                </div>
                ${retLabel || priceLabel || parkLabel ? `
                  <div class="review-chips">
                    ${retLabel ? `<span class="badge ${r.willReturn === 'yes' ? 'badge-fresh' : r.willReturn === 'no' ? 'badge-fav' : 'badge-neutral'}">${retLabel}</span>` : ''}
                    ${priceLabel ? `<span class="badge badge-neutral">${priceLabel}</span>` : ''}
                    ${parkLabel ? `<span class="badge badge-neutral">${parkLabel}</span>` : ''}
                  </div>` : ''}
                ${bodyText ? `<p class="review-body">${escapeHtml(bodyText)}</p>` : ''}
                ${isOwn || canDelete ? `
                  <div class="review-item-actions">
                    ${isOwn ? `<button type="button" class="auth-link-btn" data-rev-edit="${r.id}">Sửa</button>` : ''}
                    ${canDelete ? `<button type="button" class="auth-link-btn is-danger" data-rev-del="${r.id}">Xóa</button>` : ''}
                  </div>` : ''}
              </div>`;
          }).join('')
        : '<div class="review-empty">Chưa có bình luận nào cho quán này.</div>'}
    </div>
  `;

  const updateDetailMetrics = () => {
    const freshPlace = getState().places.find((p) => p.id === placeId);
    if (!freshPlace) return;
    const freshRr = getFirebaseReturnStats(freshPlace);
    const freshSum = getPlaceReviewSummary(getMergedReviews(), placeId);
    const rrEl = document.getElementById('detail-metric-rr');
    const starEl = document.getElementById('detail-header-star');
    if (rrEl) {
      rrEl.textContent = freshRr ? `${freshRr.pct}% (${freshRr.total})` : 'Chưa có';
    }
    if (starEl) {
      if (freshSum.avg !== null) {
        starEl.textContent = `★ ${freshSum.avg.toFixed(1)} (${freshSum.ratedCount})`;
        starEl.hidden = false;
      } else {
        starEl.hidden = true;
      }
    }
  };

  container.querySelector('#rev-google-btn')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      const user = await signInWithGoogle();
      if (user) {
        ui.authExternalUrl = '';
        showToast(`Xin chào ${user.displayName || 'bạn'}! Bạn có thể bình luận ngay.`, 'success');
      }
    } catch (err) {
      if (err.needsExternalBrowser) ui.authExternalUrl = normalizeLocalhostUrl() || '';
      showToast(err.message || 'Không đăng nhập được bằng Google.', 'warn');
      btn.disabled = false;
      renderDetailReviewsSection(container, placeId, uiState);
    }
  });

  if (fbSignedIn) {
    let curRating = selectedRating;
    let curReturn = selectedReturn;
    const starBtns = container.querySelectorAll('[data-star]');
    const starLabelEl = container.querySelector('#rev-star-label');
    starBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        curRating = Number(btn.dataset.star);
        uiState.rating = curRating;
        starBtns.forEach((b) => b.classList.toggle('on', Number(b.dataset.star) <= curRating));
        if (starLabelEl) starLabelEl.textContent = `${curRating}/5 · ${STAR_LABELS[curRating]}`;
      });
    });

    const retBtns = container.querySelectorAll('[data-rev-ret]');
    retBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.revRet;
        curReturn = curReturn === val ? '' : val;
        uiState.willReturn = curReturn;
        retBtns.forEach((b) => b.classList.toggle('active', b.dataset.revRet === curReturn));
      });
    });

    const textEl = container.querySelector('#detail-rev-text');
    const countEl = container.querySelector('#detail-rev-count');
    textEl?.addEventListener('input', () => {
      if (countEl) countEl.textContent = `${textEl.value.length}/400`;
    });

    container.querySelector('#rev-cancel-edit')?.addEventListener('click', () => {
      uiState.editingId = null;
      uiState.rating = 5;
      uiState.willReturn = 'yes';
      renderDetailReviewsSection(container, placeId, uiState);
    });

    container.querySelector('#detail-rev-submit')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      const text = (textEl?.value || '').trim();
      if (!text) {
        showToast('Hãy nhập nội dung bình luận trước khi gửi nhé!', 'warn');
        textEl?.focus();
        return;
      }
      btn.disabled = true;
      btn.textContent = editingRev ? 'Đang lưu...' : 'Đang gửi...';
      try {
        if (editingRev && editingRev.source === 'cloud') {
          await updateCloudReview(editingRev.id, {
            rating: curRating,
            comment: text,
            willReturn: curReturn,
          });
          showToast('Đã cập nhật bình luận trên Firebase!', 'success');
          uiState.editingId = null;
          uiState.rating = 5;
          uiState.willReturn = 'yes';
        } else if (editingRev) {
          updateState((st) => {
            const targetPlace = st.places.find((p) => p.id === placeId);
            const targetRev = (st.reviews || []).find((r) => r.id === editingRev.id);
            if (!targetRev) return;
            adjustReturnStat(targetPlace, targetRev.willReturn, curReturn);
            targetRev.rating = curRating;
            targetRev.comment = text;
            targetRev.note = text;
            targetRev.willReturn = curReturn;
            targetRev.updatedAt = Date.now();
          });
          showToast('Đã cập nhật bình luận!', 'success');
          uiState.editingId = null;
          uiState.rating = 5;
          uiState.willReturn = 'yes';
        } else {
          await createCloudReview({
            placeId,
            placeName: place.name,
            rating: curRating,
            comment: text,
            willReturn: curReturn,
          });
          showToast('Đã đăng bình luận lên Firebase cho cả cộng đồng!', 'success');
          uiState.rating = 5;
          uiState.willReturn = 'yes';
        }
        updateDetailMetrics();
        renderDetailReviewsSection(container, placeId, uiState);
        renderActiveView();
      } catch (err) {
        btn.disabled = false;
        btn.textContent = editingRev ? 'Lưu chỉnh sửa' : 'Gửi bình luận';
        showToast('Không thể lưu bình luận lúc này — thử lại sau ít giây nhé.', 'warn');
      }
    });
  }

  container.querySelectorAll('[data-rev-edit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.editingId = btn.dataset.revEdit;
      renderDetailReviewsSection(container, placeId, uiState);
      container.querySelector('#detail-rev-text')?.focus();
    });
  });

  container.querySelectorAll('[data-rev-del]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const revId = btn.dataset.revDel;
      const targetRev = placeReviews.find((r) => r.id === revId);
      if (!targetRev) return;
      if (targetRev.source === 'cloud') {
        btn.disabled = true;
        try {
          await deleteCloudReview(revId);
          showToast('Đã xóa bình luận trên Firebase.');
        } catch (err) {
          btn.disabled = false;
          showToast('Không thể xóa bình luận — kiểm tra quyền hoặc mạng.', 'warn');
          return;
        }
      } else {
        updateState((st) => {
          const idx = (st.reviews || []).findIndex((r) => r.id === revId);
          if (idx < 0) return;
          const removed = st.reviews[idx];
          const targetPlace = st.places.find((p) => p.id === placeId);
          adjustReturnStat(targetPlace, removed.willReturn, null);
          st.reviews.splice(idx, 1);
          if (st.currentRole === 'admin' && removed.userId !== st.currentUserId) {
            addAudit(`Admin xóa bình luận của "${removed.by}" tại quán "${place.name}"`);
          }
        });
        showToast('Đã xóa bình luận.');
      }
      if (uiState.editingId === revId) {
        uiState.editingId = null;
        uiState.rating = 5;
        uiState.willReturn = 'yes';
      }
      updateDetailMetrics();
      renderDetailReviewsSection(container, placeId, uiState);
      renderActiveView();
    });
  });
}

function openPlaceDetailModal(place) {
  const s = getState();
  ui.openDetailPlaceId = place.id;
  const open = isPlaceOpenNow(place);
  const rr = getFirebaseReturnStats(place);
  const revSum = getPlaceReviewSummary(getMergedReviews(), place.id);
  const fav = s.favorites.includes(place.id);
  const vip = isVipActive();
  const galleryItems = getPlaceGalleryItems(place);
  const hasExactPin = Boolean(place.location?.mapsUrl || Number.isFinite(place.location?.lat));
  const hoursText = formatOpenHours(place);
  const placeRanges = getPlaceTimeRanges(place);
  const is24h = placeRanges.some((r) => Math.abs(r.openHour - r.closeHour) < 0.001);
  const isOvernight = !is24h && placeRanges.some((r) => r.closeHour < r.openHour);
  const slotLabels = (place.slots || [])
    .map((id) => MEAL_SLOTS.find((m) => m.id === id)?.label || id)
    .join(', ');
  const mainDish = getMainDishText(place, s.customFoodTypes);

  openModal(`
    <div class="modal-head">
      <div style="min-width:0">
        <div class="detail-badges">
          <span class="badge ${place.venueType === 'drink' ? 'badge-drink' : 'badge-food'}">${getVenueTypeLabel(place.venueType)}</span>
          <span class="badge ${open ? 'badge-fresh' : 'badge-fav'}">${open ? 'Đang mở' : escapeHtml(getNextOpenLabel(place))}</span>
          <span class="badge badge-gold tabular" id="detail-header-star" ${revSum.avg !== null ? '' : 'hidden'}>${revSum.avg !== null ? `★ ${revSum.avg.toFixed(1)} (${revSum.ratedCount})` : ''}</span>
          ${place.verified ? '<span class="badge badge-gold">Đã kiểm chứng</span>' : ''}
        </div>
        <h3 class="modal-title" style="margin-top:6px">${escapeHtml(place.name)}</h3>
      </div>
      <button class="modal-close" type="button" data-close-modal aria-label="Đóng">✕</button>
    </div>

    <div class="modal-gallery ${galleryItems.length >= 3 ? 'cols-3' : galleryItems.length === 2 ? 'cols-2' : ''}">
      ${galleryItems
        .map(
          (item) => `
        <div class="gallery-item">
          <img src="${item.src}" alt="${escapeHtml(place.name)} - ${item.label}">
          <span class="gallery-caption">${item.label}</span>
        </div>`
        )
        .join('')}
    </div>

    <div class="detail-metrics">
      <div class="detail-metric">
        <span class="detail-metric-label">Giờ mở</span>
        <strong class="detail-metric-val tabular">${escapeHtml(hoursText)}</strong>
      </div>
      <div class="detail-metric">
        <span class="detail-metric-label">Tầm giá</span>
        <strong class="detail-metric-val tabular">${formatPriceRange(place)}</strong>
      </div>
      <div class="detail-metric">
        <span class="detail-metric-label">Tỷ lệ quay lại</span>
        <strong class="detail-metric-val tabular" id="detail-metric-rr">${rr ? `${rr.pct}% (${rr.total})` : 'Chưa có'}</strong>
      </div>
    </div>

    <div class="detail-info-list">
      <div class="detail-info-row">
        <span class="detail-info-key">${place.venueType === 'drink' ? 'Đồ uống chính' : 'Món ăn chính'}</span>
        <span class="detail-info-val"><strong>${escapeHtml(mainDish)}</strong></span>
      </div>
      <div class="detail-info-row">
        <span class="detail-info-key">Khung giờ</span>
        <span class="detail-info-val">${escapeHtml(slotLabels || 'Đang cập nhật')}${is24h ? ' · <span class="badge badge-gold">Mở 24/24</span>' : isOvernight ? ' · <span class="badge badge-blue">Qua nửa đêm</span>' : ''}</span>
      </div>
      <div class="detail-info-row">
        <span class="detail-info-key">Ngày bán</span>
        <span class="detail-info-val"><strong>${escapeHtml(formatOpenDays(place))}</strong></span>
      </div>
      <div class="detail-info-row">
        <span class="detail-info-key">Giao hàng</span>
        <span class="detail-info-val">
          ${normalizeDeliveryMode(place.deliveryMode) === 'delivery_only'
            ? `<span class="badge badge-gold">${escapeHtml(getDeliveryModeMeta('delivery_only').detailLabel)}</span>`
            : normalizeDeliveryMode(place.deliveryMode) === 'both'
              ? `<span class="badge badge-blue">${escapeHtml(getDeliveryModeMeta('both').detailLabel)}</span>`
              : `<span>${escapeHtml(getDeliveryModeMeta('none').detailLabel)}</span>`}
        </span>
      </div>
      <div class="detail-info-row">
        <span class="detail-info-key">${normalizeDeliveryMode(place.deliveryMode) === 'delivery_only' ? 'Khu vực giao' : 'Địa chỉ'}</span>
        <span class="detail-info-val">${escapeHtml(place.address || place.street)}${getAreaLabel(place.areaId) ? ` <span class="badge badge-neutral">${escapeHtml(getAreaLabel(place.areaId))}</span>` : ''}${getPlaceDistanceText(place) ? ` <span class="tabular" style="color:var(--jade);font-weight:700">· Cách ${escapeHtml(getPlaceDistanceText(place))}</span>` : ''} ${hasExactPin ? '<span class="badge badge-fresh">Vị trí chính xác</span>' : ''}</span>
      </div>
      ${normalizeDeliveryMode(place.deliveryMode) === 'delivery_only' ? '' : `
      <div class="detail-info-row">
        <span class="detail-info-key">Chỗ để xe</span>
        <span class="detail-info-val">${escapeHtml(place.parking || 'Đang cập nhật')}</span>
      </div>`}
      ${place.phone ? `
      <div class="detail-info-row">
        <span class="detail-info-key">${normalizeDeliveryMode(place.deliveryMode) === 'none' ? 'Liên hệ' : 'SĐT / Đặt ship'}</span>
        <span class="detail-info-val"><a href="tel:${escapeHtml(String(place.phone).replace(/[^\d+]/g, ''))}" class="tabular" style="color:var(--jade);font-weight:700">${escapeHtml(place.phone)}</a></span>
      </div>` : ''}
      ${(place.foodTypes || []).length ? `
      <div class="detail-info-row">
        <span class="detail-info-key">Phân loại</span>
        <span class="detail-info-val" style="display:flex;flex-wrap:wrap;gap:5px">
          ${(place.foodTypes || []).map((ft) => `<span class="badge ${place.venueType === 'drink' ? 'badge-drink' : 'badge-food'}">${escapeHtml(getFoodTypeLabel(ft, s.customFoodTypes))}</span>`).join('')}
          ${place.tags?.includes('do-o-to') ? '<span class="badge badge-fresh">Đỗ ô tô</span>' : ''}
          ${place.tags?.includes('dieu-hoa') ? '<span class="badge badge-blue">Điều hòa</span>' : ''}
        </span>
      </div>` : ''}
    </div>

    ${place.reason ? `<div class="place-reason" style="margin-bottom:12px">${escapeHtml(place.reason)}</div>` : ''}
    ${place.voucher ? `<div class="place-voucher" style="margin-bottom:12px">${vip ? 'Ưu đãi VIP:' : 'Có ưu đãi VIP:'} ${escapeHtml(place.voucher)}</div>` : ''}

    <div class="detail-actions-primary">
      <button class="btn btn-primary" type="button" id="detail-act-go">${normalizeDeliveryMode(place.deliveryMode) === 'delivery_only' ? 'Chốt đặt ship quán này!' : 'Chốt đi quán này!'}</button>
      <a class="btn btn-secondary" href="${getMapsUrl(place)}" target="_blank" rel="noopener noreferrer">${normalizeDeliveryMode(place.deliveryMode) === 'delivery_only' ? 'Xem khu vực bếp (Maps)' : hasExactPin ? 'Google Maps (đã ghim)' : 'Chỉ đường Maps'}</a>
    </div>
    <div class="detail-actions-secondary">
      <button class="btn btn-secondary btn-sm" type="button" id="detail-act-ate">Đã ăn</button>
      <button class="btn btn-secondary btn-sm" type="button" id="detail-act-fav">${fav ? '♥ Đã lưu' : '♡ Lưu'}</button>
      ${place.phone ? `<a class="btn btn-jade btn-sm" href="tel:${escapeHtml(String(place.phone).replace(/[^\d+]/g, ''))}">${normalizeDeliveryMode(place.deliveryMode) === 'none' ? 'Gọi quán' : 'Gọi đặt ship'}</a>` : ''}
      <button class="btn btn-secondary btn-sm" type="button" id="detail-act-review">Đánh giá 3 câu</button>
      <button class="btn btn-secondary btn-sm" type="button" id="detail-act-report">Báo sai</button>
    </div>

    <div class="divider"></div>
    <div id="detail-reviews-panel"></div>
  `);

  const reviewPanel = document.getElementById('detail-reviews-panel');
  renderDetailReviewsSection(reviewPanel, place.id);

  document.getElementById('detail-act-go')?.addEventListener('click', () => choosePlace(place));
  document.getElementById('detail-act-ate')?.addEventListener('click', () => {
    markAte(place);
  });
  document.getElementById('detail-act-fav')?.addEventListener('click', (e) => {
    toggleFavorite(place);
    const nowFav = getState().favorites.includes(place.id);
    e.currentTarget.textContent = nowFav ? '♥ Đã lưu' : '♡ Lưu';
  });
  document.getElementById('detail-act-review')?.addEventListener('click', () => {
    openReviewModal(place, { returnToDetail: true });
  });
  document.getElementById('detail-act-report')?.addEventListener('click', () => openReportModal(place));
}

function bindPlaceActions(root) {
  const find = (id) => getState().places.find((p) => p.id === id);
  root.querySelectorAll('[data-open-detail]').forEach((card) => {
    const open = () => {
      const place = find(card.dataset.openDetail);
      if (place) openPlaceDetailModal(place);
    };
    card.addEventListener('click', open);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    });
  });
}

/* ==================== VIEW 1: PICK ==================== */
function normalizeSearchText(str = '') {
  return String(str || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

function getSelectedFoodTypeSummary(selectedIds, venueFoodTypes, customFoodTypes) {
  const validIds = selectedIds.filter((id) =>
    venueFoodTypes.some((ft) => ft.id === id)
  );
  if (!validIds.length) return 'Tất cả';
  const labels = validIds.map((id) => getFoodTypeLabel(id, customFoodTypes));
  if (labels.length === 1) return labels[0];
  if (labels.length === 2) return `${labels[0]}, ${labels[1]}`;
  return `${labels[0]}, ${labels[1]} (+${labels.length - 2})`;
}

function getFoodTypePlaceCounts(venueType, areaId) {
  const s = getState();
  const counts = new Map();
  for (const p of s.places || []) {
    if (!p || p.status !== 'approved') continue;
    if (areaId && areaId !== ALL_AREAS_ID && p.areaId !== areaId) continue;
    if ((p.venueType || 'food') !== venueType) continue;
    for (const ft of p.foodTypes || []) {
      counts.set(ft, (counts.get(ft) || 0) + 1);
    }
  }
  return counts;
}

function openFoodTypePickerModal() {
  const s = getState();
  const isDrink = ui.filters.venueType === 'drink';
  const venueFoodTypes = getAllFoodTypes(ui.filters.venueType);
  const validIdSet = new Set(venueFoodTypes.map((ft) => ft.id));
  const draftSelected = new Set(ui.filters.foodTypes.filter((id) => validIdSet.has(id)));
  const counts = getFoodTypePlaceCounts(ui.filters.venueType, s.currentAreaId);
  let query = '';

  const renderGridHtml = () => {
    const normQ = normalizeSearchText(query);
    const filtered = normQ
      ? venueFoodTypes.filter((ft) => normalizeSearchText(ft.label).includes(normQ))
      : venueFoodTypes;
    if (!filtered.length) {
      return `<div class="ft-modal-empty">Không tìm thấy loại ${isDrink ? 'đồ uống' : 'món'} nào khớp "<strong>${escapeHtml(query.trim())}</strong>".</div>`;
    }
    return filtered
      .map((ft) => {
        const active = draftSelected.has(ft.id);
        const count = counts.get(ft.id) || 0;
        return `
          <button type="button" class="ft-modal-chip ${active ? 'active' : ''} ${count === 0 ? 'is-empty' : ''}" data-modal-ft="${escapeHtml(ft.id)}" aria-pressed="${active ? 'true' : 'false'}">
            <span>${active ? '✓ ' : ''}${escapeHtml(ft.label)}</span>
            ${count > 0 ? `<span class="ft-chip-count tabular">${count}</span>` : ''}
          </button>`;
      })
      .join('');
  };

  ui.foodTypeModalOpen = true;
  openModal(`
    <div class="modal-head">
      <div>
        <h3 class="modal-title">${isDrink ? 'Chọn loại đồ uống' : 'Chọn loại món ăn'}</h3>
        <p style="font-size:13px;color:var(--ink-secondary)">Có thể chọn 1 hoặc nhiều loại · nhấn <strong>Xong</strong> để áp dụng</p>
      </div>
      <button class="modal-close" type="button" data-close-modal aria-label="Đóng">✕</button>
    </div>
    <div class="ft-modal-body">
      <input class="input" id="ft-modal-search" type="search" placeholder="${isDrink ? 'Tìm nhanh: cà phê, trà sữa...' : 'Tìm nhanh: thịt bò, lẩu, bánh cuốn...'}" autocomplete="off">
      <div class="ft-modal-meta">
        <span id="ft-modal-count-label" class="tabular">${venueFoodTypes.length} loại có sẵn</span>
        <span id="ft-modal-selected-label" class="tabular">${draftSelected.size ? `${draftSelected.size} đã chọn` : 'Đang lọc: Tất cả'}</span>
      </div>
      <div class="ft-modal-grid" id="ft-modal-grid">${renderGridHtml()}</div>
      <div class="ft-modal-actions">
        <button class="btn btn-secondary" id="ft-modal-clear" type="button">Tất cả (bỏ lọc)</button>
        <button class="btn btn-primary" id="ft-modal-apply" type="button">${draftSelected.size ? `Xong (${draftSelected.size})` : 'Xong'}</button>
      </div>
    </div>
  `);

  const gridEl = document.getElementById('ft-modal-grid');
  const countLabelEl = document.getElementById('ft-modal-count-label');
  const selectedLabelEl = document.getElementById('ft-modal-selected-label');
  const applyBtn = document.getElementById('ft-modal-apply');
  const clearBtn = document.getElementById('ft-modal-clear');
  const searchEl = document.getElementById('ft-modal-search');

  const syncModalMeta = () => {
    const normQ = normalizeSearchText(query);
    const shownCount = normQ
      ? venueFoodTypes.filter((ft) => normalizeSearchText(ft.label).includes(normQ)).length
      : venueFoodTypes.length;
    if (countLabelEl) {
      countLabelEl.textContent = normQ
        ? `Hiện ${shownCount} / ${venueFoodTypes.length} loại`
        : `${venueFoodTypes.length} loại có sẵn`;
    }
    if (selectedLabelEl) {
      selectedLabelEl.textContent = draftSelected.size
        ? `${draftSelected.size} đã chọn`
        : 'Đang lọc: Tất cả';
    }
    if (applyBtn) {
      applyBtn.textContent = draftSelected.size ? `Xong (${draftSelected.size})` : 'Xong';
    }
  };

  const bindChips = () => {
    gridEl?.querySelectorAll('[data-modal-ft]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.modalFt;
        if (draftSelected.has(id)) draftSelected.delete(id);
        else draftSelected.add(id);
        const active = draftSelected.has(id);
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        const label = getFoodTypeLabel(id, s.customFoodTypes);
        const count = counts.get(id) || 0;
        btn.innerHTML = `<span>${active ? '✓ ' : ''}${escapeHtml(label)}</span>${count > 0 ? `<span class="ft-chip-count tabular">${count}</span>` : ''}`;
        syncModalMeta();
      });
    });
  };

  bindChips();

  searchEl?.addEventListener('input', (e) => {
    query = e.target.value;
    if (gridEl) {
      gridEl.innerHTML = renderGridHtml();
      bindChips();
    }
    syncModalMeta();
  });

  clearBtn?.addEventListener('click', () => {
    ui.filters.foodTypes = [];
    ui.wheelResult = null;
    closeModal();
    renderPickView();
  });

  applyBtn?.addEventListener('click', () => {
    ui.filters.foodTypes = [...draftSelected];
    ui.wheelResult = null;
    closeModal();
    renderPickView();
  });
}

function renderPickView() {
  const root = document.getElementById('view-pick');
  const s = getState();
  const area = getCurrentArea();
  const vip = isVipActive();
  const antiDays = getAntiRepeatDays(ui.filters.customDays);
  const results = getFilteredForPick();
  const activeSlotObj = MEAL_SLOTS.find((m) => m.id === ui.filters.slot) || MEAL_SLOTS[0];
  const venueFoodTypes = getAllFoodTypes(ui.filters.venueType);
  const validSelectedCount = ui.filters.foodTypes.filter((id) =>
    venueFoodTypes.some((ft) => ft.id === id)
  ).length;
  const foodTypeSummary = getSelectedFoodTypeSummary(ui.filters.foodTypes, venueFoodTypes, s.customFoodTypes);
  const isDrink = ui.filters.venueType === 'drink';
  const extraCount =
    (ui.filters.onlyOpen ? 1 : 0) +
    ui.filters.tags.length +
    (ui.filters.priceTier !== 'all' ? 1 : 0) +
    (ui.filters.street !== 'all' ? 1 : 0);

  root.innerHTML = `
    <div class="hero-card">
      <div class="hero-headline-row">
        <div>
          <h1 class="hero-title">${isDrink ? 'Hôm nay uống gì' : 'Hôm nay ăn gì'} ở ${escapeHtml(area.ward)}?</h1>
          <p class="hero-sub">${escapeHtml(activeSlotObj.desc)} · Chọn quán ăn hoặc quán nước rồi chốt nhanh theo loại món.</p>
        </div>
        <button class="btn btn-soft btn-sm" id="btn-quick-surprise" type="button">Gợi ý bất ngờ 1 quán</button>
      </div>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
        <div class="slot-tabs" role="tablist" aria-label="Loại hình quán">
          ${VENUE_TYPES.map(
            (vt) => `<button class="slot-tab ${ui.filters.venueType === vt.id ? 'active' : ''}" data-venuetype="${vt.id}" role="tab" type="button">${vt.label}</button>`
          ).join('')}
        </div>
        <div class="slot-tabs" role="tablist" aria-label="Khung giờ phục vụ">
          ${MEAL_SLOTS.map(
            (m) => `
            <button class="slot-tab ${ui.filters.slot === m.id ? 'active' : ''}" data-slot="${m.id}" role="tab" type="button">
              <span>${m.label}</span>
              ${m.id === nowSlot ? '<span class="now-tag">Giờ này</span>' : ''}
            </button>`
          ).join('')}
        </div>
      </div>
    </div>

    <div class="picker-layout">
      <aside class="surface-card filter-panel" aria-label="Chọn loại món và bộ lọc">
        <div class="foodtype-picker-row">
          <button class="foodtype-trigger-btn ${validSelectedCount ? 'has-selection' : ''}" id="btn-open-foodtype-picker" type="button" aria-haspopup="dialog" title="${escapeHtml(foodTypeSummary)}">
            <span class="ft-trigger-label">${isDrink ? 'Loại đồ uống' : 'Loại món'}:</span>
            <span class="ft-trigger-value">${escapeHtml(foodTypeSummary)}</span>
            ${validSelectedCount ? `<span class="badge badge-food ft-trigger-count tabular">${validSelectedCount}</span>` : ''}
            <svg class="ft-trigger-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
          </button>
        </div>

        <div>
          <div class="filter-group-label">
            <span>Hình thức phục vụ / Ship</span>
          </div>
          <div class="chip-row">
            ${DELIVERY_FILTERS.map((df) => {
              const active = (ui.filters.deliveryFilter || 'all') === df.id;
              return `<button class="chip ${active ? 'active' : ''}" data-delivery-filter="${df.id}" type="button">${escapeHtml(df.label)}</button>`;
            }).join('')}
          </div>
        </div>

        <div class="fresh-switch-card" style="background:var(--bg-surface);border-color:var(--border-strong)">
          <div>
            <div class="fresh-switch-title">Quán gần tôi nhất</div>
            <div class="fresh-switch-desc">${ui.filters.sortByNearest && ui.userLocation
              ? 'Đang xếp quán gần vị trí bạn nhất (chỉ lưu tạm trên máy)'
              : 'Bật GPS tùy chọn để tính km thật &amp; ưu tiên quán gần'}</div>
          </div>
          <button class="btn ${ui.filters.sortByNearest && ui.userLocation ? 'btn-jade' : 'btn-secondary'} btn-sm" id="btn-near-me" type="button" ${ui.nearMeLoading ? 'disabled' : ''}>
            ${ui.nearMeLoading ? 'Đang lấy...' : ui.filters.sortByNearest && ui.userLocation ? 'Đang bật' : 'Bật GPS'}
          </button>
        </div>

        <div class="fresh-switch-card">
          <div>
            <div class="fresh-switch-title">Chế độ Đổi gió (Chống ngán)</div>
            <div class="fresh-switch-desc">Ẩn quán vừa đi trong <strong class="tabular">${antiDays} ngày</strong> gần đây, ưu tiên quán chưa thử</div>
          </div>
          <button class="toggle ${ui.filters.freshMode ? 'on' : ''}" id="toggle-fresh" type="button" role="switch" aria-checked="${ui.filters.freshMode}" aria-label="Bật tắt chế độ Đổi gió"></button>
        </div>

        ${vip && ui.filters.freshMode ? `
          <div class="field">
            <label for="vip-days-select">Tùy chỉnh chống ngán ${isFreeLaunchMode() ? '(VIP đang phát triển · Free)' : '(VIP)'}</label>
            <select class="select" id="vip-days-select">
              <option value="7" ${antiDays === 7 ? 'selected' : ''}>Ẩn quán đi trong 7 ngày</option>
              <option value="14" ${antiDays === 14 ? 'selected' : ''}>Ẩn quán đi trong 14 ngày</option>
              <option value="30" ${antiDays === 30 ? 'selected' : ''}>Ẩn quán đi trong 30 ngày</option>
            </select>
          </div>` : ''}

        <details class="more-filters" id="more-filters-box" ${ui.moreFiltersOpen || extraCount > 0 ? 'open' : ''}>
          <summary>
            <span>Lọc thêm (giờ mở, đỗ xe, giá, phố)</span>
            <span class="badge ${extraCount ? 'badge-fav' : 'badge-neutral'}">${extraCount ? `${extraCount} đang bật` : 'Tùy chọn'}</span>
          </summary>
          <div class="more-filters-body">
            <div class="chip-row">
              <button class="chip chip-jade ${ui.filters.onlyOpen ? 'active' : ''}" id="chip-open-now" type="button">Đang mở lúc này</button>
              ${QUICK_TAGS.filter((t) => !t.venueType || t.venueType === ui.filters.venueType)
                .map((t) => {
                  const locked = t.vip && !vip;
                  const active = ui.filters.tags.includes(t.id);
                  return `<button class="chip ${active ? 'active' : ''} ${locked ? 'vip-locked' : ''}" data-tag="${t.id}" data-vip="${t.vip ? '1' : '0'}" type="button">${t.label}${locked ? ' · VIP' : ''}</button>`;
                })
                .join('')}
            </div>

            <div class="form-grid cols-2">
              <div class="field">
                <label for="filter-price">Tầm giá</label>
                <select class="select" id="filter-price">
                  ${PRICE_TIERS.map((pt) => `<option value="${pt.id}" ${ui.filters.priceTier === pt.id ? 'selected' : ''}>${pt.label}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label for="filter-street">Tuyến phố</label>
                <select class="select" id="filter-street">
                  <option value="all">Tất cả tuyến phố</option>
                  ${area.streets.map((st) => `<option value="${escapeHtml(st)}" ${ui.filters.street === st ? 'selected' : ''}>${escapeHtml(st)}</option>`).join('')}
                </select>
              </div>
            </div>
          </div>
        </details>

        <div class="filter-summary">
          <span>Tìm thấy <strong class="tabular">${results.length}</strong> quán phù hợp</span>
          <button class="btn btn-secondary btn-sm" id="btn-reset-filters" type="button">Xóa lọc</button>
        </div>
      </aside>

      <div>
        <div class="mode-bar" role="tablist" aria-label="Cách chọn quán">
          <button class="mode-btn ${ui.pickMode === 'list' ? 'active' : ''}" data-mode="list" type="button">Gợi ý nhanh</button>
          <button class="mode-btn ${ui.pickMode === 'wheel' ? 'active' : ''}" data-mode="wheel" type="button">Quay may mắn</button>
          ${s.config.featureFlags.swipeMode ? `<button class="mode-btn ${ui.pickMode === 'swipe' ? 'active' : ''}" data-mode="swipe" type="button">Vuốt thẻ</button>` : ''}
          ${s.config.featureFlags.coupleMatch ? `<button class="mode-btn ${ui.pickMode === 'couple' ? 'active' : ''}" data-mode="couple" type="button">Cặp đôi</button>` : ''}
        </div>
        <div id="pick-stage"></div>
      </div>
    </div>

    <p class="muted-foot">
      Dữ liệu quán ngon &amp; bình luận ${area.id === ALL_AREAS_ID ? 'trên <strong>Bacninh.food</strong>' : `tại <strong>${escapeHtml(area.ward)}</strong>`} được cộng đồng cùng đóng góp và đồng bộ trực tiếp trên <strong>Firebase</strong>. Biết quán ngon? Ghé mục <strong>Đóng góp</strong> để chia sẻ ngay!
    </p>
  `;

  // Bind controls
  root.querySelectorAll('[data-venuetype]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.filters.venueType = btn.dataset.venuetype;
      ui.filters.foodTypes = [];
      ui.filters.tags = [];
      ui.wheelResult = null;
      ui.wheelRerollsUsed = 0;
      renderPickView();
    });
  });

  root.querySelectorAll('.slot-tab[data-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.filters.slot = btn.dataset.slot;
      ui.wheelResult = null;
      ui.wheelRerollsUsed = 0;
      renderPickView();
    });
  });

  root.querySelector('#btn-open-foodtype-picker')?.addEventListener('click', () => {
    openFoodTypePickerModal();
  });

  root.querySelector('#more-filters-box')?.addEventListener('toggle', (e) => {
    ui.moreFiltersOpen = e.currentTarget.open;
  });

  root.querySelector('#btn-near-me')?.addEventListener('click', toggleNearMe);

  root.querySelector('#toggle-fresh')?.addEventListener('click', () => {
    ui.filters.freshMode = !ui.filters.freshMode;
    ui.wheelResult = null;
    renderPickView();
  });

  root.querySelector('#vip-days-select')?.addEventListener('change', (e) => {
    ui.filters.customDays = Number(e.target.value);
    renderPickView();
  });

  root.querySelector('#chip-open-now')?.addEventListener('click', () => {
    ui.filters.onlyOpen = !ui.filters.onlyOpen;
    renderPickView();
  });

  root.querySelectorAll('[data-delivery-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.filters.deliveryFilter = btn.dataset.deliveryFilter || 'all';
      ui.wheelResult = null;
      renderPickView();
    });
  });

  root.querySelectorAll('[data-tag]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.vip === '1' && !isVipActive()) {
        showToast('Bộ lọc này dành cho hội viên VIP — chuyển vai trò VIP hoặc nâng cấp để mở khóa!', 'warn');
        switchView('vip');
        return;
      }
      const id = btn.dataset.tag;
      const idx = ui.filters.tags.indexOf(id);
      if (idx >= 0) ui.filters.tags.splice(idx, 1);
      else ui.filters.tags.push(id);
      ui.wheelResult = null;
      renderPickView();
    });
  });

  root.querySelector('#filter-price')?.addEventListener('change', (e) => {
    ui.filters.priceTier = e.target.value;
    ui.wheelResult = null;
    renderPickView();
  });

  root.querySelector('#filter-street')?.addEventListener('change', (e) => {
    ui.filters.street = e.target.value;
    ui.wheelResult = null;
    renderPickView();
  });

  root.querySelector('#btn-reset-filters')?.addEventListener('click', () => {
    ui.filters.foodTypes = [];
    ui.filters.deliveryFilter = 'all';
    ui.filters.priceTier = 'all';
    ui.filters.street = 'all';
    ui.filters.tags = [];
    ui.filters.onlyOpen = false;
    ui.filters.freshMode = false;
    ui.wheelResult = null;
    renderPickView();
  });

  root.querySelector('#btn-quick-surprise')?.addEventListener('click', () => {
    if (!results.length) {
      showToast('Chưa có quán nào khớp bộ lọc — thử tắt bớt tiêu chí nhé!');
      return;
    }
    const pick = results[Math.floor(Math.random() * results.length)];
    choosePlace(pick);
  });

  root.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.pickMode = btn.dataset.mode;
      renderPickView();
    });
  });

  // Render active stage
  const stage = root.querySelector('#pick-stage');
  if (ui.pickMode === 'list') {
    if (!results.length) {
      const totalApprovedInArea = s.places.filter(
        (p) => p.status === 'approved' && (!s.currentAreaId || s.currentAreaId === ALL_AREAS_ID || p.areaId === s.currentAreaId)
      ).length;
      if (!ui.cloudPlacesLoaded) {
        stage.innerHTML = `<div class="empty-state"><h3>Đang tải danh sách quán...</h3><p>Đang đồng bộ dữ liệu trực tiếp từ Firebase.</p></div>`;
      } else if (totalApprovedInArea === 0) {
        stage.innerHTML = `
          <div class="empty-state">
            <h3>${area.id === ALL_AREAS_ID ? 'Sẵn sàng đón quán ngon đầu tiên!' : `Sẵn sàng đón quán ngon đầu tiên tại ${escapeHtml(area.ward)}!`}</h3>
            <p>Web đã chính thức đi vào hoạt động với dữ liệu sạch. Hãy đóng góp quán quen đầu tiên của bạn cho cộng đồng nhé.</p>
            <button class="btn btn-primary" id="stage-first-submit" type="button">Đóng góp quán đầu tiên</button>
          </div>`;
        stage.querySelector('#stage-first-submit')?.addEventListener('click', () => switchView('submit'));
      } else {
        stage.innerHTML = `
          <div class="empty-state">
            <h3>Chưa có quán nào khớp hết tiêu chí</h3>
            <p>Thử chọn thêm loại món khác, tắt "Đang mở lúc này" hoặc tắt chế độ Đổi gió nhé.</p>
            <button class="btn btn-primary btn-sm" id="stage-reset-btn" type="button">Xem tất cả quán trong khung giờ</button>
          </div>`;
        stage.querySelector('#stage-reset-btn')?.addEventListener('click', () => {
          ui.filters.foodTypes = [];
          ui.filters.deliveryFilter = 'all';
          ui.filters.priceTier = 'all';
          ui.filters.street = 'all';
          ui.filters.tags = [];
          ui.filters.onlyOpen = false;
          ui.filters.freshMode = false;
          renderPickView();
        });
      }
    } else {
      const top = results.slice(0, 3);
      stage.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;flex-wrap:wrap">
          <span style="font-size:13px;font-weight:700;color:var(--ink-secondary)">Top ${top.length} quán hợp nhất để chốt nhanh (không bị ngợp)</span>
          ${results.length > 3 ? `<button class="btn btn-secondary btn-sm" id="btn-see-all-explore" type="button">Xem đủ ${results.length} quán</button>` : ''}
        </div>
        <div class="spotlight-grid ${top.length > 1 ? 'cols-3' : ''}">
          ${top.map((p, i) => renderPlaceCard(p, { hero: i === 0 })).join('')}
        </div>`;
      bindPlaceActions(stage);
      stage.querySelector('#btn-see-all-explore')?.addEventListener('click', () => {
        ui.exploreFilters.slot = ui.filters.slot;
        switchView('explore');
      });
    }
  } else if (ui.pickMode === 'wheel') {
    const maxRerolls = s.config.wheelMaxRerolls;
    const left = Math.max(0, maxRerolls - ui.wheelRerollsUsed);
    stage.innerHTML = `
      <div class="surface-card wheel-wrap">
        <div>
          <h3 style="font-size:19px;font-weight:800">Vòng quay may mắn</h3>
          <p style="font-size:13.5px;color:var(--ink-secondary);margin-top:2px" id="wheel-sub-info">
            Chỉ quay trong <strong class="tabular">${Math.min(results.length, 8)}</strong> quán hợp bộ lọc · ${isVipActive() ? (isFreeLaunchMode() ? 'VIP đang phát triển · Free — quay không giới hạn' : 'VIP không giới hạn lượt đổi') : `Còn <strong class="tabular" id="wheel-left-count">${left}</strong>/${maxRerolls} lượt quay đổi gió`}
          </p>
        </div>
        <div class="wheel-stage">
          <div class="wheel-pointer" aria-hidden="true"></div>
          <canvas id="lucky-wheel-canvas" class="wheel-canvas" width="520" height="520"></canvas>
          <button class="wheel-hub" id="btn-spin-wheel" type="button" ${results.length ? '' : 'disabled'}>QUAY</button>
        </div>
        <div id="wheel-result" class="wheel-result-box">
          ${ui.wheelResult ? renderPlaceCard(ui.wheelResult) : ''}
        </div>
      </div>`;

    const canvas = stage.querySelector('#lucky-wheel-canvas');
    ui.wheelInstance = new LuckyWheel(canvas, results, (picked) => {
      ui.wheelResult = picked;
      const box = stage.querySelector('#wheel-result');
      box.innerHTML = renderPlaceCard(picked);
      bindPlaceActions(box);
      showToast(`Hôm nay ăn "${picked.name}" nhé!`, 'success');
    });
    if (ui.wheelResult) bindPlaceActions(stage.querySelector('#wheel-result'));

    stage.querySelector('#btn-spin-wheel')?.addEventListener('click', () => {
      if (!isVipActive() && ui.wheelResult && ui.wheelRerollsUsed >= maxRerolls) {
        showToast('Hết lượt quay đổi rồi — chốt quán này hoặc mở VIP để quay không giới hạn!', 'warn');
        return;
      }
      if (ui.wheelResult && !isVipActive()) {
        ui.wheelRerollsUsed += 1;
        const leftEl = stage.querySelector('#wheel-left-count');
        if (leftEl) leftEl.textContent = String(Math.max(0, maxRerolls - ui.wheelRerollsUsed));
      }
      ui.wheelInstance.spin();
    });
  } else if (ui.pickMode === 'swipe') {
    renderSwipeDeck(stage, results, {
      onChoose: choosePlace,
      onMarkAte: markAte,
      onDetail: openPlaceDetailModal,
      onReset: () => {
        ui.filters.foodTypes = [];
        ui.filters.deliveryFilter = 'all';
        ui.filters.priceTier = 'all';
        ui.filters.street = 'all';
        ui.filters.tags = [];
        ui.filters.onlyOpen = false;
        ui.filters.freshMode = false;
        renderPickView();
      },
      onSwitchWheel: () => {
        ui.pickMode = 'wheel';
        renderPickView();
      },
    });
  } else if (ui.pickMode === 'couple') {
    renderCoupleMatch(stage, results, {
      onChoose: choosePlace,
      onSwitchWheel: () => {
        ui.pickMode = 'wheel';
        renderPickView();
      },
    });
  }
}

/* ==================== VIEW 2: EXPLORE ==================== */
function renderExploreView() {
  const root = document.getElementById('view-explore');
  const s = getState();
  const area = getCurrentArea();
  const exploreFoodOptions = getAllFoodTypes(ui.exploreFilters.venueType);
  const list = filterPlaces(
    s.places,
    {
      areaId: s.currentAreaId,
      venueType: ui.exploreFilters.venueType,
      slot: ui.exploreFilters.slot,
      foodTypes: ui.exploreFilters.foodType === 'all' ? [] : [ui.exploreFilters.foodType],
      deliveryFilter: ui.exploreFilters.deliveryFilter || 'all',
      street: ui.exploreFilters.street,
      search: ui.exploreFilters.search,
      userLocation: ui.userLocation,
      sortByNearest: ui.filters.sortByNearest,
    },
    getAntiRepeatDays(),
    s.customFoodTypes
  );

  root.innerHTML = `
    <div class="section-header">
      <div>
        <h1 class="section-title">Khám phá quán · ${escapeHtml(area.ward)}</h1>
        <p class="section-sub">Hiện có <strong class="tabular">${list.length}</strong> quán đã duyệt trong bộ lọc này${ui.filters.sortByNearest && ui.userLocation ? ' · ưu tiên gần bạn nhất' : ''}</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn ${ui.filters.sortByNearest && ui.userLocation ? 'btn-jade' : 'btn-secondary'} btn-sm" id="btn-explore-near-me" type="button" ${ui.nearMeLoading ? 'disabled' : ''}>
          ${ui.nearMeLoading ? 'Đang lấy GPS...' : ui.filters.sortByNearest && ui.userLocation ? 'Đang xếp gần nhất' : 'Gần tôi nhất'}
        </button>
        <button class="btn btn-secondary btn-sm" id="btn-explore-area" type="button">Đổi khu vực</button>
      </div>
    </div>

    <div class="search-bar-row">
      <input class="input" id="explore-search" placeholder="Tìm theo tên quán, địa chỉ, loại món..." value="${escapeHtml(ui.exploreFilters.search)}">
      <select class="select" id="explore-venuetype" style="max-width:145px">
        <option value="all" ${ui.exploreFilters.venueType === 'all' ? 'selected' : ''}>Mọi loại hình</option>
        ${VENUE_TYPES.map((vt) => `<option value="${vt.id}" ${ui.exploreFilters.venueType === vt.id ? 'selected' : ''}>${vt.label}</option>`).join('')}
      </select>
      <select class="select" id="explore-delivery" style="max-width:155px">
        ${DELIVERY_FILTERS.map((df) => `<option value="${df.id}" ${(ui.exploreFilters.deliveryFilter || 'all') === df.id ? 'selected' : ''}>${df.id === 'all' ? 'Mọi hình thức' : escapeHtml(df.label)}</option>`).join('')}
      </select>
      <select class="select" id="explore-foodtype" style="max-width:180px">
        <option value="all" ${ui.exploreFilters.foodType === 'all' ? 'selected' : ''}>Mọi loại món / nước</option>
        ${exploreFoodOptions.map((ft) => `<option value="${ft.id}" ${ui.exploreFilters.foodType === ft.id ? 'selected' : ''}>${escapeHtml(ft.label)}</option>`).join('')}
      </select>
      <select class="select" id="explore-slot" style="max-width:145px">
        <option value="all" ${ui.exploreFilters.slot === 'all' ? 'selected' : ''}>Mọi khung giờ</option>
        ${MEAL_SLOTS.map((m) => `<option value="${m.id}" ${ui.exploreFilters.slot === m.id ? 'selected' : ''}>${m.label}</option>`).join('')}
      </select>
      <select class="select" id="explore-street" style="max-width:170px">
        <option value="all" ${ui.exploreFilters.street === 'all' ? 'selected' : ''}>Mọi tuyến phố</option>
        ${area.streets.map((st) => `<option value="${escapeHtml(st)}" ${ui.exploreFilters.street === st ? 'selected' : ''}>${escapeHtml(st)}</option>`).join('')}
      </select>
    </div>

    ${list.length
      ? `<div class="places-grid">${list.map((p) => renderPlaceCard(p)).join('')}</div>`
      : !ui.cloudPlacesLoaded
        ? `<div class="empty-state"><h3>Đang tải danh sách quán...</h3><p>Đang đồng bộ dữ liệu trực tiếp từ Firebase.</p></div>`
        : s.places.filter((p) => p.status === 'approved' && (!s.currentAreaId || s.currentAreaId === ALL_AREAS_ID || p.areaId === s.currentAreaId)).length === 0
          ? `<div class="empty-state"><h3>${area.id === ALL_AREAS_ID ? 'Chưa có quán nào trên Bacninh.food' : `Chưa có quán nào tại ${escapeHtml(area.ward)}`}</h3><p>Hãy là người đầu tiên đóng góp quán ngon thật kèm ảnh &amp; ghim Maps cho cộng đồng!</p><button class="btn btn-primary" id="explore-to-submit" type="button">Đóng góp quán đầu tiên</button></div>`
          : `<div class="empty-state"><h3>Không tìm thấy quán phù hợp</h3><p>Thử đổi từ khóa hoặc đóng góp quán mới bạn biết cho cộng đồng!</p><button class="btn btn-primary btn-sm" id="explore-to-submit" type="button">Đóng góp quán mới</button></div>`}
  `;

  bindPlaceActions(root);
  root.querySelector('#btn-explore-near-me')?.addEventListener('click', toggleNearMe);
  root.querySelector('#btn-explore-area')?.addEventListener('click', openAreaModal);
  root.querySelector('#explore-to-submit')?.addEventListener('click', () => switchView('submit'));

  const searchInput = root.querySelector('#explore-search');
  searchInput?.addEventListener('input', (e) => {
    ui.exploreFilters.search = e.target.value;
    renderExploreView();
    const restored = document.getElementById('explore-search');
    if (restored) {
      restored.focus();
      restored.setSelectionRange(restored.value.length, restored.value.length);
    }
  });

  root.querySelector('#explore-venuetype')?.addEventListener('change', (e) => {
    ui.exploreFilters.venueType = e.target.value;
    ui.exploreFilters.foodType = 'all';
    renderExploreView();
  });

  root.querySelector('#explore-delivery')?.addEventListener('change', (e) => {
    ui.exploreFilters.deliveryFilter = e.target.value;
    renderExploreView();
  });

  root.querySelector('#explore-foodtype')?.addEventListener('change', (e) => {
    ui.exploreFilters.foodType = e.target.value;
    renderExploreView();
  });

  root.querySelector('#explore-slot')?.addEventListener('change', (e) => {
    ui.exploreFilters.slot = e.target.value;
    renderExploreView();
  });

  root.querySelector('#explore-street')?.addEventListener('change', (e) => {
    ui.exploreFilters.street = e.target.value;
    renderExploreView();
  });
}

/* ==================== VIEW 3: SUBMIT ==================== */
function formatSlotsBadges(slotIds) {
  return slotIds
    .map((id) => {
      const label = MEAL_SLOTS.find((m) => m.id === id)?.label || id;
      return `<span class="badge badge-fresh">${label}</span>`;
    })
    .join('');
}

function getSuggestedNextRange(existingRanges) {
  const last = existingRanges[existingRanges.length - 1];
  const lastClose = last ? parseTimeToHour(last.closeTime) : null;
  if (lastClose !== null && lastClose <= 12) {
    return { openTime: '16:30', closeTime: '21:30' };
  }
  if (lastClose !== null && lastClose <= 15) {
    return { openTime: '17:00', closeTime: '21:30' };
  }
  return { openTime: '18:00', closeTime: '22:00' };
}

function parseDraftTimeRanges(draftRanges) {
  const parsed = [];
  for (let i = 0; i < draftRanges.length; i += 1) {
    const openHour = parseTimeToHour(draftRanges[i]?.openTime);
    const closeHour = parseTimeToHour(draftRanges[i]?.closeTime);
    if (openHour === null || closeHour === null) {
      return { valid: false, invalidIndex: i, ranges: [] };
    }
    parsed.push({ openHour, closeHour });
  }
  return { valid: parsed.length > 0, invalidIndex: -1, ranges: parsed };
}

function mountTimeRangeEditor({ listEl, addBtn, previewEl, getRanges, setRanges, idPrefix = 'tr', disabled = false }) {
  function syncPreview() {
    if (!previewEl) return;
    const current = getRanges();
    const { valid, ranges } = parseDraftTimeRanges(current);
    if (!valid) {
      previewEl.innerHTML = '<span>Vui lòng chọn đầy đủ giờ mở cửa và đóng cửa cho mọi cung giờ.</span>';
      return;
    }
    const inferred = inferMealSlotsFromRanges(ranges);
    const has24h = ranges.some((r) => Math.abs(r.openHour - r.closeHour) < 0.001);
    const hasOvernight = !has24h && ranges.some((r) => r.closeHour < r.openHour);
    const extraNote = has24h
      ? '<span class="badge badge-gold">Mở 24/24</span>'
      : hasOvernight
        ? '<span class="badge badge-blue">Qua nửa đêm</span>'
        : '';
    previewEl.innerHTML = `<span>Tự xếp vào khung giờ:</span> ${formatSlotsBadges(inferred)} ${extraNote}`;
  }

  function renderRows() {
    const current = getRanges();
    const showIndex = current.length > 1;
    listEl.innerHTML = current
      .map((row, idx) => {
        const openId = `${idPrefix}-open-${idx}`;
        const closeId = `${idPrefix}-close-${idx}`;
        return `
        <div class="hours-row-item" data-range-index="${idx}">
          ${showIndex ? `
          <div class="hours-row-head">
            <span class="hours-row-label">Cung giờ ${idx + 1}</span>
            <button class="hours-remove-btn" type="button" data-remove-range="${idx}" aria-label="Xóa cung giờ ${idx + 1}" title="Xóa cung giờ này" ${disabled ? 'disabled' : ''}>✕</button>
          </div>` : ''}
          <div class="hours-row">
            <div class="field">
              <label for="${openId}" style="font-size:12px;color:var(--ink-secondary)">Từ giờ (giờ : phút)</label>
              <input class="input time-input" id="${openId}" type="time" required value="${escapeHtml(row.openTime || '')}" data-range-field="openTime" data-range-idx="${idx}" ${disabled ? 'disabled' : ''}>
            </div>
            <span class="hours-arrow" aria-hidden="true">→</span>
            <div class="field">
              <label for="${closeId}" style="font-size:12px;color:var(--ink-secondary)">Đến giờ (giờ : phút)</label>
              <input class="input time-input" id="${closeId}" type="time" required value="${escapeHtml(row.closeTime || '')}" data-range-field="closeTime" data-range-idx="${idx}" ${disabled ? 'disabled' : ''}>
            </div>
          </div>
        </div>`;
      })
      .join('');

    listEl.querySelectorAll('[data-range-field]').forEach((input) => {
      const handleInput = () => {
        const idx = Number(input.dataset.rangeIdx);
        const field = input.dataset.rangeField;
        const next = getRanges().map((item, i) => (i === idx ? { ...item, [field]: input.value } : item));
        setRanges(next);
        syncPreview();
      };
      input.addEventListener('input', handleInput);
      input.addEventListener('change', handleInput);
    });

    listEl.querySelectorAll('[data-remove-range]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (disabled) return;
        const idx = Number(btn.dataset.removeRange);
        const next = getRanges().filter((_, i) => i !== idx);
        if (!next.length) return;
        setRanges(next);
        renderRows();
      });
    });

    if (addBtn) {
      const atMax = current.length >= MAX_OPEN_HOURS_RANGES;
      addBtn.disabled = disabled || atMax;
      addBtn.innerHTML = atMax
        ? `Đã đạt tối đa ${MAX_OPEN_HOURS_RANGES} cung giờ`
        : '<span aria-hidden="true" style="font-size:15px;line-height:1">＋</span> Thêm cung giờ';
    }
    syncPreview();
  }

  addBtn?.addEventListener('click', () => {
    if (disabled) return;
    const current = getRanges();
    if (current.length >= MAX_OPEN_HOURS_RANGES) return;
    const next = [...current, getSuggestedNextRange(current)];
    setRanges(next);
    renderRows();
    const newInput = listEl.querySelector(`[data-range-idx="${next.length - 1}"][data-range-field="openTime"]`);
    newInput?.focus();
  });

  renderRows();
  return { renderRows, syncPreview };
}

function mountOpenDaysEditor({ containerEl, getDays, setDays, disabled = false }) {
  if (!containerEl) return { render: () => {} };

  function normalize(list) {
    const seen = new Set(
      (Array.isArray(list) ? list : [])
        .map((x) => Number(x))
        .filter((n) => Number.isInteger(n) && n >= 0 && n <= 6)
    );
    if (!seen.size) return [...ALL_OPEN_DAYS];
    return ALL_OPEN_DAYS.filter((d) => seen.has(d));
  }

  function render() {
    const current = normalize(getDays());
    setDays(current);
    const isAll = current.length === 7;
    const isWeekdays = current.length === 5 && !current.includes(6) && !current.includes(0);
    const isWeekend = current.length === 2 && current.includes(6) && current.includes(0);
    const summaryText = formatOpenDays({ openDays: current });

    containerEl.innerHTML = `
      <div class="hours-head">
        <label style="margin:0">Ngày mở cửa trong tuần *</label>
        <div class="hours-presets">
          <button class="chip ${isAll ? 'active' : ''}" type="button" data-days-preset="all" style="padding:4px 9px;font-size:11.5px" ${disabled ? 'disabled' : ''}>Cả tuần</button>
          <button class="chip ${isWeekdays ? 'active' : ''}" type="button" data-days-preset="weekdays" style="padding:4px 9px;font-size:11.5px" ${disabled ? 'disabled' : ''}>T2 – T6</button>
          <button class="chip ${isWeekend ? 'active' : ''}" type="button" data-days-preset="weekend" style="padding:4px 9px;font-size:11.5px" ${disabled ? 'disabled' : ''}>Cuối tuần</button>
        </div>
      </div>
      <div class="weekdays-row" role="group" aria-label="Chọn ngày mở cửa trong tuần">
        ${OPEN_DAY_OPTIONS.map((d) => {
          const active = current.includes(d.id);
          const isWknd = d.id === 6 || d.id === 0;
          return `<button type="button" class="weekday-chip ${active ? 'active' : ''} ${isWknd ? 'is-weekend' : ''}" data-open-day="${d.id}" aria-pressed="${active}" title="${d.full}" ${disabled ? 'disabled' : ''}>${d.label}</button>`;
        }).join('')}
      </div>
      <div class="hours-preview">
        <span>Lịch bán:</span>
        <span class="badge ${isWeekend ? 'badge-gold' : isAll ? 'badge-fresh' : 'badge-blue'}">${escapeHtml(summaryText)}</span>
      </div>
    `;

    containerEl.querySelectorAll('[data-days-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (disabled) return;
        const p = btn.dataset.daysPreset;
        if (p === 'all') setDays([...ALL_OPEN_DAYS]);
        else if (p === 'weekdays') setDays([1, 2, 3, 4, 5]);
        else if (p === 'weekend') setDays([6, 0]);
        render();
      });
    });

    containerEl.querySelectorAll('[data-open-day]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (disabled) return;
        const day = Number(btn.dataset.openDay);
        const cur = normalize(getDays());
        if (cur.includes(day)) {
          if (cur.length === 1) {
            showToast('Quán cần mở cửa ít nhất 1 ngày trong tuần!', 'warn');
            return;
          }
          setDays(cur.filter((d) => d !== day));
        } else {
          setDays(normalize([...cur, day]));
        }
        render();
      });
    });
  }

  render();
  return { render };
}

function renderSubmitView() {
  const root = document.getElementById('view-submit');
  const s = getState();
  const area = getCurrentArea();
  const direct = canPublishDirectly();

  root.innerHTML = `
    <div class="section-header">
      <div>
        <h1 class="section-title">Đóng góp quán ngon</h1>
        <p class="section-sub">Cùng cộng đồng làm giàu bản đồ ăn uống ${escapeHtml(area.ward)}</p>
      </div>
      <span class="badge ${direct ? 'badge-fresh' : 'badge-neutral'}">
        ${direct ? 'Quyền hiện tại: Đăng thẳng không chờ duyệt' : 'Quyền hiện tại: Gửi vào hàng chờ duyệt'}
      </span>
    </div>

    <div class="surface-card" style="max-width:740px;margin:0 auto">
      ${s.currentRole === 'guest' ? `
        <div class="preview-note" style="flex-wrap:wrap;justify-content:space-between;align-items:center">
          <span>Bạn đang là <strong>Khách</strong>. Đăng nhập bằng Google để đóng góp quán ngon lên hệ thống!</span>
          <button class="btn btn-primary btn-sm" id="sub-go-login" type="button">Đăng nhập Google</button>
        </div>` : ''}

      <form id="submit-place-form" class="form-grid">
        <div class="field">
          <label>Loại hình quán *</label>
          <div class="venue-switch" id="sub-venue-switch">
            ${VENUE_TYPES.map(
              (vt) => `
              <button type="button" class="venue-btn ${vt.id === 'drink' ? 'drink' : ''} ${ui.draftSubmit.venueType === vt.id ? 'active' : ''}" data-sub-venue="${vt.id}">
                <div class="venue-btn-title">${vt.label}</div>
                <div class="venue-btn-desc">${vt.desc}</div>
              </button>`
            ).join('')}
          </div>
        </div>

        <div class="field">
          <label>Hình thức phục vụ / Ship *</label>
          <div class="delivery-switch" id="sub-delivery-switch">
            ${DELIVERY_MODES.map(
              (dm) => `
              <button type="button" class="delivery-btn ${normalizeDeliveryMode(ui.draftSubmit.deliveryMode) === dm.id ? 'active' : ''}" data-delivery-mode="${dm.id}">
                <div class="delivery-btn-title">${escapeHtml(dm.label)}</div>
                <div class="delivery-btn-desc">${escapeHtml(dm.desc)}</div>
              </button>`
            ).join('')}
          </div>
          <p class="form-hint" id="sub-delivery-hint" style="margin-top:6px;font-size:12px;color:var(--ink-muted)"></p>
        </div>

        <div class="form-grid cols-2">
          <div class="field">
            <label for="sub-name">Tên quán *</label>
            <input class="input" id="sub-name" required placeholder="VD: Phở Bò Hùng Vương / Cà Phê Phin Gỗ">
          </div>
          <div class="field">
            <label for="sub-cuisine" id="sub-cuisine-label">${ui.draftSubmit.venueType === 'drink' ? 'Đồ uống chính *' : 'Món chính *'}</label>
            <input class="input" id="sub-cuisine" required placeholder="${ui.draftSubmit.venueType === 'drink' ? 'VD: Cà phê muối, Trà đào, Sinh tố...' : 'VD: Phở bò, Bún chả, Cơm gà...'}">
          </div>
        </div>

        <div class="form-grid cols-2">
          <div class="field">
            <label for="sub-area">Khu vực / Phường *</label>
            <select class="select" id="sub-area" required>
              ${AREAS.map((a) => `<option value="${a.id}" ${(ui.draftSubmit.areaId || (s.currentAreaId !== ALL_AREAS_ID ? s.currentAreaId : AREAS[0].id)) === a.id ? 'selected' : ''}>${escapeHtml(a.ward)}${a.status !== 'active' ? ' (mở rộng)' : ''}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="sub-address" id="sub-address-label">${normalizeDeliveryMode(ui.draftSubmit.deliveryMode) === 'delivery_only' ? 'Địa chỉ bếp / khu vực giao hàng *' : 'Địa chỉ quán *'}</label>
            <input class="input" id="sub-address" required placeholder="${normalizeDeliveryMode(ui.draftSubmit.deliveryMode) === 'delivery_only' ? 'VD: Bếp tại đường Hùng Vương, nhận ship nội thành' : 'VD: Số 125 đường Hùng Vương, tên phường/xã'}">
          </div>
        </div>

        <div class="form-grid cols-2">
          <div class="field" id="sub-parking-field">
            <label for="sub-parking">Chỗ để xe *</label>
            <select class="select" id="sub-parking">
              ${PARKING_OPTIONS.map((pk) => `<option value="${pk.id}">${escapeHtml(pk.label)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="sub-phone" id="sub-phone-label">${normalizeDeliveryMode(ui.draftSubmit.deliveryMode) === 'none' ? 'Số điện thoại liên hệ (không bắt buộc)' : 'Số điện thoại đặt ship (khuyên nhập)'}</label>
            <input class="input tabular" id="sub-phone" type="tel" placeholder="VD: 0912 345 678">
          </div>
        </div>

        <div class="field">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <label id="sub-foodtype-label" style="margin:0">${ui.draftSubmit.venueType === 'drink' ? 'Loại đồ uống (chọn 1 hoặc nhiều) *' : 'Loại món ăn (chọn 1 hoặc nhiều) *'}</label>
            <span class="badge badge-neutral" id="sub-foodtype-count">0 đã chọn</span>
          </div>
          <div class="foodtype-checklist-box">
            <div class="foodtype-checklist" id="sub-foodtype-list"></div>
            <div class="foodtype-custom-row">
              <input class="input" id="sub-custom-foodtype" placeholder="Không có trong danh sách? Tự thêm (VD: Thịt dê, Matcha...)">
              <button class="btn btn-secondary btn-sm" id="sub-add-foodtype-btn" type="button">+ Thêm</button>
            </div>
          </div>
        </div>

        <div class="field">
          <div class="hours-box">
            <div class="hours-head">
              <label style="margin:0">Giờ phục vụ của quán (có thể thêm nhiều cung giờ) *</label>
              <div class="hours-presets">
                <button class="chip" type="button" data-hours-preset="06:00-10:30" style="padding:4px 9px;font-size:11.5px">Sáng</button>
                <button class="chip" type="button" data-hours-preset="06:00-10:00|17:00-21:00" style="padding:4px 9px;font-size:11.5px">Sáng + Tối</button>
                <button class="chip" type="button" data-hours-preset="07:00-22:00" style="padding:4px 9px;font-size:11.5px">Cả ngày</button>
                <button class="chip" type="button" data-hours-preset="00:00-00:00" style="padding:4px 9px;font-size:11.5px">Mở 24/24</button>
              </div>
            </div>
            <div class="hours-list" id="sub-hours-list"></div>
            <button class="hours-add-btn" id="sub-add-hours" type="button">
              <span aria-hidden="true" style="font-size:15px;line-height:1">＋</span> Thêm cung giờ
            </button>
            <div class="hours-preview" id="sub-hours-preview"></div>
          </div>
        </div>

        <div class="field">
          <div class="hours-box" id="sub-open-days-box"></div>
        </div>

        <div class="form-grid cols-2">
          <div class="field">
            <label for="sub-pmin">Giá thấp nhất (đ)</label>
            <input class="input tabular" id="sub-pmin" type="number" value="30000" step="5000" min="5000">
          </div>
          <div class="field">
            <label for="sub-pmax">Giá cao nhất (đ)</label>
            <input class="input tabular" id="sub-pmax" type="number" value="55000" step="5000" min="10000">
          </div>
        </div>

        <div class="field">
          <label>Đặc điểm quán</label>
          <div class="chip-row" id="sub-tags"></div>
        </div>

        <div class="field">
          <div class="upload-box" id="sub-upload-box">
            <div class="upload-header-row">
              <label style="margin:0">Ảnh thật của quán (1 ảnh bìa + tối đa 02 ảnh quán) *</label>
              <span class="badge badge-neutral" id="sub-photo-count">0/${MAX_PLACE_PHOTOS} ảnh</span>
            </div>
            <div class="upload-slot-grid has-double">
              <div class="upload-slot-card">
                <div class="upload-slot-head">
                  <span class="upload-slot-title">1. Ảnh bìa *</span>
                  <span class="badge badge-fav">Hiển thị chính</span>
                </div>
                <div id="sub-cover-slot"></div>
                <input id="sub-cover-input" type="file" accept="image/*" style="display:none">
                <span class="upload-hint">Ảnh món ăn / đại diện sẽ hiện trên thẻ quán, vòng quay &amp; vuốt thẻ.</span>
              </div>
              <div class="upload-slot-card">
                <div class="upload-slot-head">
                  <span class="upload-slot-title">2. Ảnh quán (tối đa 02 ảnh)</span>
                  <span class="badge badge-neutral">Tùy chọn</span>
                </div>
                <div class="venue-slot-subgrid">
                  <div>
                    <div id="sub-venue-slot"></div>
                    <input id="sub-venue-input" type="file" accept="image/*" style="display:none">
                  </div>
                  <div>
                    <div id="sub-venue2-slot"></div>
                    <input id="sub-venue2-input" type="file" accept="image/*" style="display:none">
                  </div>
                </div>
                <span class="upload-hint">Ảnh mặt tiền, không gian hoặc menu để mọi người dễ nhận ra.</span>
              </div>
            </div>
            <p class="upload-hint">Tự động nén gọn (dưới ~195 KB/ảnh) để tải nhanh trên 4G và lưu trực tiếp cùng thông tin quán trên <strong>Firebase Firestore</strong>.</p>
          </div>
        </div>

        <div class="field">
          <div class="location-box">
            <label for="sub-maps-input" id="sub-maps-label" style="margin:0">${normalizeDeliveryMode(ui.draftSubmit.deliveryMode) === 'delivery_only' ? 'Vị trí bếp / khu vực giao hàng trên Google Maps (bắt buộc) *' : 'Vị trí quán trên Google Maps (bắt buộc) *'}</label>
            <div class="location-actions">
              <button class="btn btn-jade btn-sm" id="sub-gps-btn" type="button">Lấy vị trí hiện tại (GPS)</button>
              <a class="btn btn-secondary btn-sm" href="${buildMapsExploreUrl(area.id === ALL_AREAS_ID ? area.province : `${area.ward}, ${area.province}`)}" target="_blank" rel="noopener noreferrer">Mở Google Maps lấy link</a>
            </div>
            <input class="input" id="sub-maps-input" placeholder="Dán link Google Maps (maps.app.goo.gl/...) hoặc tọa độ 21.2731, 106.1946" value="${escapeHtml(ui.draftSubmit.locationInput)}">
            <div id="sub-location-status"></div>
            <p class="upload-hint">Đứng ngay tại quán: bấm <strong>GPS</strong> là xong trong 1 chạm. Ngồi nhà: mở Google Maps → chọn quán → <strong>Chia sẻ → Sao chép liên kết</strong> rồi dán vào đây.</p>
          </div>
        </div>

        <div class="field">
          <label for="sub-reason">1 câu lý do nên thử *</label>
          <textarea class="textarea" id="sub-reason" required placeholder="VD: Nước dùng thanh, cô chủ nhiệt tình, đi sáng cuối tuần rất thích..."></textarea>
        </div>

        <button class="btn btn-primary btn-lg btn-block" type="submit">
          ${direct ? 'Đăng quán ngay lên bản đồ' : 'Gửi quán chờ Admin / Thổ địa duyệt'}
        </button>
      </form>
    </div>
  `;

  root.querySelector('#sub-go-login')?.addEventListener('click', () => {
    ui.authError = '';
    switchView('account');
  });
  root.querySelector('#sub-area')?.addEventListener('change', (e) => {
    ui.draftSubmit.areaId = e.target.value;
  });

  const uploadBox = root.querySelector('#sub-upload-box');
  const photoCountBadge = root.querySelector('#sub-photo-count');
  const coverSlot = root.querySelector('#sub-cover-slot');
  const venueSlot = root.querySelector('#sub-venue-slot');
  const venue2Slot = root.querySelector('#sub-venue2-slot');
  const coverInput = root.querySelector('#sub-cover-input');
  const venueInput = root.querySelector('#sub-venue-input');
  const venue2Input = root.querySelector('#sub-venue2-input');

  function renderSinglePhotoSlot(slotEl, inputEl, imgObj, slotKey, labelText) {
    if (!imgObj) {
      slotEl.innerHTML = `
        <button type="button" class="upload-slot-empty" style="width:100%" data-pick-slot="${slotKey}">
          <strong style="color:var(--ink-primary)">Chụp / chọn ${labelText}</strong>
          <span>JPG, PNG, WebP</span>
        </button>`;
      slotEl.querySelector('[data-pick-slot]')?.addEventListener('click', () => inputEl.click());
      return;
    }
    slotEl.innerHTML = `
      <div class="upload-thumb" style="margin-bottom:6px">
        <img src="${imgObj.dataUrl}" alt="${labelText}">
        <span class="upload-thumb-meta tabular">${imgObj.sizeKB} KB</span>
        <button type="button" class="upload-remove-btn" data-clear-slot="${slotKey}" aria-label="Xóa ${labelText}">✕</button>
      </div>
      <button type="button" class="btn btn-secondary btn-sm btn-block" data-pick-slot="${slotKey}">Đổi ${labelText}</button>`;
    slotEl.querySelector('[data-clear-slot]')?.addEventListener('click', () => {
      ui.draftSubmit[slotKey] = null;
      syncPhotoUI();
    });
    slotEl.querySelector('[data-pick-slot]')?.addEventListener('click', () => inputEl.click());
  }

  function syncPhotoUI() {
    const count =
      (ui.draftSubmit.coverImage ? 1 : 0) +
      (ui.draftSubmit.venueImage ? 1 : 0) +
      (ui.draftSubmit.venueImage2 ? 1 : 0);
    photoCountBadge.textContent = `${count}/${MAX_PLACE_PHOTOS} ảnh`;
    photoCountBadge.className = `badge ${ui.draftSubmit.coverImage ? 'badge-fresh' : 'badge-neutral'}`;
    renderSinglePhotoSlot(coverSlot, coverInput, ui.draftSubmit.coverImage, 'coverImage', 'ảnh bìa');
    renderSinglePhotoSlot(venueSlot, venueInput, ui.draftSubmit.venueImage, 'venueImage', 'ảnh quán 1');
    renderSinglePhotoSlot(venue2Slot, venue2Input, ui.draftSubmit.venueImage2, 'venueImage2', 'ảnh quán 2');
  }

  async function handleSlotFileChange(e, slotKey, labelText) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      ui.draftSubmit[slotKey] = await compressImageFile(file, { maxWidth: 800, quality: 0.72 });
      syncPhotoUI();
      showToast(`Đã tải ${labelText} (${ui.draftSubmit[slotKey].sizeKB} KB).`, 'success');
    } catch (err) {
      showToast(err.message || `Không xử lý được ${labelText}.`, 'warn');
    }
  }

  coverInput?.addEventListener('change', (e) => handleSlotFileChange(e, 'coverImage', 'ảnh bìa'));
  venueInput?.addEventListener('change', (e) => handleSlotFileChange(e, 'venueImage', 'ảnh quán 1'));
  venue2Input?.addEventListener('change', (e) => handleSlotFileChange(e, 'venueImage2', 'ảnh quán 2'));
  syncPhotoUI();

  const mapsInput = root.querySelector('#sub-maps-input');
  const locStatusBox = root.querySelector('#sub-location-status');
  const gpsBtn = root.querySelector('#sub-gps-btn');

  function syncLocationUI(showEmptyError = false) {
    const raw = ui.draftSubmit.locationInput;
    if (!raw.trim()) {
      ui.draftSubmit.locationResult = null;
      locStatusBox.innerHTML = showEmptyError
        ? '<div class="location-status err">Bạn cần gắn link Google Maps hoặc bấm Lấy vị trí hiện tại (GPS).</div>'
        : '';
      return;
    }
    const parsed = parseGoogleMapsInput(raw);
    ui.draftSubmit.locationResult = parsed;
    if (parsed.valid) {
      const coordText =
        Number.isFinite(parsed.location.lat) && Number.isFinite(parsed.location.lng)
          ? ` (${parsed.location.lat}, ${parsed.location.lng})`
          : '';
      locStatusBox.innerHTML = `
        <div class="location-status ok">
          <span>Đã gắn vị trí hợp lệ${coordText}</span>
          <a href="${escapeHtml(parsed.location.mapsUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--jade);text-decoration:underline;font-weight:700">Xem trước Maps</a>
        </div>`;
    } else {
      locStatusBox.innerHTML = `<div class="location-status err">${escapeHtml(parsed.error)}</div>`;
    }
  }

  mapsInput?.addEventListener('input', (e) => {
    ui.draftSubmit.locationInput = e.target.value;
    syncLocationUI(false);
  });

  gpsBtn?.addEventListener('click', async () => {
    if (ui.draftSubmit.gpsLoading) return;
    ui.draftSubmit.gpsLoading = true;
    const origText = gpsBtn.textContent;
    gpsBtn.disabled = true;
    gpsBtn.textContent = 'Đang lấy GPS...';
    try {
      const loc = await getCurrentGpsPosition();
      ui.draftSubmit.locationInput = `${loc.lat}, ${loc.lng}`;
      mapsInput.value = ui.draftSubmit.locationInput;
      ui.draftSubmit.locationResult = { valid: true, location: loc };
      syncLocationUI(false);
      showToast('Đã lấy tọa độ GPS chính xác!', 'success');
    } catch (err) {
      showToast(err.message || 'Không lấy được vị trí GPS.', 'warn');
    } finally {
      ui.draftSubmit.gpsLoading = false;
      gpsBtn.disabled = false;
      gpsBtn.textContent = origText;
    }
  });
  syncLocationUI(false);

  const foodListEl = root.querySelector('#sub-foodtype-list');
  const foodLabelEl = root.querySelector('#sub-foodtype-label');
  const foodCountEl = root.querySelector('#sub-foodtype-count');
  const cuisineLabelEl = root.querySelector('#sub-cuisine-label');
  const cuisineInputEl = root.querySelector('#sub-cuisine');
  const tagsBoxEl = root.querySelector('#sub-tags');
  const customInputEl = root.querySelector('#sub-custom-foodtype');
  const addCustomBtn = root.querySelector('#sub-add-foodtype-btn');

  function syncVenueDependentUI() {
    const vt = ui.draftSubmit.venueType;
    const isDrinkVenue = vt === 'drink';
    root.querySelectorAll('[data-sub-venue]').forEach((b) => {
      b.classList.toggle('active', b.dataset.subVenue === vt);
    });
    cuisineLabelEl.textContent = isDrinkVenue ? 'Đồ uống chính *' : 'Món chính *';
    cuisineInputEl.placeholder = isDrinkVenue
      ? 'VD: Cà phê muối, Trà đào, Sinh tố...'
      : 'VD: Phở bò, Bún chả, Cơm gà...';
    foodLabelEl.textContent = isDrinkVenue
      ? 'Loại đồ uống (chọn 1 hoặc nhiều) *'
      : 'Loại món ăn (chọn 1 hoặc nhiều) *';
    customInputEl.placeholder = isDrinkVenue
      ? 'Chưa có trong danh sách? Tự thêm (VD: Matcha, Cacao...)'
      : 'Chưa có trong danh sách? Tự thêm (VD: Thịt dê, Lươn / Ếch...)';

    const items = getAllFoodTypes(vt);
    const validIds = new Set(items.map((x) => x.id));
    ui.draftSubmit.selectedFoodTypes = ui.draftSubmit.selectedFoodTypes.filter((id) => validIds.has(id));

    foodListEl.innerHTML = items
      .map((ft) => {
        const checked = ui.draftSubmit.selectedFoodTypes.includes(ft.id);
        return `
          <label class="foodtype-check-item">
            <input type="checkbox" value="${ft.id}" ${checked ? 'checked' : ''}>
            <span>${escapeHtml(ft.label)}${ft.custom ? ' <span class="badge badge-neutral" style="margin-left:4px">Tự thêm</span>' : ''}</span>
          </label>`;
      })
      .join('');

    foodCountEl.textContent = `${ui.draftSubmit.selectedFoodTypes.length} đã chọn`;
    foodCountEl.className = `badge ${ui.draftSubmit.selectedFoodTypes.length ? 'badge-fresh' : 'badge-neutral'}`;

    foodListEl.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const id = cb.value;
        if (cb.checked) {
          if (!ui.draftSubmit.selectedFoodTypes.includes(id)) ui.draftSubmit.selectedFoodTypes.push(id);
        } else {
          ui.draftSubmit.selectedFoodTypes = ui.draftSubmit.selectedFoodTypes.filter((x) => x !== id);
        }
        foodCountEl.textContent = `${ui.draftSubmit.selectedFoodTypes.length} đã chọn`;
        foodCountEl.className = `badge ${ui.draftSubmit.selectedFoodTypes.length ? 'badge-fresh' : 'badge-neutral'}`;
      });
    });

    const currentTags = new Set(
      Array.from(tagsBoxEl.querySelectorAll('[data-sub-tag].active')).map((b) => b.dataset.subTag)
    );
    tagsBoxEl.innerHTML = QUICK_TAGS.filter((t) => t.id !== 'do-o-to' && (!t.venueType || t.venueType === vt))
      .map((t) => `<button type="button" class="chip ${currentTags.has(t.id) ? 'active' : ''}" data-sub-tag="${t.id}">${t.label}</button>`)
      .join('');
    tagsBoxEl.querySelectorAll('[data-sub-tag]').forEach((b) => {
      b.addEventListener('click', () => b.classList.toggle('active'));
    });
  }

  root.querySelectorAll('[data-sub-venue]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.draftSubmit.venueType = btn.dataset.subVenue;
      syncVenueDependentUI();
    });
  });

  async function handleAddCustomFoodType() {
    const val = customInputEl.value.trim();
    if (!val) {
      showToast('Hãy gõ tên loại món / đồ uống muốn thêm!', 'warn');
      return;
    }
    const created = addCustomFoodType(val, ui.draftSubmit.venueType);
    if (!created) return;
    if (!ui.draftSubmit.selectedFoodTypes.includes(created.id)) {
      ui.draftSubmit.selectedFoodTypes.push(created.id);
    }
    customInputEl.value = '';
    syncVenueDependentUI();
    const user = getFirebaseUser();
    if (user && isFirebaseAdminUser(user)) {
      try {
        const cleanList = sanitizeCustomFoodTypes(getState().customFoodTypes);
        const initFree = !ui.cloudConfigExists
          ? Boolean(getState().config?.featureFlags?.freeLaunchMode)
          : undefined;
        const saved = await saveCloudCustomFoodTypes(cleanList, { initFreeLaunchMode: initFree });
        ui.cloudConfigExists = true;
        ui.lastRemoteCustomFoodTypes = saved;
        ui.lastCustomTypesSyncSig = JSON.stringify(saved.map((x) => `${x.id}:${x.label}`));
        showToast(`Đã thêm & đồng bộ "${created.label}" cho mọi thiết bị!`, 'success');
      } catch (err) {
        console.warn('Sync customFoodTypes failed:', err);
        showToast(`Đã thêm "${created.label}" trên máy này, chưa đồng bộ được lên Firebase.`, 'warn');
      }
    } else {
      showToast(`Đã thêm "${created.label}" và chọn sẵn cho quán!`, 'success');
    }
  }

  addCustomBtn?.addEventListener('click', handleAddCustomFoodType);
  customInputEl?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddCustomFoodType();
    }
  });
  syncVenueDependentUI();

  const hoursEditor = mountTimeRangeEditor({
    listEl: root.querySelector('#sub-hours-list'),
    addBtn: root.querySelector('#sub-add-hours'),
    previewEl: root.querySelector('#sub-hours-preview'),
    idPrefix: 'sub',
    getRanges: () => ui.draftSubmit.timeRanges,
    setRanges: (next) => {
      ui.draftSubmit.timeRanges = next;
    },
  });

  mountOpenDaysEditor({
    containerEl: root.querySelector('#sub-open-days-box'),
    getDays: () => ui.draftSubmit.openDays,
    setDays: (next) => {
      ui.draftSubmit.openDays = next;
    },
  });

  const syncSubmitDeliveryUi = () => {
    const mode = normalizeDeliveryMode(ui.draftSubmit.deliveryMode);
    const isOnlyShip = mode === 'delivery_only';
    root.querySelectorAll('#sub-delivery-switch [data-delivery-mode]').forEach((b) => {
      b.classList.toggle('active', b.dataset.deliveryMode === mode);
    });
    const hintEl = root.querySelector('#sub-delivery-hint');
    if (hintEl) {
      hintEl.textContent = isOnlyShip
        ? 'Quán sẽ gắn nhãn "Chỉ bán ship" — tự động ẩn chỗ để xe & khuyến khích ghi SĐT đặt ship.'
        : mode === 'both'
          ? 'Quán sẽ gắn nhãn "Có ship" — hiển thị cho cả khách ăn tại quán lẫn khách đặt ship.'
          : '';
    }
    const addrLabel = root.querySelector('#sub-address-label');
    const addrInput = root.querySelector('#sub-address');
    if (addrLabel) addrLabel.textContent = isOnlyShip ? 'Địa chỉ bếp / khu vực giao hàng *' : 'Địa chỉ quán *';
    if (addrInput) {
      addrInput.placeholder = isOnlyShip
        ? 'VD: Bếp tại đường Hùng Vương, nhận ship nội thành'
        : 'VD: Số 125 đường Hùng Vương, tên phường/xã';
    }
    const phoneLabel = root.querySelector('#sub-phone-label');
    if (phoneLabel) {
      phoneLabel.textContent = mode === 'none'
        ? 'Số điện thoại liên hệ (không bắt buộc)'
        : 'Số điện thoại đặt ship (khuyên nhập)';
    }
    const mapsLabel = root.querySelector('#sub-maps-label');
    if (mapsLabel) {
      mapsLabel.textContent = isOnlyShip
        ? 'Vị trí bếp / khu vực giao hàng trên Google Maps (bắt buộc) *'
        : 'Vị trí quán trên Google Maps (bắt buộc) *';
    }
    const parkingField = root.querySelector('#sub-parking-field');
    const parkingSel = root.querySelector('#sub-parking');
    if (parkingField) parkingField.style.opacity = isOnlyShip ? '0.6' : '1';
    if (parkingSel) parkingSel.disabled = isOnlyShip;
  };
  root.querySelectorAll('#sub-delivery-switch [data-delivery-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.draftSubmit.deliveryMode = btn.dataset.deliveryMode || 'none';
      syncSubmitDeliveryUi();
    });
  });
  syncSubmitDeliveryUi();

  root.querySelectorAll('[data-hours-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.hoursPreset
        .split('|')
        .map((pair) => {
          const [openTime, closeTime] = pair.split('-');
          return { openTime, closeTime };
        })
        .filter((r) => r.openTime && r.closeTime);
      if (!next.length) return;
      ui.draftSubmit.timeRanges = next;
      hoursEditor.renderRows();
    });
  });

  root.querySelector('#submit-place-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!requireLogin('Vui lòng đăng nhập Google để đóng góp quán ngon lên hệ thống!')) return;
    const selectedFoodTypes = [...ui.draftSubmit.selectedFoodTypes];
    if (!selectedFoodTypes.length) {
      showToast(
        ui.draftSubmit.venueType === 'drink'
          ? 'Hãy tick chọn ít nhất 1 loại đồ uống (hoặc tự thêm mới)!'
          : 'Hãy tick chọn ít nhất 1 loại món ăn (hoặc tự thêm mới)!',
        'warn'
      );
      foodListEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    const parsedHours = parseDraftTimeRanges(ui.draftSubmit.timeRanges);
    if (!parsedHours.valid) {
      showToast('Hãy chọn giờ mở cửa và giờ đóng cửa hợp lệ cho tất cả cung giờ!', 'warn');
      root.querySelector(`#sub-open-${Math.max(0, parsedHours.invalidIndex)}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    const timeRanges = parsedHours.ranges;
    const openHour = timeRanges[0].openHour;
    const closeHour = timeRanges[0].closeHour;
    const selectedSlots = inferMealSlotsFromRanges(timeRanges);
    if (!ui.draftSubmit.coverImage) {
      showToast('Bắt buộc tải lên Ảnh bìa của quán (hiển thị chính)!', 'warn');
      uploadBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    ui.draftSubmit.locationInput = mapsInput.value;
    syncLocationUI(true);
    if (!ui.draftSubmit.locationResult?.valid) {
      showToast(ui.draftSubmit.locationResult?.error || 'Bắt buộc gắn vị trí quán trên Google Maps!', 'warn');
      mapsInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const venueType = ui.draftSubmit.venueType;
    const name = root.querySelector('#sub-name').value.trim();
    const cuisine = root.querySelector('#sub-cuisine').value.trim();
    const address = root.querySelector('#sub-address').value.trim();
    const phoneRaw = root.querySelector('#sub-phone').value.trim();
    const phoneDigits = phoneRaw.replace(/[^\d+]/g, '');
    if (phoneRaw && !/^(?:0|\+84)\d{8,10}$/.test(phoneDigits)) {
      showToast('Số điện thoại liên hệ chưa đúng định dạng (hoặc để trống nếu không biết).', 'warn');
      root.querySelector('#sub-phone').focus();
      return;
    }
    const selectedAreaId = root.querySelector('#sub-area')?.value || AREAS[0].id;
    const selectedAreaObj = AREAS.find((a) => a.id === selectedAreaId) || AREAS[0];
    ui.draftSubmit.areaId = selectedAreaId;
    const street = inferStreetFromAddress(address, selectedAreaObj);
    const deliveryMode = normalizeDeliveryMode(ui.draftSubmit.deliveryMode);
    const isDeliveryOnlyPlace = deliveryMode === 'delivery_only';
    const parkingId = root.querySelector('#sub-parking').value;
    const parkingObj = PARKING_OPTIONS.find((pk) => pk.id === parkingId) || PARKING_OPTIONS[0];
    const parking = isDeliveryOnlyPlace ? DELIVERY_ONLY_PARKING_LABEL : parkingObj.label;
    const priceMin = Number(root.querySelector('#sub-pmin').value) || 30000;
    const priceMax = Math.max(priceMin, Number(root.querySelector('#sub-pmax').value) || 55000);
    const reason = root.querySelector('#sub-reason').value.trim();
    const tags = Array.from(tagsBoxEl.querySelectorAll('[data-sub-tag].active'))
      .map((b) => b.dataset.subTag)
      .filter((t) => !(isDeliveryOnlyPlace && t === 'do-o-to'));
    if (!isDeliveryOnlyPlace && parkingObj.hasCar && !tags.includes('do-o-to')) tags.push('do-o-to');
    const avg = (priceMin + priceMax) / 2;
    const priceTier = avg <= 45000 ? 'low' : avg <= 95000 ? 'mid' : 'high';
    const coverImage = ui.draftSubmit.coverImage.dataUrl;
    const venueImage = ui.draftSubmit.venueImage ? ui.draftSubmit.venueImage.dataUrl : '';
    const venueImage2 = ui.draftSubmit.venueImage2 ? ui.draftSubmit.venueImage2.dataUrl : '';
    const location = ui.draftSubmit.locationResult.location;

    const slotText = selectedSlots.map((id) => MEAL_SLOTS.find((m) => m.id === id)?.label || id).join(', ');
    const submitBtn = root.querySelector('#submit-place-form button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Đang gửi quán lên Firebase...';
    }
    const status = canPublishDirectly() ? 'approved' : 'pending';
    try {
      await createCloudPlace(
        {
          name,
          areaId: selectedAreaId,
          street,
          address,
          phone: phoneRaw,
          venueType,
          slots: selectedSlots,
          foodTypes: selectedFoodTypes,
          cuisine,
          priceMin,
          priceMax,
          priceTier,
          distanceKm: 0,
          openHour,
          closeHour,
          timeRanges,
          openDays: [...(ui.draftSubmit.openDays?.length ? ui.draftSubmit.openDays : ALL_OPEN_DAYS)],
          deliveryMode,
          tags,
          coverImage,
          venueImage,
          venueImage2,
          location,
          reason,
          parking,
          verified: isFirebaseAdminUser(),
          voucher: '',
        },
        {
          status,
          submittedBy: getState().currentUserName,
        }
      );
      showToast(
        status === 'approved'
          ? `Đã đăng thẳng "${name}" lên hệ thống (khung: ${slotText})!`
          : `Đã gửi "${name}" chờ Admin duyệt (tự xếp: ${slotText}).`,
        'success'
      );
    } catch (err) {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = status === 'approved' ? 'Đăng thẳng quán lên hệ thống' : 'Gửi đóng góp quán ngon';
      }
      showToast(err?.message || 'Không gửi được quán lên Firebase — vui lòng kiểm tra mạng và thử lại.', 'warn');
      return;
    }

    // Xóa nháp sau khi gửi thành công
    ui.draftSubmit = {
      areaId: selectedAreaId,
      venueType: 'food',
      selectedFoodTypes: [],
      timeRanges: [{ openTime: '06:30', closeTime: '10:30' }],
      openDays: [...ALL_OPEN_DAYS],
      deliveryMode: 'none',
      coverImage: null,
      venueImage: null,
      venueImage2: null,
      locationInput: '',
      locationResult: null,
      gpsLoading: false,
    };
    refreshChrome();
    switchView(status === 'approved' ? 'explore' : 'account');
  });
}

/* ==================== VIEW 4: VIP ==================== */
function renderVipView() {
  const root = document.getElementById('view-vip');
  const s = getState();
  const freeMode = isFreeLaunchMode();
  const vip = isVipActive();
  const monthly = s.config.vipPlans[0];
  const ownerMonthly = s.config.ownerPlans[0];

  root.innerHTML = `
    <div class="section-header">
      <div>
        <h1 class="section-title">${freeMode ? 'VIP đang phát triển — Miễn phí toàn bộ' : 'Nâng cấp trải nghiệm &amp; Quyền lợi Chủ quán'}</h1>
        <p class="section-sub">${freeMode
          ? 'Giai đoạn đầu ưu tiên cộng đồng đóng góp — mở <strong>FREE toàn bộ tính năng VIP &amp; Chủ quán</strong> cho tất cả mọi người'
          : 'Miễn phí tính năng cốt lõi · VIP giá chỉ bằng một ly cà phê mỗi tháng · Chủ quán miễn phí đăng tin'}</p>
      </div>
      ${freeMode
        ? '<span class="badge badge-fresh">VIP đang phát triển - Free</span>'
        : (vip ? '<span class="badge badge-gold">Bạn đang dùng quyền VIP</span>' : '')}
    </div>

    ${freeMode ? `
      <div class="surface-card" style="margin-bottom:var(--space-4);background:var(--jade-soft);border-color:var(--jade-border)">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap">
          <div>
            <strong style="color:var(--jade);font-size:15px">Đang mở miễn phí giai đoạn đầu</strong>
            <p style="font-size:13px;color:var(--ink-primary);margin-top:4px;line-height:1.5">
              Toàn bộ tính năng VIP (chống ngán 7/14/30 ngày, lọc nâng cao, quay không giới hạn, chế độ Cặp đôi) và quyền lợi Chủ quán (gắn voucher, xem thống kê) đều đang <strong>0đ</strong> để khuyến khích mọi người cùng đóng góp quán ngon. Giai đoạn sau khi kho dữ liệu lớn mạnh mới thu phí nhẹ bằng một ly cà phê.
            </p>
          </div>
          <span class="badge badge-gold">0đ giai đoạn đầu</span>
        </div>
      </div>` : ''}

    <div class="pricing-grid">
      <div class="plan-card">
        <div>
          <span class="badge badge-neutral">Cộng đồng</span>
          <h2 style="font-size:19px;font-weight:800;margin-top:8px">Tài khoản Thường</h2>
        </div>
        <div class="plan-price tabular">0đ <span>/ mãi mãi</span></div>
        <ul class="plan-list">
          <li>Đủ Quán ăn &amp; Quán nước theo 5 khung giờ Sáng · Trưa · Chiều · Tối · Đêm</li>
          <li>${freeMode ? '<strong>Đang được mở miễn phí toàn bộ tính năng VIP</strong>' : 'Lọc nhanh, quay may mắn (giới hạn lượt đổi), vuốt thẻ'}</li>
          <li>${freeMode ? 'Chống ngán tùy chỉnh 7 / 14 / 30 ngày' : `Chống ngán mặc định ${s.config.antiRepeatDaysDefault} ngày`}</li>
          <li>Bình luận, chấm sao (Google), đóng góp quán mới (chờ duyệt)</li>
          <li>Có cơ hội được Admin chọn làm <strong>Thổ địa uy tín</strong></li>
        </ul>
        <button class="btn btn-secondary btn-block" disabled type="button">Gói mặc định</button>
      </div>

      <div class="plan-card featured">
        <div>
          <span class="badge ${freeMode ? 'badge-fresh' : 'badge-gold'}">${freeMode ? 'VIP đang phát triển - Free' : 'Được chọn nhiều'}</span>
          <h2 style="font-size:19px;font-weight:800;margin-top:8px">Tài khoản VIP</h2>
        </div>
        <div class="plan-price tabular">${freeMode ? '0đ <span>/ đang phát triển (Free)</span>' : `${formatVND(monthly.price)} <span>/ tháng</span>`}</div>
        ${freeMode ? `<div style="font-size:12px;color:var(--ink-muted);margin-top:-6px">Giá dự kiến giai đoạn sau: <span class="tabular" style="text-decoration:line-through">${formatVND(monthly.price)}/tháng</span></div>` : ''}
        <ul class="plan-list">
          <li>Tùy chỉnh chống ngán sâu (7 / 14 / 30 ngày) — <strong>đã mở sẵn</strong></li>
          <li>Bộ lọc nâng cao: điều hòa, yên tĩnh, hợp trẻ nhỏ — <strong>đã mở sẵn</strong></li>
          <li>Quay may mắn đổi gió không giới hạn — <strong>đã mở sẵn</strong></li>
          <li>Chế độ <strong>Cặp đôi</strong> hai người cùng chọn quán — <strong>đã mở sẵn</strong></li>
          <li>Ưu đãi / Voucher độc quyền từ quán đối tác</li>
          <li>${freeMode ? 'Chưa thu phí — sẽ kết nối VietQR tự động ở giai đoạn sau' : 'Tự động kích hoạt qua VietQR (khi bật thu phí)'}</li>
        </ul>
        ${freeMode
          ? `<button class="btn btn-jade btn-block vip-buy-btn" data-plan="${monthly.id}" type="button">${s.currentRole === 'vip' ? '✓ Bạn đang mang huy hiệu VIP (Free)' : 'Nâng cấp huy hiệu VIP miễn phí (0đ)'}</button>`
          : `<div style="display:flex;flex-direction:column;gap:8px">
              ${s.config.vipPlans
                .map(
                  (pl) => `<button class="btn ${pl.popular ? 'btn-gold' : 'btn-soft'} btn-sm btn-block vip-buy-btn" data-plan="${pl.id}" type="button">${pl.label} — ${formatVND(pl.price)} (${pl.note})</button>`
                )
                .join('')}
            </div>`}
      </div>

      <div class="plan-card">
        <div>
          <span class="badge badge-blue">${freeMode ? 'Dành cho quán ăn · Free' : 'Dành cho quán ăn'}</span>
          <h2 style="font-size:19px;font-weight:800;margin-top:8px">Tài khoản Chủ quán</h2>
        </div>
        <div class="plan-price tabular">0đ <span>${freeMode ? '/ miễn phí trọn gói giai đoạn đầu' : 'đăng tin cơ bản'}</span></div>
        ${freeMode ? `<div style="font-size:12px;color:var(--ink-muted);margin-top:-6px">Giá nâng cấp dự kiến sau: <span class="tabular" style="text-decoration:line-through">${formatVND(ownerMonthly.price)}/tháng</span></div>` : ''}
        <ul class="plan-list">
          <li><strong>Miễn phí đăng tin</strong>, cập nhật giờ bán, địa chỉ, ảnh</li>
          <li>${freeMode ? '<strong>Miễn phí nâng cấp Cổng Chủ quán (0đ)</strong>' : `Gói nâng cấp chỉ <strong class="tabular">${formatVND(ownerMonthly.price)}/tháng</strong> (như VIP)`}</li>
          <li>Tung voucher hút hội viên tại địa phương</li>
          <li>Xem thống kê lượt xem, lượt bấm chốt đi, tỷ lệ quay lại</li>
          <li>Gắn huy hiệu "Chính chủ xác minh"</li>
        </ul>
        <button class="btn btn-primary btn-block" id="btn-owner-upgrade" type="button">${freeMode ? (s.currentRole === 'owner' ? 'Mở Cổng Chủ quán (Free)' : 'Nâng cấp Chủ quán miễn phí (0đ)') : 'Xem gói nâng cấp Chủ quán'}</button>
      </div>
    </div>
  `;

  root.querySelectorAll('.vip-buy-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const plan = s.config.vipPlans.find((p) => p.id === btn.dataset.plan);
      if (plan) openVipCheckoutModal(plan, 'vip');
    });
  });

  root.querySelector('#btn-owner-upgrade')?.addEventListener('click', () => {
    if (freeMode && s.currentRole === 'owner') {
      ui.accountTab = 'owner';
      switchView('account');
      return;
    }
    openVipCheckoutModal(s.config.ownerPlans[0], 'owner');
  });
}

/* ==================== VIEW 5: ACCOUNT / AUTH / OWNER / ADMIN ==================== */
function formatDateVi(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[parts.length - 1][0] || '?').toUpperCase();
}

function renderGuestAuthView(root) {
  root.innerHTML = `
    <div class="auth-shell">
      <div style="text-align:center">
        <img src="./assets/icon-192.svg" alt="Logo Ăn gì hôm nay" width="68" height="68" style="margin:0 auto 10px;border-radius:18px;box-shadow:0 8px 22px rgba(173,52,22,0.24)">
        <span class="badge badge-neutral" style="margin-bottom:6px">Bạn đang truy cập với tư cách Khách</span>
        <h1 class="section-title" style="font-size:24px">Tài khoản Ăn gì hôm nay</h1>
        <p class="section-sub">Đăng nhập bằng Google để bình luận, chấm sao, đóng góp quán ngon và lưu sổ tay quán ruột.</p>
      </div>

      <div class="surface-card">
        <ul class="auth-benefits" style="margin-bottom:16px">
          <li><strong>Bình luận &amp; chấm sao</strong> đồng bộ trực tiếp cho cả cộng đồng</li>
          <li><strong>Đóng góp quán ngon</strong> kèm ảnh thật &amp; vị trí Google Maps</li>
          <li>Lưu lịch sử <strong>Đã ăn</strong> để chống lặp lại quán cũ</li>
          <li><strong>Miễn phí hoàn toàn</strong> trong giai đoạn mở rộng cộng đồng</li>
        </ul>

        ${ui.authError ? `<div class="auth-error" style="margin-bottom:14px">${escapeHtml(ui.authError)}</div>` : ''}

        <button class="btn btn-google btn-lg btn-block" id="btn-google-signin" type="button">
          ${GOOGLE_ICON_SVG}
          <span>Đăng nhập bằng Google</span>
        </button>

        ${ui.authExternalUrl
          ? `<div style="text-align:center;margin-top:10px"><a class="auth-link-btn" href="${escapeHtml(ui.authExternalUrl)}" target="_blank" rel="noopener noreferrer">Mở trên trình duyệt ngoài để đăng nhập Google ›</a></div>`
          : ''}
      </div>

      <p class="muted-foot" style="margin-top:0">
        Đăng nhập bảo mật qua <strong>Firebase Auth (Google)</strong>. Không lưu trữ mật khẩu riêng trên web.
      </p>
    </div>
  `;

  root.querySelector('#btn-google-signin')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    ui.authError = '';
    btn.disabled = true;
    try {
      const user = await signInWithGoogle();
      if (user) {
        ui.authExternalUrl = '';
        showToast(`Xin chào ${user.displayName || 'bạn'}!`, 'success');
      }
    } catch (err) {
      ui.authError = err.message || 'Không thể đăng nhập bằng Google.';
      if (err.needsExternalBrowser) {
        ui.authExternalUrl = normalizeLocalhostUrl() || '';
      }
      renderAccountView();
    }
  });
}

function renderAccountView() {
  const root = document.getElementById('view-account');
  const s = getState();

  if (!isFirebaseSignedIn() || s.currentRole === 'guest') {
    renderGuestAuthView(root);
    return;
  }

  const fbUser = getFirebaseUser();
  const isAdmin = s.currentRole === 'admin' || isFirebaseAdminUser(fbUser);
  const canOpenOwner = isAdmin || s.currentRole === 'owner' || Boolean(s.ownerUpgraded);
  const pendingCount = s.places.filter((p) => p.status === 'pending').length;

  const tabs = [
    { id: 'history', label: `Đã ăn (${s.history.length})` },
    { id: 'favorites', label: `Đã lưu (${s.favorites.length})` },
    { id: 'profile', label: 'Hồ sơ' },
    ...(canOpenOwner && s.config.featureFlags.ownerPortal ? [{ id: 'owner', label: 'Cổng Chủ quán' }] : []),
    ...(isAdmin ? [{ id: 'admin', label: `Quản trị${pendingCount ? ` (${pendingCount})` : ''}` }] : []),
  ];

  if (!tabs.some((t) => t.id === ui.accountTab)) {
    ui.accountTab = 'history';
  }

  const reviewCount = getMergedReviews().filter((r) => r.userId && r.userId === fbUser?.uid).length;
  const contribCount = s.places.filter((p) => p.submittedByUid && p.submittedByUid === fbUser?.uid).length;
  const roleBadgeClass =
    s.currentRole === 'vip' ? 'badge-gold'
      : s.currentRole === 'trusted' ? 'badge-fresh'
        : s.currentRole === 'owner' ? 'badge-blue'
          : isAdmin ? 'badge-fav'
            : 'badge-neutral';
  const avatarHtml = s.photoURL
    ? `<img class="profile-avatar" src="${escapeHtml(s.photoURL)}" alt="${escapeHtml(s.currentUserName)}" style="object-fit:cover" referrerpolicy="no-referrer">`
    : `<div class="profile-avatar" aria-hidden="true">${escapeHtml(getInitials(s.currentUserName))}</div>`;

  root.innerHTML = `
    <div class="surface-card" style="margin-bottom:var(--space-4)">
      <div class="profile-head">
        ${avatarHtml}
        <div class="profile-info">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <span class="badge ${roleBadgeClass}">${ROLE_DEFS[isAdmin ? 'admin' : s.currentRole]?.label || s.currentRole}</span>
            ${isFreeLaunchMode() ? '<span class="badge badge-fresh">VIP Free</span>' : ''}
          </div>
          <h1 class="section-title" style="margin-top:4px">${escapeHtml(s.currentUserName)}</h1>
          <p class="section-sub">${escapeHtml(fbUser?.email || '')}</p>
        </div>
        <button class="btn btn-danger-soft btn-sm" id="acc-logout-btn" type="button">Đăng xuất</button>
      </div>
    </div>

    <div class="stat-grid">
      <div class="stat-card"><div class="stat-num tabular">${s.history.length}</div><div class="stat-label">Đã ăn</div></div>
      <div class="stat-card"><div class="stat-num tabular">${s.favorites.length}</div><div class="stat-label">Đã lưu</div></div>
      <div class="stat-card"><div class="stat-num tabular">${reviewCount}</div><div class="stat-label">Đánh giá</div></div>
      <div class="stat-card"><div class="stat-num tabular">${contribCount}</div><div class="stat-label">Đóng góp</div></div>
    </div>

    <div class="subtabs">
      ${tabs.map((t) => `<button class="subtab ${ui.accountTab === t.id ? 'active' : ''}" data-atab="${t.id}" type="button">${t.label}</button>`).join('')}
    </div>

    <div id="account-tab-body"></div>
  `;

  root.querySelector('#acc-logout-btn')?.addEventListener('click', async () => {
    try {
      await signOutFirebase();
    } catch {
      // ignore network errors on sign out
    }
    clearLocalSession();
    ui.authError = '';
    showToast('Đã đăng xuất — bạn đang ở chế độ Khách.');
    refreshChrome();
    renderAccountView();
  });

  root.querySelectorAll('[data-atab]').forEach((b) => {
    b.addEventListener('click', () => {
      ui.accountTab = b.dataset.atab;
      renderAccountView();
    });
  });

  const body = root.querySelector('#account-tab-body');

  if (ui.accountTab === 'profile') {
    body.innerHTML = `
      <div class="surface-card form-grid" style="max-width:600px">
        <h3 style="font-size:17px;font-weight:800">Thông tin hiển thị</h3>
        <form id="form-edit-profile" class="form-grid">
          <div class="field">
            <label for="prof-name">Tên hiển thị công khai *</label>
            <input class="input" id="prof-name" required maxlength="80" value="${escapeHtml(s.currentUserName)}">
          </div>
          <div class="field">
            <label>Email Google (chỉ mình bạn thấy)</label>
            <input class="input" value="${escapeHtml(fbUser?.email || '')}" disabled>
          </div>
          <button class="btn btn-primary" type="submit">Lưu thay đổi</button>
        </form>
        ${!canOpenOwner ? `
          <div class="divider"></div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
            <div>
              <strong style="font-size:14px">Bạn là chủ quán ăn / quán nước?</strong>
              <p style="font-size:12.5px;color:var(--ink-secondary);margin-top:2px">Bật miễn phí Cổng Chủ quán để tự cập nhật giờ bán, SĐT và voucher.</p>
            </div>
            <button class="btn btn-jade btn-sm" id="prof-enable-owner" type="button">Bật Cổng Chủ quán (Free)</button>
          </div>` : ''}
      </div>`;

    body.querySelector('#form-edit-profile')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const newName = body.querySelector('#prof-name').value.trim();
      try {
        const clean = await updateCloudMyProfile({ displayName: newName });
        updateState((st) => { st.currentUserName = clean; });
        showToast('Đã cập nhật tên hiển thị!', 'success');
        refreshChrome();
        renderAccountView();
      } catch (err) {
        showToast(err.message || 'Không lưu được hồ sơ.', 'warn');
      }
    });

    body.querySelector('#prof-enable-owner')?.addEventListener('click', () => {
      openVipCheckoutModal(s.config.ownerPlans[0], 'owner');
    });
  } else if (ui.accountTab === 'history') {
    const validHistory = s.history
      .map((h) => ({ h, p: s.places.find((x) => x.id === h.placeId) }))
      .filter((x) => x.p);
    if (!validHistory.length) {
      body.innerHTML = `<div class="empty-state"><h3>Chưa có lịch sử đi ăn</h3><p>Mỗi lần bấm "Chốt đi!" hoặc "Đã ăn", hệ thống sẽ ghi lại để chống gợi ý trùng.</p></div>`;
      return;
    }
    body.innerHTML = `
      <div class="stack-list">
        ${validHistory
          .map(({ h, p }) => {
            const days = Math.floor((Date.now() - h.ateAt) / (24 * 60 * 60 * 1000));
            return `
              <div class="row-item">
                <div class="row-main">
                  <div class="row-title">${escapeHtml(p.name)}</div>
                  <div class="row-sub">${days === 0 ? 'Hôm nay' : `${days} ngày trước`} · ${escapeHtml(h.note || '')}</div>
                </div>
                <button class="btn btn-secondary btn-sm" data-rev-id="${p.id}" type="button">Đánh giá 3 câu</button>
              </div>`;
          })
          .join('')}
      </div>`;
    body.querySelectorAll('[data-rev-id]').forEach((b) => {
      b.addEventListener('click', () => {
        const p = s.places.find((x) => x.id === b.dataset.revId);
        if (p) openReviewModal(p);
      });
    });
  } else if (ui.accountTab === 'favorites') {
    const favs = s.places.filter((p) => s.favorites.includes(p.id));
    if (!favs.length) {
      body.innerHTML = `<div class="empty-state"><h3>Chưa lưu quán ruột nào</h3><p>Bấm ♡ Lưu ở bảng chi tiết quán để dễ tìm lại sau.</p></div>`;
      return;
    }
    body.innerHTML = `<div class="places-grid">${favs.map((p) => renderPlaceCard(p)).join('')}</div>`;
    bindPlaceActions(body);
  } else if (ui.accountTab === 'owner') {
    const managedPlaces = s.places.filter(
      (p) => isAdmin || p.ownerUid === fbUser?.uid || p.submittedByUid === fbUser?.uid
    );
    if (!managedPlaces.length) {
      body.innerHTML = `
        <div class="empty-state">
          <h3>Bạn chưa có quán nào để quản lý</h3>
          <p>Hãy gửi thông tin quán của bạn ở mục <strong>Đóng góp</strong>. Quán chờ duyệt bạn có thể chỉnh sửa ngay tại đây, và khi được duyệt Admin sẽ gán quyền chính chủ cho bạn.</p>
          <button class="btn btn-primary" id="own-go-submit" type="button">Đóng góp quán mới</button>
        </div>`;
      body.querySelector('#own-go-submit')?.addEventListener('click', () => switchView('submit'));
      return;
    }

    const myPlace = managedPlaces.find((p) => p.id === s.ownerPlaceId) || managedPlaces[0];
    const rr = getFirebaseReturnStats(myPlace);
    const revCountPlace = getMergedReviews().filter((r) => r.placeId === myPlace.id).length;
    const canEditThisPlace =
      isAdmin || myPlace.ownerUid === fbUser?.uid || (myPlace.submittedByUid === fbUser?.uid && myPlace.status === 'pending');

    body.innerHTML = `
      <div class="stat-grid">
        <div class="stat-card"><div class="stat-num tabular">${revCountPlace}</div><div class="stat-label">Bình luận</div></div>
        <div class="stat-card"><div class="stat-num tabular">${rr ? rr.pct + '%' : '—'}</div><div class="stat-label">Muốn quay lại</div></div>
        <div class="stat-card"><div class="stat-num">${myPlace.status === 'approved' ? 'Đang mở' : 'Chờ duyệt'}</div><div class="stat-label">Trạng thái</div></div>
        <div class="stat-card"><div class="stat-num">${isFreeLaunchMode() ? 'Free' : 'Đã bật'}</div><div class="stat-label">Gói Chủ quán</div></div>
      </div>

      <div class="surface-card">
        <h3 style="font-size:17px;font-weight:800;margin-bottom:4px">Quản lý quán</h3>
        <p style="font-size:13px;color:var(--ink-secondary);margin-bottom:14px">
          ${canEditThisPlace
            ? 'Cập nhật trực tiếp giờ bán, SĐT, chỗ đỗ xe, món nổi bật &amp; voucher — đồng bộ ngay lên Firebase.'
            : 'Quán này đã được duyệt. Nhắn Admin gán quyền chính chủ nếu bạn là chủ quán để chỉnh sửa.'}
        </p>
        <div class="form-grid">
          <div class="field">
            <label for="own-place-select">Chọn quán (${managedPlaces.length})</label>
            <select class="select" id="own-place-select">
              ${managedPlaces.map((p) => `<option value="${p.id}" ${p.id === myPlace.id ? 'selected' : ''}>${escapeHtml(p.name)}${p.status === 'pending' ? ' (chờ duyệt)' : ''}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label>${myPlace.venueType === 'drink' ? 'Loại đồ uống' : 'Loại món ăn'}</label>
            <div class="chip-row" id="own-foodtypes">
              ${getAllFoodTypes(myPlace.venueType || 'food').map((ft) => `<button type="button" class="chip ${(myPlace.foodTypes || []).includes(ft.id) ? 'active' : ''}" data-own-ft="${ft.id}" ${canEditThisPlace ? '' : 'disabled'}>${escapeHtml(ft.label)}</button>`).join('')}
            </div>
          </div>
          <div class="hours-box">
            <label style="margin:0;font-size:13px;font-weight:700">Giờ mở cửa → đóng cửa (có thể thêm nhiều cung giờ)</label>
            <div class="hours-list" id="own-hours-list"></div>
            <button class="hours-add-btn" id="own-add-hours" type="button" ${canEditThisPlace ? '' : 'disabled'}>
              <span aria-hidden="true" style="font-size:15px;line-height:1">＋</span> Thêm cung giờ
            </button>
            <div class="hours-preview" id="own-hours-preview"></div>
          </div>
          <div class="hours-box" id="own-open-days-box"></div>
          <div class="field">
            <label>Hình thức phục vụ / Ship</label>
            <div class="delivery-switch" id="own-delivery-switch">
              ${DELIVERY_MODES.map(
                (dm) => `
                <button type="button" class="delivery-btn ${normalizeDeliveryMode(myPlace.deliveryMode) === dm.id ? 'active' : ''}" data-delivery-mode="${dm.id}" ${canEditThisPlace ? '' : 'disabled'}>
                  <div class="delivery-btn-title">${escapeHtml(dm.label)}</div>
                  <div class="delivery-btn-desc">${escapeHtml(dm.desc)}</div>
                </button>`
              ).join('')}
            </div>
          </div>
          <div class="field">
            <label for="own-reason">Mô tả ngắn / món nổi bật</label>
            <input class="input" id="own-reason" maxlength="500" value="${escapeHtml(myPlace.reason)}" ${canEditThisPlace ? '' : 'disabled'}>
          </div>
          <div class="field">
            <label for="own-phone" id="own-phone-label">${normalizeDeliveryMode(myPlace.deliveryMode) === 'none' ? 'Số điện thoại liên hệ (không bắt buộc)' : 'Số điện thoại đặt ship (khuyên nhập)'}</label>
            <input class="input tabular" id="own-phone" type="tel" maxlength="30" value="${escapeHtml(myPlace.phone || '')}" placeholder="VD: 0912 345 678" ${canEditThisPlace ? '' : 'disabled'}>
          </div>
          <div class="form-grid cols-2">
            <div class="field" id="own-parking-field">
              <label for="own-parking">Chỗ để xe</label>
              <select class="select" id="own-parking" ${canEditThisPlace ? '' : 'disabled'}>
                ${PARKING_OPTIONS.map((pk) => `<option value="${pk.id}" ${myPlace.parking === pk.label ? 'selected' : ''}>${escapeHtml(pk.label)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="own-voucher">Voucher ưu đãi ${isFreeLaunchMode() ? '(Đang mở Free)' : ''}</label>
              <input class="input" id="own-voucher" maxlength="200" value="${escapeHtml(myPlace.voucher || '')}" placeholder="VD: Giảm 10% đơn từ 100k" ${canEditThisPlace ? '' : 'disabled'}>
            </div>
          </div>
          ${canEditThisPlace
            ? `<div style="display:flex;gap:8px;flex-wrap:wrap">
                 <button class="btn btn-primary" id="own-save-btn" type="button">Lưu cập nhật quán</button>
                 ${myPlace.status === 'pending' && !isAdmin ? `<button class="btn btn-danger-soft btn-sm" id="own-del-pending" type="button">Xóa bài chờ duyệt</button>` : ''}
               </div>`
            : ''}
        </div>
      </div>`;

    let ownDraftRanges = getPlaceTimeRanges(myPlace).map((r) => ({
      openTime: formatHour(r.openHour),
      closeTime: formatHour(r.closeHour),
    }));
    let ownDraftOpenDays = getPlaceOpenDays(myPlace);
    let ownDraftDeliveryMode = normalizeDeliveryMode(myPlace.deliveryMode);
    const syncOwnDeliveryUi = () => {
      const isOnlyShip = ownDraftDeliveryMode === 'delivery_only';
      body.querySelectorAll('#own-delivery-switch [data-delivery-mode]').forEach((b) => {
        b.classList.toggle('active', b.dataset.deliveryMode === ownDraftDeliveryMode);
      });
      const phoneLabel = body.querySelector('#own-phone-label');
      if (phoneLabel) {
        phoneLabel.textContent = ownDraftDeliveryMode === 'none'
          ? 'Số điện thoại liên hệ (không bắt buộc)'
          : 'Số điện thoại đặt ship (khuyên nhập)';
      }
      const parkingField = body.querySelector('#own-parking-field');
      const parkingSel = body.querySelector('#own-parking');
      if (parkingField) parkingField.style.opacity = isOnlyShip ? '0.6' : '1';
      if (parkingSel) parkingSel.disabled = !canEditThisPlace || isOnlyShip;
    };
    body.querySelectorAll('#own-delivery-switch [data-delivery-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!canEditThisPlace) return;
        ownDraftDeliveryMode = btn.dataset.deliveryMode || 'none';
        syncOwnDeliveryUi();
      });
    });
    syncOwnDeliveryUi();

    mountTimeRangeEditor({
      listEl: body.querySelector('#own-hours-list'),
      addBtn: body.querySelector('#own-add-hours'),
      previewEl: body.querySelector('#own-hours-preview'),
      idPrefix: 'own',
      disabled: !canEditThisPlace,
      getRanges: () => ownDraftRanges,
      setRanges: (next) => {
        ownDraftRanges = next;
      },
    });
    mountOpenDaysEditor({
      containerEl: body.querySelector('#own-open-days-box'),
      disabled: !canEditThisPlace,
      getDays: () => ownDraftOpenDays,
      setDays: (next) => {
        ownDraftOpenDays = next;
      },
    });

    body.querySelectorAll('[data-own-ft]').forEach((b) => {
      b.addEventListener('click', () => b.classList.toggle('active'));
    });
    body.querySelector('#own-place-select')?.addEventListener('change', (e) => {
      updateState((st) => { st.ownerPlaceId = e.target.value; });
      renderAccountView();
    });
    body.querySelector('#own-save-btn')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      const reason = body.querySelector('#own-reason').value.trim();
      const phone = body.querySelector('#own-phone').value.trim();
      const parsedHours = parseDraftTimeRanges(ownDraftRanges);
      if (!parsedHours.valid) {
        showToast('Hãy chọn đầy đủ giờ mở cửa và đóng cửa cho mọi cung giờ!', 'warn');
        return;
      }
      const isOnlyShip = ownDraftDeliveryMode === 'delivery_only';
      const parkingId = body.querySelector('#own-parking').value;
      const parkingObj = PARKING_OPTIONS.find((pk) => pk.id === parkingId) || PARKING_OPTIONS[0];
      const voucher = body.querySelector('#own-voucher').value.trim();
      const selectedFt = Array.from(body.querySelectorAll('[data-own-ft].active')).map((b) => b.dataset.ownFt);
      const tags = [...(myPlace.tags || [])];
      const hasCar = !isOnlyShip && parkingObj.hasCar;
      if (hasCar && !tags.includes('do-o-to')) tags.push('do-o-to');
      const nextTags = hasCar ? tags : tags.filter((t) => t !== 'do-o-to');

      btn.disabled = true;
      btn.textContent = 'Đang lưu...';
      try {
        const updates = {
          reason,
          phone,
          parking: isOnlyShip ? DELIVERY_ONLY_PARKING_LABEL : parkingObj.label,
          deliveryMode: ownDraftDeliveryMode,
          tags: nextTags,
          voucher,
          timeRanges: parsedHours.ranges,
          openHour: parsedHours.ranges[0].openHour,
          closeHour: parsedHours.ranges[0].closeHour,
          openDays: [...ownDraftOpenDays],
          slots: inferMealSlotsFromRanges(parsedHours.ranges),
        };
        if (selectedFt.length) updates.foodTypes = selectedFt;
        await updateCloudPlace(myPlace.id, updates);
        showToast('Đã lưu cập nhật quán lên Firebase!', 'success');
      } catch (err) {
        showToast(err.message || 'Không lưu được thay đổi.', 'warn');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Lưu cập nhật quán';
      }
    });
    body.querySelector('#own-del-pending')?.addEventListener('click', async () => {
      try {
        await deleteCloudPlace(myPlace.id);
        showToast('Đã xóa bài chờ duyệt.');
      } catch (err) {
        showToast(err.message || 'Không thể xóa bài.', 'warn');
      }
    });
  } else if (ui.accountTab === 'admin' && isAdmin) {
    const approvedCount = s.places.filter((p) => p.status === 'approved').length;
    const pendingPlaces = s.places.filter((p) => p.status === 'pending');
    const openReports = ui.cloudReports.filter((r) => r.status !== 'resolved');
    const openFeedbacks = ui.cloudFeedbacks.filter((f) => f.status !== 'resolved');

    body.innerHTML = `
      <div class="stat-grid">
        <div class="stat-card"><div class="stat-num tabular">${approvedCount}</div><div class="stat-label">Quán đang hiển thị</div></div>
        <div class="stat-card"><div class="stat-num tabular">${pendingPlaces.length}</div><div class="stat-label">Bài chờ duyệt</div></div>
        <div class="stat-card"><div class="stat-num tabular">${openReports.length}</div><div class="stat-label">Báo sai chờ xử lý</div></div>
        <div class="stat-card"><div class="stat-num tabular">${openFeedbacks.length}</div><div class="stat-label">Góp ý chưa đọc</div></div>
      </div>

      <div class="subtabs">
        <button class="subtab ${ui.adminTab === 'pending' ? 'active' : ''}" data-adtab="pending" type="button">Duyệt bài (${pendingPlaces.length})</button>
        <button class="subtab ${ui.adminTab === 'feedbacks' ? 'active' : ''}" data-adtab="feedbacks" type="button">Góp ý (${openFeedbacks.length})</button>
        <button class="subtab ${ui.adminTab === 'users' ? 'active' : ''}" data-adtab="users" type="button">Người dùng (${ui.cloudUsers.length})</button>
        <button class="subtab ${ui.adminTab === 'config' ? 'active' : ''}" data-adtab="config" type="button">Cấu hình &amp; Sao lưu</button>
      </div>
      <div id="admin-inner"></div>
    `;

    body.querySelectorAll('[data-adtab]').forEach((b) => {
      b.addEventListener('click', () => {
        ui.adminTab = b.dataset.adtab;
        renderAccountView();
      });
    });

    const inner = body.querySelector('#admin-inner');
    if (ui.adminTab === 'pending') {
      const pendingHtml = pendingPlaces.length
        ? `<div class="stack-list">${pendingPlaces
            .map((p) => {
              const thumbs = getPlaceGalleryItems(p);
              const slotText = (p.slots || []).map((id) => MEAL_SLOTS.find((m) => m.id === id)?.label || id).join(', ');
              return `
            <div class="row-item" style="align-items:flex-start">
              <div class="row-main">
                <div class="row-title">${escapeHtml(p.name)}</div>
                <div class="row-sub">${getVenueTypeLabel(p.venueType)} · ${escapeHtml((p.foodTypes || []).map((id) => getFoodTypeLabel(id, s.customFoodTypes)).join(', ') || 'Chưa phân loại')} · ${escapeHtml(p.address || p.street)}${p.phone ? ` · SĐT: ${escapeHtml(p.phone)}` : ''} · ${formatPriceRange(p)} · Gửi bởi ${escapeHtml(p.submittedBy)}</div>
                <div class="row-sub tabular" style="color:var(--jade);font-weight:700">Giờ mở: ${escapeHtml(formatOpenHours(p))} · ${escapeHtml(formatOpenDays(p))} · ${escapeHtml(getDeliveryModeMeta(p.deliveryMode).detailLabel)} (Tự xếp: ${escapeHtml(slotText)})</div>
                <div class="row-sub" style="color:var(--ink-primary)">${escapeHtml(p.reason)}</div>
                <div class="admin-thumb-strip">
                  ${thumbs.map((t) => `<div class="admin-thumb-item"><img src="${t.src}" alt="${t.label} của ${escapeHtml(p.name)}"><span>${t.label}</span></div>`).join('')}
                </div>
                <div style="margin-top:8px">
                  <a href="${getMapsUrl(p)}" target="_blank" rel="noopener noreferrer" style="font-size:12.5px;font-weight:700;color:var(--jade);text-decoration:underline">${p.location?.mapsUrl ? 'Xem đúng vị trí ghim trên Google Maps' : 'Tìm vị trí trên Google Maps'}</a>
                </div>
              </div>
              <div style="display:flex;gap:6px">
                <button class="btn btn-jade btn-sm adm-approve" data-id="${p.id}" type="button">Duyệt đăng</button>
                <button class="btn btn-danger-soft btn-sm adm-reject" data-id="${p.id}" type="button">Xóa</button>
              </div>
            </div>`;
            })
            .join('')}</div>`
        : `<div class="empty-state"><h3>Không còn bài chờ duyệt</h3><p>Tất cả đóng góp từ cộng đồng đã được xử lý gọn gàng.</p></div>`;

      const reportHtml = ui.cloudReports.length
        ? `<h4 style="font-size:15px;font-weight:800;margin:18px 0 8px">Báo cáo cập nhật từ cộng đồng</h4>
           <div class="stack-list">${ui.cloudReports
             .map(
               (r) => `
             <div class="row-item">
               <div class="row-main">
                 <div class="row-title">${escapeHtml(r.placeName)} — ${escapeHtml(r.type)} ${r.status === 'resolved' ? '<span class="badge badge-fresh">Đã xử lý</span>' : ''}</div>
                 <div class="row-sub">${escapeHtml(r.note || 'Không có ghi chú')} · ${escapeHtml(r.by)}</div>
               </div>
               ${r.status !== 'resolved' ? `<button class="btn btn-secondary btn-sm adm-resolve-rep" data-id="${r.id}" type="button">Đã xử lý</button>` : ''}
             </div>`
             )
             .join('')}</div>`
        : '';

      const areaReqHtml = ui.cloudAreaRequests.length
        ? `<h4 style="font-size:15px;font-weight:800;margin:18px 0 8px">Đề xuất mở rộng khu vực</h4>
           <div class="stack-list">${ui.cloudAreaRequests.map((a) => `<div class="row-item"><div class="row-main"><div class="row-title">${escapeHtml(a.area)}</div><div class="row-sub">Người đề xuất: ${escapeHtml(a.by)}</div></div></div>`).join('')}</div>`
        : '';

      inner.innerHTML = pendingHtml + reportHtml + areaReqHtml;

      inner.querySelectorAll('.adm-approve').forEach((b) => {
        b.addEventListener('click', async () => {
          b.disabled = true;
          try {
            await approveCloudPlace(b.dataset.id, { verified: true });
            showToast('Đã duyệt và đưa quán lên hệ thống!', 'success');
          } catch (err) {
            b.disabled = false;
            showToast(err.message || 'Không duyệt được bài.', 'warn');
          }
        });
      });

      inner.querySelectorAll('.adm-reject').forEach((b) => {
        b.addEventListener('click', async () => {
          b.disabled = true;
          try {
            await deleteCloudPlace(b.dataset.id);
            showToast('Đã xóa bài chờ duyệt.');
          } catch (err) {
            b.disabled = false;
            showToast(err.message || 'Không xóa được bài.', 'warn');
          }
        });
      });

      inner.querySelectorAll('.adm-resolve-rep').forEach((b) => {
        b.addEventListener('click', async () => {
          b.disabled = true;
          try {
            await resolveCloudReport(b.dataset.id);
            showToast('Đã đánh dấu xử lý xong!', 'success');
          } catch (err) {
            b.disabled = false;
            showToast(err.message || 'Không thể cập nhật.', 'warn');
          }
        });
      });
    } else if (ui.adminTab === 'feedbacks') {
      const fbHtml = ui.cloudFeedbacks.length
        ? `<div class="stack-list">${ui.cloudFeedbacks
            .map((f) => {
              const topicLabel = FEEDBACK_TOPICS.find((t) => t.id === f.topic)?.label || 'Góp ý khác';
              const createdText = f.createdAt ? formatDateVi(f.createdAt) : '';
              return `
            <div class="row-item" style="align-items:flex-start">
              <div class="row-main">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px">
                  <span class="badge ${f.status === 'resolved' ? 'badge-fresh' : 'badge-gold'}">${f.status === 'resolved' ? 'Đã xử lý' : 'Mới'}</span>
                  <span class="badge badge-neutral">${escapeHtml(topicLabel)}</span>
                  <span class="row-sub tabular">${escapeHtml(createdText)}</span>
                </div>
                <div class="row-title" style="font-size:13.5px;font-weight:700">${escapeHtml(f.authorName || 'Thành viên')}</div>
                <div class="row-sub" style="color:var(--ink-primary);white-space:pre-line;margin-top:4px">${escapeHtml(f.message)}</div>
              </div>
              <div style="display:flex;gap:6px;flex-direction:column">
                ${f.status !== 'resolved' ? `<button class="btn btn-jade btn-sm adm-fb-resolve" data-id="${f.id}" type="button">Đã xử lý</button>` : ''}
                <button class="btn btn-danger-soft btn-sm adm-fb-delete" data-id="${f.id}" type="button">Xóa</button>
              </div>
            </div>`;
            })
            .join('')}</div>`
        : `<div class="empty-state"><h3>Chưa có góp ý nào</h3><p>Góp ý từ cộng đồng gửi trực tiếp trên web sẽ hiển thị tại đây.</p></div>`;
      inner.innerHTML = fbHtml;

      inner.querySelectorAll('.adm-fb-resolve').forEach((btn) => {
        btn.addEventListener('click', async () => {
          btn.disabled = true;
          try {
            await resolveCloudFeedback(btn.dataset.id);
            showToast('Đã đánh dấu góp ý là đã xử lý.', 'success');
          } catch (err) {
            btn.disabled = false;
            showToast(err.message || 'Không cập nhật được góp ý.', 'warn');
          }
        });
      });
      inner.querySelectorAll('.adm-fb-delete').forEach((btn) => {
        btn.addEventListener('click', async () => {
          btn.disabled = true;
          try {
            await deleteCloudFeedback(btn.dataset.id);
            showToast('Đã xóa góp ý.', 'info');
          } catch (err) {
            btn.disabled = false;
            showToast(err.message || 'Không xóa được góp ý.', 'warn');
          }
        });
      });
    } else if (ui.adminTab === 'users') {
      inner.innerHTML = `
        <p style="font-size:13px;color:var(--ink-secondary);margin-bottom:10px">Admin có thể cấp hoặc thu hồi quyền <strong>Thổ địa (tài khoản uy tín)</strong> để đăng quán thẳng không chờ duyệt.</p>
        ${ui.cloudUsers.length
          ? `<div class="stack-list">
              ${ui.cloudUsers
                .map((u) => {
                  const isSelfAdmin = u.role === 'admin';
                  return `
                <div class="row-item">
                  <div class="row-main">
                    <div class="row-title">${escapeHtml(u.name)} <span class="badge ${u.role === 'trusted' ? 'badge-fresh' : u.role === 'vip' ? 'badge-gold' : u.role === 'admin' ? 'badge-fav' : 'badge-neutral'}">${ROLE_DEFS[u.role]?.label || u.role}</span></div>
                    <div class="row-sub">Tham gia ${formatDateVi(u.createdAt)}</div>
                  </div>
                  ${isSelfAdmin
                    ? '<span class="badge badge-fav">Quản trị</span>'
                    : `<button class="btn ${u.role === 'trusted' ? 'btn-danger-soft' : 'btn-jade'} btn-sm adm-toggle-trust" data-uid="${u.id}" data-cur="${u.role}" type="button">
                        ${u.role === 'trusted' ? 'Gỡ quyền Thổ địa' : 'Chọn làm Thổ địa'}
                      </button>`}
                </div>`;
                })
                .join('')}
            </div>`
          : '<div class="empty-state"><h3>Chưa có người dùng khác</h3><p>Khi thành viên đăng nhập Google, tên sẽ xuất hiện tại đây.</p></div>'}`;

      inner.querySelectorAll('.adm-toggle-trust').forEach((b) => {
        b.addEventListener('click', async () => {
          b.disabled = true;
          const nextRole = b.dataset.cur === 'trusted' ? 'member' : 'trusted';
          try {
            await updateCloudUserRole(b.dataset.uid, nextRole);
            showToast(nextRole === 'trusted' ? 'Đã cấp quyền Thổ địa!' : 'Đã gỡ quyền Thổ địa.', 'success');
          } catch (err) {
            b.disabled = false;
            showToast(err.message || 'Không cập nhật được quyền.', 'warn');
          }
        });
      });
    } else if (ui.adminTab === 'config') {
      inner.innerHTML = `
        <div class="surface-card form-grid">
          <h4 style="font-size:15.5px;font-weight:800">Cấu hình hệ thống (đồng bộ trực tiếp Firebase)</h4>
          <div class="form-grid cols-2">
            <div class="field">
              <label for="cfg-days">Số ngày chống ngán (TK Thường)</label>
              <input class="input tabular" id="cfg-days" type="number" min="1" max="60" value="${s.config.antiRepeatDaysDefault}">
            </div>
            <div class="field">
              <label for="cfg-vip-price">Giá VIP 1 tháng dự kiến (đ)</label>
              <input class="input tabular" id="cfg-vip-price" type="number" step="1000" value="${s.config.vipPlans[0].price}">
            </div>
          </div>
          <div class="field">
            <label for="cfg-zalo-url">Link Zalo liên hệ (chỉ hiện biểu tượng, không in số ra web)</label>
            <input class="input" id="cfg-zalo-url" type="url" maxlength="120" value="${escapeHtml(getZaloContactUrl())}" placeholder="https://zalo.me/...">
            <span class="field-hint">Để trống nếu muốn tạm ẩn nút Zalo ở chân trang và bảng Liên hệ.</span>
          </div>
          <div class="chip-row">
            <button class="chip ${s.config.featureFlags.freeLaunchMode ? 'active' : ''}" id="flag-free-launch" type="button">Mở Free VIP &amp; Chủ quán</button>
            <button class="chip ${s.config.featureFlags.swipeMode ? 'active' : ''}" id="flag-swipe" type="button">Bật Vuốt thẻ</button>
            <button class="chip ${s.config.featureFlags.coupleMatch ? 'active' : ''}" id="flag-couple" type="button">Bật Chế độ Cặp đôi</button>
            <button class="chip ${s.config.featureFlags.ownerPortal ? 'active' : ''}" id="flag-owner" type="button">Bật Cổng Chủ quán</button>
          </div>
          <button class="btn btn-primary" id="cfg-save-btn" type="button">Lưu cấu hình toàn hệ thống</button>

          <div class="divider"></div>
          <h4 style="font-size:15.5px;font-weight:800">Sao lưu dữ liệu (Google Drive)</h4>
          <p style="font-size:13px;color:var(--ink-secondary)">Xuất toàn bộ quán ăn, bình luận và cấu hình hiện tại thành file <code>.json</code> để lưu trữ dự phòng trên Google Drive.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-secondary btn-sm" id="btn-export-json" type="button">Tải bản sao lưu (.json)</button>
          </div>
        </div>`;

      inner.querySelector('#flag-free-launch')?.addEventListener('click', (e) => e.currentTarget.classList.toggle('active'));
      inner.querySelector('#flag-swipe')?.addEventListener('click', (e) => e.currentTarget.classList.toggle('active'));
      inner.querySelector('#flag-couple')?.addEventListener('click', (e) => e.currentTarget.classList.toggle('active'));
      inner.querySelector('#flag-owner')?.addEventListener('click', (e) => e.currentTarget.classList.toggle('active'));

      inner.querySelector('#cfg-save-btn')?.addEventListener('click', async (e) => {
        const btn = e.currentTarget;
        const days = Math.max(1, Number(inner.querySelector('#cfg-days').value) || 7);
        const vipPrice = Math.max(0, Number(inner.querySelector('#cfg-vip-price').value) || 29000);
        const contactZaloUrl = inner.querySelector('#cfg-zalo-url').value.trim();
        if (contactZaloUrl && !/^https:\/\/zalo\.me\/[A-Za-z0-9._-]{3,80}$/.test(contactZaloUrl)) {
          showToast('Link Zalo cần đúng dạng https://zalo.me/... (hoặc để trống để ẩn).', 'warn');
          return;
        }
        const freeLaunchMode = inner.querySelector('#flag-free-launch').classList.contains('active');
        const swipeMode = inner.querySelector('#flag-swipe').classList.contains('active');
        const coupleMatch = inner.querySelector('#flag-couple').classList.contains('active');
        const ownerPortal = inner.querySelector('#flag-owner').classList.contains('active');
        btn.disabled = true;
        btn.textContent = 'Đang lưu...';
        try {
          const cleanTypes = sanitizeCustomFoodTypes(s.customFoodTypes);
          await saveCloudAppConfig({
            freeLaunchMode,
            antiRepeatDaysDefault: days,
            vipMonthlyPrice: vipPrice,
            swipeMode,
            coupleMatch,
            ownerPortal,
            contactZaloUrl,
            customFoodTypes: cleanTypes,
          });
          ui.cloudConfigExists = true;
          ui.lastRemoteCustomFoodTypes = cleanTypes;
          ui.lastCustomTypesSyncSig = JSON.stringify(cleanTypes.map((x) => `${x.id}:${x.label}`));
          showToast('Đã lưu cấu hình lên Firebase cho mọi người dùng!', 'success');
        } catch (err) {
          showToast(err.message || 'Không lưu được cấu hình.', 'warn');
        } finally {
          btn.disabled = false;
          btn.textContent = 'Lưu cấu hình toàn hệ thống';
        }
      });

      inner.querySelector('#btn-export-json')?.addEventListener('click', () => {
        const blob = new Blob([exportBackupJson()], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `an-gi-hom-nay-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(a.href);
        showToast('Đã tải xuống file sao lưu JSON!', 'success');
      });
    }
  }
}

const FEEDBACK_TOPICS = [
  { id: 'feature', label: 'Góp ý tính năng' },
  { id: 'bug', label: 'Báo lỗi web' },
  { id: 'owner', label: 'Hợp tác / Chủ quán' },
  { id: 'copyright', label: 'Yêu cầu gỡ / sửa nội dung' },
  { id: 'other', label: 'Ý kiến khác' },
];

function getZaloContactUrl() {
  const url = String(getState().config?.contact?.zaloUrl ?? 'https://zalo.me/0936559126').trim();
  return /^https:\/\/zalo\.me\/[A-Za-z0-9._-]{3,80}$/.test(url) ? url : '';
}

function syncFooterUI() {
  const yearEl = document.getElementById('footer-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  const zaloEl = document.getElementById('footer-zalo-link');
  const zaloUrl = getZaloContactUrl();
  if (zaloEl) {
    if (zaloUrl) {
      zaloEl.href = zaloUrl;
      zaloEl.hidden = false;
    } else {
      zaloEl.hidden = true;
    }
  }
}

function openFeedbackModal(defaultTopic = 'feature') {
  const s = getState();
  const zaloUrl = getZaloContactUrl();
  const isLoggedIn = s.currentRole !== 'guest';

  openModal(`
    <div class="modal-head">
      <h3 class="modal-title">Liên hệ &amp; Góp ý</h3>
      <button class="modal-close" type="button" data-close-modal aria-label="Đóng">✕</button>
    </div>
    <div class="form-grid">
      ${zaloUrl ? `
        <a class="contact-zalo-card" href="${escapeHtml(zaloUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Mở Zalo nhắn tin góp ý">
          <span class="contact-zalo-left">
            <span class="zalo-icon" aria-hidden="true">Z</span>
            <span class="contact-zalo-meta">
              <strong>Nhắn trực tiếp qua Zalo</strong>
              <span>Bấm để mở ứng dụng Zalo (không công khai SĐT)</span>
            </span>
          </span>
          <span aria-hidden="true" style="font-size:18px;font-weight:800">›</span>
        </a>` : ''}

      <div class="divider" style="margin:2px 0"></div>
      <h4 style="font-size:14.5px;font-weight:800;margin:0">Gửi góp ý trực tiếp trên web</h4>

      ${isLoggedIn ? `
        <form id="feedback-form" class="form-grid">
          <div class="field">
            <label for="fb-topic">Chủ đề</label>
            <select class="select" id="fb-topic">
              ${FEEDBACK_TOPICS.map((t) => `<option value="${t.id}" ${t.id === defaultTopic ? 'selected' : ''}>${escapeHtml(t.label)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="fb-message">Nội dung góp ý *</label>
            <textarea class="textarea" id="fb-message" rows="4" minlength="5" maxlength="1000" required placeholder="Mô tả ý tưởng, lỗi bạn gặp phải hoặc đường dẫn quán cần chỉnh sửa / gỡ bỏ..."></textarea>
            <span class="field-hint">Chỉ quản trị viên Bacninh.food xem được góp ý này (tối thiểu 5 ký tự).</span>
          </div>
          <button class="btn btn-primary btn-block" id="fb-submit-btn" type="submit">Gửi góp ý cho Bacninh.food</button>
        </form>
      ` : `
        <div class="preview-note" style="flex-direction:column;align-items:flex-start;gap:10px">
          <span>Để hạn chế tin rác, vui lòng <strong>đăng nhập Google</strong> trước khi gửi góp ý trực tiếp trên web (hoặc nhắn nhanh qua nút Zalo ở trên).</span>
          <button class="btn btn-primary btn-sm" id="fb-go-login" type="button">Đăng nhập Google để gửi góp ý</button>
        </div>
      `}
    </div>
  `);

  document.getElementById('fb-go-login')?.addEventListener('click', () => {
    closeModal();
    ui.authError = '';
    switchView('account');
  });

  document.getElementById('feedback-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('fb-submit-btn');
    const topic = document.getElementById('fb-topic').value;
    const message = document.getElementById('fb-message').value.trim();
    if (message.length < 5) {
      showToast('Vui lòng nhập nội dung góp ý tối thiểu 5 ký tự.', 'warn');
      return;
    }
    btn.disabled = true;
    btn.textContent = 'Đang gửi...';
    try {
      await createCloudFeedback({ topic, message });
      closeModal();
      showToast('Cảm ơn bạn! Đã gửi góp ý tới Bacninh.food.', 'success');
    } catch (err) {
      btn.disabled = false;
      btn.textContent = 'Gửi góp ý cho Bacninh.food';
      showToast(err.message || 'Không gửi được góp ý lúc này.', 'warn');
    }
  });
}

function openLegalModal(kind) {
  const year = new Date().getFullYear();
  if (kind === 'feedback') {
    openFeedbackModal('feature');
    return;
  }

  let title = '';
  let html = '';
  if (kind === 'terms') {
    title = 'Điều khoản sử dụng';
    html = `
      <div class="legal-content">
        <p>Chào mừng bạn đến với <strong>Bacninh.food</strong> — ứng dụng web cộng đồng <em>Ăn gì hôm nay</em> giúp mọi người chọn quán ăn ngon nhanh chóng và khách quan.</p>
        <div>
          <h4>1. Nội dung do cộng đồng đóng góp</h4>
          <ul>
            <li>Thông tin quán (giờ mở cửa, giá tham khảo, địa chỉ, ảnh thực tế) và đánh giá/bình luận do người dùng tự nguyện chia sẻ.</li>
            <li>Người đăng cam kết cung cấp thông tin trung thực, tôn trọng trải nghiệm thực tế, không đăng spam, quảng cáo rác hay ngôn từ xúc phạm.</li>
          </ul>
        </div>
        <div>
          <h4>2. Quyền kiểm duyệt</h4>
          <ul>
            <li>Quản trị viên <strong>Bacninh.food</strong> có quyền duyệt, chỉnh sửa hoặc gỡ bỏ bài viết/hình ảnh/bình luận sai sự thật, vi phạm pháp luật hoặc gây hiểu nhầm mà không cần báo trước.</li>
          </ul>
        </div>
        <div>
          <h4>3. Miễn trừ trách nhiệm</h4>
          <p>Giá bán, thực đơn và giờ phục vụ của quán có thể thay đổi theo thực tế. Bacninh.food chỉ đóng vai trò gợi ý tham khảo và luôn khuyến khích bạn kiểm tra lại trước khi di chuyển.</p>
        </div>
        <div class="legal-updated">Bản quyền © ${year} <strong>Bacninh.food</strong> · Cập nhật lần cuối: 12/${year}.</div>
      </div>`;
  } else if (kind === 'privacy') {
    title = 'Chính sách bảo mật';
    html = `
      <div class="legal-content">
        <p><strong>Bacninh.food</strong> tôn trọng quyền riêng tư của bạn và chỉ thu thập tối thiểu dữ liệu cần thiết để vận hành tính năng cộng đồng.</p>
        <div>
          <h4>1. Thông tin đăng nhập</h4>
          <ul>
            <li>Hệ thống sử dụng <strong>Google Sign-In (Firebase Authentication)</strong>. Chúng tôi không bao giờ thấy hoặc lưu mật khẩu Google của bạn.</li>
            <li>Chỉ lưu tên hiển thị, ảnh đại diện (từ Google) và vai trò tài khoản để gắn tên khi bạn đóng góp quán hoặc bình luận.</li>
          </ul>
        </div>
        <div>
          <h4>2. Dữ liệu bạn chia sẻ</h4>
          <ul>
            <li>Bài đóng góp quán, ảnh quán và bình luận đánh giá được hiển thị công khai sau khi hợp lệ.</li>
            <li>Góp ý gửi qua mục <strong>Liên hệ &amp; Góp ý</strong> chỉ hiển thị riêng cho quản trị viên Bacninh.food.</li>
            <li>Lịch sử ăn uống và danh sách quán yêu thích được lưu cục bộ trên thiết bị của bạn để phục vụ tính năng chống ngán.</li>
          </ul>
        </div>
        <div>
          <h4>3. Cam kết bảo mật</h4>
          <p>Chúng tôi không bán, cho thuê hoặc chia sẻ trái phép thông tin người dùng cho bên thứ ba. Bạn có thể tự sửa/xóa bình luận của mình bất cứ lúc nào.</p>
        </div>
        <div class="legal-updated">Bản quyền © ${year} <strong>Bacninh.food</strong> · Cập nhật lần cuối: 12/${year}.</div>
      </div>`;
  } else {
    title = 'Bản quyền & Gỡ nội dung';
    html = `
      <div class="legal-content">
        <p>© ${year} <strong>Bacninh.food</strong>. Giao diện, mã nguồn, logo và cấu trúc dữ liệu của website thuộc quyền quản lý của <strong>Bacninh.food</strong>.</p>
        <div>
          <h4>1. Hình ảnh &amp; thông tin quán</h4>
          <ul>
            <li>Ảnh và mô tả quán ăn trên hệ thống do cộng đồng địa phương hoặc chủ quán trực tiếp tải lên nhằm mục đích giới thiệu quán.</li>
            <li>Chúng tôi luôn tôn trọng quyền tác giả và quyền hình ảnh của cá nhân, chủ quán.</li>
          </ul>
        </div>
        <div>
          <h4>2. Yêu cầu chỉnh sửa hoặc gỡ bỏ</h4>
          <p>Nếu bạn là chủ quán hoặc chủ sở hữu hình ảnh và muốn cập nhật thông tin, đính chính bản quyền hoặc gỡ bỏ nội dung khỏi <strong>Bacninh.food</strong>, vui lòng liên hệ trực tiếp — chúng tôi sẽ xử lý sớm nhất.</p>
        </div>
        <button class="btn btn-primary btn-block" id="legal-open-takedown" type="button">Gửi yêu cầu chỉnh sửa / gỡ nội dung</button>
      </div>`;
  }

  openModal(`
    <div class="modal-head">
      <h3 class="modal-title">${title}</h3>
      <button class="modal-close" type="button" data-close-modal aria-label="Đóng">✕</button>
    </div>
    ${html}
  `);

  document.getElementById('legal-open-takedown')?.addEventListener('click', () => {
    openFeedbackModal('copyright');
  });
}

function renderActiveView() {
  document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
  document.getElementById(`view-${ui.view}`)?.classList.add('active');
  document.querySelectorAll('[data-nav]').forEach((b) => {
    b.classList.toggle('active', b.dataset.nav === ui.view);
  });

  if (ui.view === 'pick') renderPickView();
  if (ui.view === 'explore') renderExploreView();
  if (ui.view === 'submit') renderSubmitView();
  if (ui.view === 'vip') renderVipView();
  if (ui.view === 'account') renderAccountView();
}

function switchView(view) {
  ui.view = view;
  renderActiveView();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function refreshChrome() {
  const s = getState();
  const area = getCurrentArea();
  const role = ROLE_DEFS[s.currentRole] || ROLE_DEFS.guest;
  document.getElementById('current-area-label').textContent = area.ward;
  const chip = document.getElementById('btn-role-chip');
  chip.className = `role-chip ${s.currentRole === 'guest' ? '' : role.badgeClass}`;
  const label = document.getElementById('role-chip-label');
  if (s.currentRole === 'guest') {
    label.textContent = 'Đăng nhập';
    chip.title = 'Đăng nhập Google';
  } else {
    const shortName = String(s.currentUserName || '').trim().split(/\s+/).slice(-2).join(' ');
    label.textContent = `${shortName} · ${role.label}`;
    chip.title = 'Mở hồ sơ tài khoản';
  }

  const pending = s.places.filter((p) => p.status === 'pending').length;
  const openFeedbacks = ui.cloudFeedbacks.filter((f) => f.status !== 'resolved').length;
  const totalBadge = pending + openFeedbacks;
  const badge = document.getElementById('admin-pending-badge');
  if (s.currentRole === 'admin' && totalBadge > 0) {
    badge.style.display = 'grid';
    badge.textContent = String(totalBadge);
  } else {
    badge.style.display = 'none';
  }
  syncFooterUI();
}

let unsubPlaces = null;
let unsubScoped = [];

function clearScopedSubs() {
  unsubScoped.forEach((fn) => {
    try { fn(); } catch {}
  });
  unsubScoped = [];
}

function shouldSkipLiveRerender() {
  if (ui.view === 'submit' || ui.foodTypeModalOpen) return true;
  const activeId = document.activeElement?.id || '';
  if (activeId === 'explore-search' || activeId === 'ft-modal-search') return true;
  return false;
}

async function maybeAutoSyncCustomFoodTypes() {
  if (!ui.cloudConfigLoaded) return;
  const user = getFirebaseUser();
  if (!user || !isFirebaseAdminUser(user)) return;
  const localTypes = sanitizeCustomFoodTypes(getState().customFoodTypes);
  const remoteTypes = sanitizeCustomFoodTypes(ui.lastRemoteCustomFoodTypes);
  if (!hasUnsyncedCustomFoodTypes(localTypes, remoteTypes)) return;
  const merged = mergeCustomFoodTypes(remoteTypes, localTypes, { preferIncoming: true });
  const sig = JSON.stringify(merged.map((x) => `${x.id}:${x.label}`));
  if (sig === ui.lastCustomTypesSyncSig) return;
  ui.lastCustomTypesSyncSig = sig;
  try {
    const initFree = !ui.cloudConfigExists
      ? Boolean(getState().config?.featureFlags?.freeLaunchMode)
      : undefined;
    const saved = await saveCloudCustomFoodTypes(merged, { initFreeLaunchMode: initFree });
    ui.cloudConfigExists = true;
    ui.lastRemoteCustomFoodTypes = saved;
    console.info(`Đã đồng bộ ${saved.length} loại món tùy chỉnh lên Firebase.`);
  } catch (err) {
    console.warn('Auto-sync customFoodTypes failed:', err);
  }
}

function applyCloudPlaces(list) {
  updateState((st) => {
    st.places = list;
  });
  ui.cloudPlacesLoaded = true;
  refreshChrome();
  if (!shouldSkipLiveRerender() && (ui.view === 'pick' || ui.view === 'explore' || ui.view === 'account')) {
    renderActiveView();
  }
}

function init() {
  document.querySelectorAll('[data-nav]').forEach((b) => {
    b.addEventListener('click', () => switchView(b.dataset.nav));
  });
  document.querySelectorAll('[data-footer-modal]').forEach((b) => {
    b.addEventListener('click', () => openLegalModal(b.dataset.footerModal));
  });
  document.getElementById('btn-area-picker')?.addEventListener('click', openAreaModal);
  document.getElementById('btn-role-chip')?.addEventListener('click', () => {
    ui.authError = '';
    switchView('account');
  });
  document.getElementById('modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'modal-backdrop') closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  refreshChrome();
  renderActiveView();

  // Cấu hình chung toàn hệ thống từ Firestore
  try {
    subscribeAppConfig((cfg, meta) => {
      ui.cloudConfigLoaded = true;
      ui.cloudConfigExists = Boolean(meta?.exists && cfg);
      if (cfg) {
        const remoteTypes = Array.isArray(cfg.customFoodTypes)
          ? sanitizeCustomFoodTypes(cfg.customFoodTypes)
          : [];
        ui.lastRemoteCustomFoodTypes = remoteTypes;
        updateState((st) => {
          if (typeof cfg.freeLaunchMode === 'boolean') st.config.featureFlags.freeLaunchMode = cfg.freeLaunchMode;
          if (typeof cfg.swipeMode === 'boolean') st.config.featureFlags.swipeMode = cfg.swipeMode;
          if (typeof cfg.coupleMatch === 'boolean') st.config.featureFlags.coupleMatch = cfg.coupleMatch;
          if (typeof cfg.ownerPortal === 'boolean') st.config.featureFlags.ownerPortal = cfg.ownerPortal;
          if (Number.isFinite(cfg.antiRepeatDaysDefault)) st.config.antiRepeatDaysDefault = cfg.antiRepeatDaysDefault;
          if (Number.isFinite(cfg.vipMonthlyPrice)) {
            st.config.vipPlans[0].price = cfg.vipMonthlyPrice;
            st.config.ownerPlans[0].price = cfg.vipMonthlyPrice;
          }
          if (Array.isArray(cfg.customFoodTypes)) {
            st.customFoodTypes = mergeCustomFoodTypes(st.customFoodTypes, remoteTypes, { preferIncoming: true });
          }
          if (typeof cfg.contactZaloUrl === 'string') {
            st.config.contact = { ...(st.config.contact || {}), zaloUrl: cfg.contactZaloUrl };
          }
        });
        refreshChrome();
        if (!shouldSkipLiveRerender()) renderActiveView();
      } else {
        ui.lastRemoteCustomFoodTypes = [];
      }
      maybeAutoSyncCustomFoodTypes();
    });
  } catch (err) {
    console.warn('Config sync skipped:', err);
  }

  // Danh sách quán đã duyệt công khai
  try {
    unsubPlaces = subscribeApprovedPlaces(
      (list) => applyCloudPlaces(list),
      () => { ui.cloudPlacesLoaded = true; if (!shouldSkipLiveRerender()) renderActiveView(); }
    );
  } catch {
    ui.cloudPlacesLoaded = true;
  }

  // Đồng bộ tài khoản Google & lắng nghe dữ liệu theo vai trò
  try {
    watchFirebaseAuth(async (user) => {
      clearScopedSubs();
      if (user) {
        const profile = await syncFirebaseUserProfile(user);
        const isAdmin = isFirebaseAdminUser(user);
        updateState((st) => {
          if (st.currentUserId && st.currentUserId !== user.uid) {
            saveActiveUserPersonalData(st);
          }
          st.currentUserId = user.uid;
          st.currentRole = isAdmin ? 'admin' : (profile?.role || 'member');
          st.currentUserName = profile?.displayName || user.displayName || 'Thành viên';
          st.authProvider = 'firebase';
          st.photoURL = profile?.photoURL || user.photoURL || '';
          st.ownerUpgraded = Boolean(profile?.ownerUpgraded);
          loadUserPersonalData(st, user.uid);
        });

        if (isAdmin) {
          maybeAutoSyncCustomFoodTypes();
          unsubPlaces?.();
          unsubPlaces = subscribeAllPlacesForAdmin(
            (list) => applyCloudPlaces(list),
            () => { ui.cloudPlacesLoaded = true; if (!shouldSkipLiveRerender()) renderActiveView(); }
          );
          unsubScoped.push(
            subscribeAllUsersForAdmin((list) => {
              ui.cloudUsers = list;
              if (ui.view === 'account' && ui.accountTab === 'admin' && ui.adminTab === 'users') renderAccountView();
            }),
            subscribeReportsForAdmin((list) => {
              ui.cloudReports = list;
              if (ui.view === 'account' && ui.accountTab === 'admin') renderAccountView();
            }),
            subscribeAreaRequestsForAdmin((list) => {
              ui.cloudAreaRequests = list;
              if (ui.view === 'account' && ui.accountTab === 'admin') renderAccountView();
            }),
            subscribeFeedbacksForAdmin((list) => {
              ui.cloudFeedbacks = list;
              refreshChrome();
              if (ui.view === 'account' && ui.accountTab === 'admin') renderAccountView();
            })
          );
        } else {
          unsubScoped.push(
            subscribeMySubmittedPlaces(user.uid, (mine) => {
              const approvedIds = new Set(mine.map((m) => m.id));
              const others = getState().places.filter((p) => !approvedIds.has(p.id) && p.status === 'approved');
              applyCloudPlaces([...mine, ...others].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
            })
          );
        }
        refreshChrome();
        renderActiveView();
        if (ui.openDetailPlaceId) {
          const panel = document.getElementById('detail-reviews-panel');
          if (panel) renderDetailReviewsSection(panel, ui.openDetailPlaceId);
        }
      } else {
        ui.cloudUsers = [];
        ui.cloudReports = [];
        ui.cloudAreaRequests = [];
        ui.cloudFeedbacks = [];
        if (getState().authProvider === 'firebase') {
          clearLocalSession();
        }
        unsubPlaces?.();
        unsubPlaces = subscribeApprovedPlaces(
          (list) => applyCloudPlaces(list),
          () => { ui.cloudPlacesLoaded = true; renderActiveView(); }
        );
        refreshChrome();
        renderActiveView();
        if (ui.openDetailPlaceId) {
          const panel = document.getElementById('detail-reviews-panel');
          if (panel) renderDetailReviewsSection(panel, ui.openDetailPlaceId);
        }
      }
    });
  } catch (err) {
    console.warn('Firebase Auth init skipped:', err);
  }

  // Lắng nghe bình luận & đánh giá theo thời gian thực từ Firestore
  try {
    subscribeAllReviews(
      (list) => {
        ui.cloudReviews = list;
        ui.cloudStatus = 'live';
        if (ui.view === 'pick' || ui.view === 'explore') {
          renderActiveView();
        }
        if (ui.openDetailPlaceId) {
          const panel = document.getElementById('detail-reviews-panel');
          if (panel && !document.activeElement?.matches?.('#detail-rev-text')) {
            renderDetailReviewsSection(panel, ui.openDetailPlaceId);
          }
          const freshPlace = getState().places.find((p) => p.id === ui.openDetailPlaceId);
          if (freshPlace) {
            const rr = getFirebaseReturnStats(freshPlace);
            const sum = getPlaceReviewSummary(getMergedReviews(), freshPlace.id);
            const rrEl = document.getElementById('detail-metric-rr');
            const starEl = document.getElementById('detail-header-star');
            if (rrEl) rrEl.textContent = rr ? `${rr.pct}% (${rr.total})` : 'Chưa có';
            if (starEl) {
              if (sum.avg !== null) {
                starEl.textContent = `★ ${sum.avg.toFixed(1)} (${sum.ratedCount})`;
                starEl.hidden = false;
              } else {
                starEl.hidden = true;
              }
            }
          }
        }
      },
      () => {
        ui.cloudStatus = 'offline';
        if (ui.openDetailPlaceId) {
          const panel = document.getElementById('detail-reviews-panel');
          if (panel) renderDetailReviewsSection(panel, ui.openDetailPlaceId);
        }
      }
    );
  } catch (err) {
    ui.cloudStatus = 'offline';
    console.warn('Firestore realtime reviews skipped:', err);
  }
}

init();
