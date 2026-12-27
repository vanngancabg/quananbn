import {
  AREAS,
  VENUE_TYPES,
  MEAL_SLOTS,
  PARKING_OPTIONS,
  QUICK_TAGS,
  PRICE_TIERS,
  ROLE_DEFS,
  detectCurrentMealSlot,
  formatVND,
  getFoodTypeLabel,
  getVenueTypeLabel,
} from './config.js';
import {
  getState,
  updateState,
  addAudit,
  isFreeLaunchMode,
  isVipActive,
  canPublishDirectly,
  getAntiRepeatDays,
  exportBackupJson,
  importBackupJson,
  resetDemoData,
  wasLastSaveOk,
  getAllFoodTypes,
  addCustomFoodType,
  getCurrentAccount,
  saveActiveUserPersonalData,
  loadUserPersonalData,
} from './services/store.js';
import {
  registerAccount,
  loginAccount,
  loginAsDemoAccount,
  logoutAccount,
  updateAccountProfile,
  changeAccountPassword,
  resetDemoPassword,
} from './modules/auth.js';
import {
  filterPlaces,
  formatHour,
  formatOpenHours,
  formatPriceRange,
  getMapsUrl,
  getPlaceFreshStatus,
  getPlaceReviewSummary,
  getReturnRate,
  isPlaceOpenNow,
  parseTimeToHour,
  inferMealSlotsFromHours,
} from './modules/picker.js';
import { MAX_PLACE_PHOTOS, compressImageFile } from './modules/image-upload.js';
import {
  buildMapsExploreUrl,
  getCurrentGpsPosition,
  parseGoogleMapsInput,
} from './modules/location.js';
import { LuckyWheel } from './modules/wheel.js';
import { renderSwipeDeck } from './modules/swipe.js';
import { renderCoupleMatch } from './modules/couple.js';
import {
  isFirebaseSignedIn,
  isFirebaseAdminUser,
  getFirebaseUser,
  normalizeLocalhostUrl,
  signInWithGoogle,
  signOutFirebase,
  watchFirebaseAuth,
  syncFirebaseUserProfile,
  subscribeAllReviews,
  createCloudReview,
  updateCloudReview,
  deleteCloudReview,
} from './services/firebase.js';

const GOOGLE_ICON_SVG = `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.2.8 3.9 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12z"/><path fill="#4285F4" d="M21.1 12.3c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.2 1-1 2.4-2.4 3.2l3.1 2.4c1.8-1.7 2.9-4.2 2.9-7.9z"/><path fill="#FBBC05" d="M6 12c0-.7.1-1.4.4-2.1L3.3 7.5C2.8 8.8 2.5 10.4 2.5 12s.3 3.2.8 4.5l3.1-2.4c-.3-.7-.4-1.4-.4-2.1z"/><path fill="#34A853" d="M12 21.5c2.6 0 4.8-.9 6.4-2.4l-3.1-2.4c-.9.6-2 1-3.3 1-2.5 0-4.7-1.7-5.5-4L3.3 16c1.6 3.2 4.9 5.5 8.7 5.5z"/></svg>`;

const ui = {
  view: 'pick',
  pickMode: 'list', // list | wheel | swipe | couple
  accountTab: 'history', // history | favorites | profile | owner | admin
  authTab: 'login', // login | register | forgot
  authError: '',
  authExternalUrl: '',
  cloudReviews: [],
  cloudStatus: 'connecting', // connecting | live | offline
  openDetailPlaceId: null,
  adminTab: 'pending', // pending | users | config | logs
  moreFiltersOpen: false,
  wheelRerollsUsed: 0,
  wheelResult: null,
  wheelInstance: null,
  draftSubmit: {
    venueType: 'food',
    selectedFoodTypes: [],
    openTime: '06:30',
    closeTime: '10:30',
    coverImage: null, // { dataUrl, sizeKB, name } — bắt buộc, hiển thị làm ảnh bìa
    venueImage: null, // { dataUrl, sizeKB, name } — tùy chọn, ảnh không gian/mặt tiền quán
    locationInput: '',
    locationResult: null, // { valid, location?, error? }
    gpsLoading: false,
  },
  filters: {
    venueType: 'food', // food | drink
    slot: detectCurrentMealSlot(),
    foodTypes: [],
    priceTier: 'all',
    street: 'all',
    tags: [],
    onlyOpen: false,
    freshMode: true,
    customDays: null,
    search: '',
  },
  exploreFilters: {
    venueType: 'all',
    slot: 'all',
    foodType: 'all',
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

function getCurrentArea() {
  const s = getState();
  return AREAS.find((a) => a.id === s.currentAreaId) || AREAS[0];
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
      priceTier: ui.filters.priceTier,
      street: ui.filters.street,
      tags: ui.filters.tags,
      onlyOpen: ui.filters.onlyOpen,
      freshMode: ui.filters.freshMode,
    },
    days,
    s.customFoodTypes
  );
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
  const galleryItems = place.coverImage
    ? [
        { src: place.coverImage, label: 'Ảnh bìa' },
        ...(place.venueImage ? [{ src: place.venueImage, label: 'Ảnh quán' }] : []),
      ]
    : (Array.isArray(place.images) && place.images.length ? place.images : [place.image]).map(
        (src, i) => ({ src, label: i === 0 ? 'Ảnh bìa' : 'Ảnh quán' })
      );
  const hasExactPin = Boolean(place.location?.mapsUrl || Number.isFinite(place.location?.lat));
  showToast(`Đã chốt "${place.name}"!`, 'success');
  openModal(`
    <div class="modal-head">
      <div>
        <span class="badge badge-fresh" style="margin-bottom:6px">Chốt đi thôi!</span>
        <h3 class="modal-title">${escapeHtml(place.name)}</h3>
      </div>
      <button class="modal-close" type="button" data-close-modal aria-label="Đóng">✕</button>
    </div>
    <div class="modal-gallery ${galleryItems.length > 1 ? 'cols-2' : ''}">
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
      ${escapeHtml(place.address)} · <strong class="tabular">${formatPriceRange(place)}</strong> · ${place.distanceKm} km
      ${hasExactPin ? ' <span class="badge badge-fresh" style="margin-left:4px">Vị trí chính xác</span>' : ''}
    </p>
    <div class="place-reason" style="margin-bottom:14px">${escapeHtml(place.reason)}</div>
    <p style="font-size:13px;color:var(--ink-secondary);margin-bottom:14px">
      Gửi xe: <strong>${escapeHtml(place.parking)}</strong> · Giờ bán: <strong class="tabular">${formatHour(place.openHour)} - ${formatHour(place.closeHour)}</strong>${place.phone ? ` · SĐT: <strong class="tabular">${escapeHtml(place.phone)}</strong>` : ''}
    </p>
    ${place.voucher ? `<div class="place-voucher" style="margin-bottom:14px">Ưu đãi VIP: ${escapeHtml(place.voucher)}</div>` : ''}
    <div style="display:flex;flex-direction:column;gap:8px">
      <a class="btn btn-primary btn-block" href="${getMapsUrl(place)}" target="_blank" rel="noopener noreferrer">${hasExactPin ? 'Mở Google Maps tới đúng vị trí ghim' : 'Mở Google Maps chỉ đường'}</a>
      ${place.phone ? `<a class="btn btn-jade btn-block" href="tel:${escapeHtml(String(place.phone).replace(/[^\d+]/g, ''))}">Gọi liên hệ quán (${escapeHtml(place.phone)})</a>` : ''}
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

function requireLogin(message, preferredTab = 'login') {
  if (getState().currentRole !== 'guest') return true;
  showToast(message || 'Vui lòng đăng nhập hoặc đăng ký tài khoản miễn phí!', 'warn');
  ui.authTab = preferredTab;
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
        <textarea class="textarea" id="rep-note" placeholder="VD: Quán chỉ bán đến 9h sáng..."></textarea>
      </div>
      <button class="btn btn-primary btn-block" type="button" id="rep-send">Gửi cho Admin / Thổ địa</button>
    </div>
  `);
  document.getElementById('rep-send').addEventListener('click', () => {
    const type = document.getElementById('rep-type').value;
    const note = document.getElementById('rep-note').value.trim();
    updateState((s) => {
      s.reports.unshift({
        id: 'rep-' + Date.now(),
        placeId: place.id,
        placeName: place.name,
        type,
        note,
        by: s.currentUserName,
        status: 'open',
      });
      addAudit(`Báo cập nhật "${place.name}": ${type}`);
    });
    closeModal();
    showToast('Đã gửi báo cáo — cảm ơn bạn giữ dữ liệu luôn mới!', 'success');
    refreshChrome();
  });
}

function openAreaModal() {
  const s = getState();
  openModal(`
    <div class="modal-head">
      <div>
        <h3 class="modal-title">Chọn khu vực ăn uống</h3>
        <p style="font-size:13px;color:var(--ink-secondary)">Khởi động tại phường Bắc Giang, sẽ mở rộng dần</p>
      </div>
      <button class="modal-close" type="button" data-close-modal aria-label="Đóng">✕</button>
    </div>
    <div class="stack-list" style="margin-bottom:16px">
      ${AREAS.map((a) => `
        <div class="row-item">
          <div class="row-main">
            <div class="row-title">${escapeHtml(a.ward)}</div>
            <div class="row-sub">Tỉnh/TP ${escapeHtml(a.province)} · ${a.status === 'active' ? 'Đang hoạt động' : 'Sắp mở rộng'}</div>
          </div>
          ${a.status === 'active'
            ? `<button class="btn ${s.currentAreaId === a.id ? 'btn-jade' : 'btn-secondary'} btn-sm area-select-btn" data-id="${a.id}">${s.currentAreaId === a.id ? 'Đang chọn' : 'Chọn'}</button>`
            : `<button class="btn btn-soft btn-sm area-vote-btn" data-ward="${escapeHtml(a.ward)}">Đề xuất mở sớm</button>`}
        </div>`).join('')}
    </div>
    <div class="divider"></div>
    <div class="field">
      <label for="new-area-input">Khu vực của bạn chưa có tên?</label>
      <div style="display:flex;gap:8px">
        <input class="input" id="new-area-input" placeholder="VD: Phường Tân Tiến, TP Bắc Ninh...">
        <button class="btn btn-primary btn-sm" id="btn-submit-area" type="button">Gửi</button>
      </div>
    </div>
  `);

  document.querySelectorAll('.area-select-btn').forEach((b) => {
    b.addEventListener('click', () => {
      updateState((st) => { st.currentAreaId = b.dataset.id; });
      closeModal();
      refreshChrome();
      renderActiveView();
    });
  });

  document.querySelectorAll('.area-vote-btn').forEach((b) => {
    b.addEventListener('click', () => {
      updateState((st) => {
        st.areaRequests.unshift({ area: b.dataset.ward, by: st.currentUserName, at: Date.now() });
      });
      showToast(`Đã ghi nhận đề xuất mở ${b.dataset.ward}!`, 'success');
    });
  });

  document.getElementById('btn-submit-area')?.addEventListener('click', () => {
    const val = document.getElementById('new-area-input').value.trim();
    if (!val) return;
    updateState((st) => {
      st.areaRequests.unshift({ area: val, by: st.currentUserName, at: Date.now() });
    });
    closeModal();
    showToast(`Cảm ơn! Đã lưu đề xuất khu vực "${val}".`, 'success');
  });
}

function openRoleSwitcherModal() {
  const s = getState();
  openModal(`
    <div class="modal-head">
      <div>
        <h3 class="modal-title">Chuyển vai trò trải nghiệm</h3>
        <p style="font-size:13px;color:var(--ink-secondary)">Xem thử toàn bộ luồng Thường, Thổ địa, VIP, Chủ quán và Admin</p>
      </div>
      <button class="modal-close" type="button" data-close-modal aria-label="Đóng">✕</button>
    </div>
    <div class="role-grid">
      ${Object.values(ROLE_DEFS)
        .map(
          (r) => `
        <button type="button" class="role-opt ${s.currentRole === r.id ? 'active' : ''}" data-role="${r.id}">
          <div class="role-opt-name">${r.label}</div>
          <div class="role-opt-desc">${r.desc}</div>
        </button>`
        )
        .join('')}
    </div>
    <p style="font-size:12px;color:var(--ink-muted);margin-top:12px">
      Bản xem trước lưu cục bộ trên trình duyệt — khi kết nối hệ thống đăng nhập thật, phân quyền sẽ được kiểm soát an toàn ở máy chủ.
    </p>
  `);
  document.querySelectorAll('.role-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      const role = btn.dataset.role;
      updateState((st) => {
        st.currentRole = role;
        const nameMap = {
          guest: 'Khách vãng lai',
          member: 'Bạn (Thành viên)',
          trusted: 'Bạn (Thổ địa)',
          vip: 'Bạn (Hội viên VIP)',
          owner: 'Bạn (Chủ quán)',
          admin: 'Bạn (Admin)',
        };
        st.currentUserName = nameMap[role] || 'Bạn';
      });
      if (role === 'owner') ui.accountTab = 'owner';
      if (role === 'admin') ui.accountTab = 'admin';
      closeModal();
      showToast(`Đã chuyển sang vai trò ${ROLE_DEFS[role].label}`);
      refreshChrome();
      renderActiveView();
    });
  });
}

function openVipCheckoutModal(plan, kind = 'vip') {
  if (!requireLogin('Vui lòng đăng nhập hoặc đăng ký trước khi nâng cấp gói!', 'register')) return;
  const s = getState();
  const freeMode = isFreeLaunchMode();
  const code = `AGHN-${kind.toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

  const applyUpgrade = () => {
    updateState((st) => {
      const acc = st.accounts.find((a) => a.id === st.currentUserId);
      const uRow = st.users.find((u) => u.id === st.currentUserId);
      if (kind === 'owner') {
        st.ownerUpgraded = true;
        if (st.currentRole !== 'admin') st.currentRole = 'owner';
        if (acc) {
          acc.ownerUpgraded = true;
          if (acc.role !== 'admin') acc.role = 'owner';
        }
        if (uRow && uRow.role !== 'admin') uRow.role = 'owner';
        addAudit(
          freeMode
            ? `Nâng cấp Chủ quán miễn phí (giai đoạn đầu)`
            : `Kích hoạt gói nâng cấp Chủ quán (${plan.label}) — mã ${code}`
        );
      } else {
        const days = freeMode ? 365 : plan.days;
        const exp = Date.now() + days * 24 * 60 * 60 * 1000;
        st.vipExpiresAt = exp;
        if (st.currentRole === 'member' || st.currentRole === 'trusted') st.currentRole = 'vip';
        if (acc) {
          acc.vipExpiresAt = exp;
          if (acc.role === 'member' || acc.role === 'trusted') acc.role = 'vip';
        }
        if (uRow && (uRow.role === 'member' || uRow.role === 'trusted')) uRow.role = 'vip';
        addAudit(
          freeMode
            ? `Kích hoạt tài khoản VIP miễn phí (VIP đang phát triển - Free)`
            : `Thanh toán tự động gói VIP ${plan.label} (${formatVND(plan.price)}) — mã ${code}`
        );
      }
    });
    if (kind === 'owner') ui.accountTab = 'owner';
    closeModal();
    showToast(
      freeMode
        ? (kind === 'owner' ? 'Đã nâng cấp tài khoản Chủ quán miễn phí!' : 'Đã kích hoạt tài khoản VIP miễn phí!')
        : (kind === 'owner' ? 'Đã mở khóa gói nâng cấp Chủ quán!' : 'Chúc mừng! Tài khoản đã tự động lên VIP!'),
      'success'
    );
    refreshChrome();
    renderActiveView();
  };

  if (freeMode) {
    openModal(`
      <div class="modal-head">
        <div>
          <span class="badge badge-fresh" style="margin-bottom:6px">${kind === 'owner' ? 'Đang mở · Free' : 'VIP đang phát triển · Free'}</span>
          <h3 class="modal-title">${kind === 'owner' ? 'Nâng cấp Chủ quán miễn phí' : 'Kích hoạt tài khoản VIP miễn phí'}</h3>
        </div>
        <button class="modal-close" type="button" data-close-modal aria-label="Đóng">✕</button>
      </div>
      <div style="text-align:center;padding:10px 0 14px">
        <div style="font-size:32px;font-weight:800;color:var(--jade)" class="tabular">0đ</div>
        <p style="font-size:13.5px;color:var(--ink-secondary);margin-top:6px;line-height:1.5">
          ${kind === 'owner'
            ? 'Giai đoạn đầu ưu tiên cộng đồng đóng góp, mở miễn phí toàn bộ quyền lợi <strong>Chủ quán</strong> (quản lý quán, gắn voucher, xem thống kê).'
            : 'Hiện toàn bộ tính năng <strong>VIP</strong> đã được mở sẵn miễn phí cho mọi người dùng! Bấm xác nhận nếu bạn muốn gắn huy hiệu VIP trên tài khoản.'}
        </p>
        <p style="font-size:12px;color:var(--ink-muted);margin-top:8px">
          (Giá dự kiến ở giai đoạn sau khi cộng đồng lớn mạnh: ${formatVND(plan.price)}/tháng)
        </p>
      </div>
      <button class="btn btn-jade btn-lg btn-block" id="btn-free-activate" type="button">
        ${kind === 'owner' ? 'Nâng cấp Chủ quán miễn phí ngay' : 'Kích hoạt huy hiệu VIP miễn phí'}
      </button>
    `);
    document.getElementById('btn-free-activate')?.addEventListener('click', applyUpgrade);
    return;
  }

  openModal(`
    <div class="modal-head">
      <div>
        <span class="badge badge-gold" style="margin-bottom:6px">Xem trước VietQR tự động</span>
        <h3 class="modal-title">${kind === 'owner' ? 'Nâng cấp gói Chủ quán' : 'Nâng cấp tài khoản VIP'} — ${escapeHtml(plan.label)}</h3>
      </div>
      <button class="modal-close" type="button" data-close-modal aria-label="Đóng">✕</button>
    </div>
    <div class="qr-box">
      <svg width="164" height="164" viewBox="0 0 164 164" aria-label="Mã QR mô phỏng" style="background:#fff;padding:10px;border-radius:12px;border:1px solid var(--border)">
        <rect x="6" y="6" width="44" height="44" rx="4" fill="#1F1A17"/>
        <rect x="13" y="13" width="30" height="30" rx="2" fill="#fff"/>
        <rect x="20" y="20" width="16" height="16" rx="1" fill="#D94E28"/>
        <rect x="114" y="6" width="44" height="44" rx="4" fill="#1F1A17"/>
        <rect x="121" y="13" width="30" height="30" rx="2" fill="#fff"/>
        <rect x="128" y="20" width="16" height="16" rx="1" fill="#1F1A17"/>
        <rect x="6" y="114" width="44" height="44" rx="4" fill="#1F1A17"/>
        <rect x="13" y="121" width="30" height="30" rx="2" fill="#fff"/>
        <rect x="20" y="128" width="16" height="16" rx="1" fill="#1F1A17"/>
        <rect x="64" y="14" width="12" height="12" fill="#1F1A17"/>
        <rect x="86" y="14" width="14" height="14" fill="#1F1A17"/>
        <rect x="64" y="38" width="22" height="12" fill="#1F1A17"/>
        <rect x="62" y="62" width="40" height="40" rx="4" fill="#D94E28"/>
        <text x="82" y="88" text-anchor="middle" fill="#fff" font-size="16" font-weight="800" font-family="sans-serif">QR</text>
        <rect x="14" y="64" width="14" height="14" fill="#1F1A17"/>
        <rect x="34" y="76" width="14" height="14" fill="#1F1A17"/>
        <rect x="118" y="64" width="16" height="12" fill="#1F1A17"/>
        <rect x="138" y="82" width="14" height="22" fill="#1F1A17"/>
        <rect x="64" y="116" width="16" height="16" fill="#1F1A17"/>
        <rect x="88" y="126" width="26" height="12" fill="#1F1A17"/>
        <rect x="122" y="120" width="28" height="28" rx="3" fill="#1F1A17"/>
      </svg>
      <div>
        <div style="font-size:22px;font-weight:800;color:var(--brand)" class="tabular">${formatVND(plan.price)}</div>
        <div style="font-size:13px;color:var(--ink-secondary);margin-top:4px">
          ${escapeHtml(s.config.vietQr.bankName)}<br>
          STK: <strong class="tabular">${escapeHtml(s.config.vietQr.accountNo)}</strong> · ${escapeHtml(s.config.vietQr.accountHolder)}<br>
          Nội dung: <strong>${code}</strong>
        </div>
      </div>
    </div>
    <p style="font-size:12.5px;color:var(--ink-secondary);margin:12px 0">${escapeHtml(s.config.vietQr.note)}</p>
    <button class="btn btn-gold btn-block" id="btn-simulate-paid" type="button">Mô phỏng thanh toán thành công (tự kích hoạt)</button>
  `);
  document.getElementById('btn-simulate-paid')?.addEventListener('click', applyUpgrade);
}

function getPlaceGalleryItems(place) {
  if (place.coverImage) {
    return [
      { src: place.coverImage, label: 'Ảnh bìa' },
      ...(place.venueImage ? [{ src: place.venueImage, label: 'Ảnh quán' }] : []),
    ];
  }
  return (Array.isArray(place.images) && place.images.length ? place.images : [place.image]).map(
    (src, i) => ({ src, label: i === 0 ? 'Ảnh bìa' : 'Ảnh quán' })
  );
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
  const rr = getFirebaseReturnStats(place);
  const revSum = getPlaceReviewSummary(getMergedReviews(), place.id);
  const mainDish = getMainDishText(place, s.customFoodTypes);
  const hoursText = formatOpenHours(place);
  const returnText = rr ? `${rr.pct}% muốn quay lại` : 'Chưa có lượt đánh giá';

  return `
    <article class="place-card is-clickable ${hero ? 'hero-pick' : ''}" data-open-detail="${place.id}" role="button" tabindex="0" aria-label="Xem chi tiết ${escapeHtml(place.name)}">
      <div class="place-media">
        <img src="${place.image}" alt="${escapeHtml(place.name)}" loading="lazy">
        <div class="place-media-top">
          <span class="media-pill ${open ? 'open' : 'closed'}">${open ? 'Đang mở' : `Mở ${formatHour(place.openHour)}`}</span>
          <span class="media-pill ${fresh.key === 'never' ? 'fresh' : ''}">${escapeHtml(fresh.label)}</span>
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
            <span class="place-basic-label">Quay lại</span>
            <span class="place-basic-value tabular ${rr && rr.pct >= 80 ? 'is-good' : ''}">${escapeHtml(returnText)}${rr ? ` <small>(${rr.total})</small>` : ''}</span>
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
    .sort((a, b) => {
      // Đưa bình luận thật trên Firebase lên trước bình luận mẫu
      const aSample = a.isSample ? 1 : 0;
      const bSample = b.isSample ? 1 : 0;
      if (aSample !== bSample) return aSample - bSample;
      return (b.at || 0) - (a.at || 0);
    });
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
          <strong>${isGuest ? 'Bạn đã ăn ở đây?' : 'Đồng bộ bình luận thật lên Firebase'}</strong>
          <p>${isGuest
            ? 'Đăng nhập Google để chấm sao, bình luận lưu thật trên Firebase cho cả cộng đồng xem.'
            : 'Bạn đang dùng tài khoản test cục bộ. Đăng nhập Google để bình luận lưu thật trên Firebase.'}</p>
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
                      ${r.isSample ? '<span class="badge badge-neutral">Mẫu</span>' : ''}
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
  const is24h = Math.abs((Number(place.openHour) || 0) - (Number(place.closeHour) || 0)) < 0.001;
  const isOvernight = !is24h && Number(place.closeHour) < Number(place.openHour);
  const slotLabels = (place.slots || [])
    .map((id) => MEAL_SLOTS.find((m) => m.id === id)?.label || id)
    .join(', ');
  const mainDish = getMainDishText(place, s.customFoodTypes);

  openModal(`
    <div class="modal-head">
      <div style="min-width:0">
        <div class="detail-badges">
          <span class="badge ${place.venueType === 'drink' ? 'badge-drink' : 'badge-food'}">${getVenueTypeLabel(place.venueType)}</span>
          <span class="badge ${open ? 'badge-fresh' : 'badge-fav'}">${open ? 'Đang mở' : `Mở ${formatHour(place.openHour)}`}</span>
          <span class="badge badge-gold tabular" id="detail-header-star" ${revSum.avg !== null ? '' : 'hidden'}>${revSum.avg !== null ? `★ ${revSum.avg.toFixed(1)} (${revSum.ratedCount})` : ''}</span>
          ${place.verified ? '<span class="badge badge-gold">Đã kiểm chứng</span>' : ''}
          ${place.isSample ? '<span class="badge badge-neutral">Mẫu</span>' : ''}
        </div>
        <h3 class="modal-title" style="margin-top:6px">${escapeHtml(place.name)}</h3>
      </div>
      <button class="modal-close" type="button" data-close-modal aria-label="Đóng">✕</button>
    </div>

    <div class="modal-gallery ${galleryItems.length > 1 ? 'cols-2' : ''}">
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
        <span class="detail-info-key">Địa chỉ</span>
        <span class="detail-info-val">${escapeHtml(place.address || place.street)} <span class="tabular" style="color:var(--ink-muted)">(${place.distanceKm} km)</span> ${hasExactPin ? '<span class="badge badge-fresh">Vị trí chính xác</span>' : ''}</span>
      </div>
      <div class="detail-info-row">
        <span class="detail-info-key">Chỗ để xe</span>
        <span class="detail-info-val">${escapeHtml(place.parking || 'Đang cập nhật')}</span>
      </div>
      ${place.phone ? `
      <div class="detail-info-row">
        <span class="detail-info-key">Liên hệ</span>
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
      <button class="btn btn-primary" type="button" id="detail-act-go">Chốt đi quán này!</button>
      <a class="btn btn-secondary" href="${getMapsUrl(place)}" target="_blank" rel="noopener noreferrer">${hasExactPin ? 'Google Maps (đã ghim)' : 'Chỉ đường Maps'}</a>
    </div>
    <div class="detail-actions-secondary">
      <button class="btn btn-secondary btn-sm" type="button" id="detail-act-ate">Đã ăn</button>
      <button class="btn btn-secondary btn-sm" type="button" id="detail-act-fav">${fav ? '♥ Đã lưu' : '♡ Lưu'}</button>
      ${place.phone ? `<a class="btn btn-jade btn-sm" href="tel:${escapeHtml(String(place.phone).replace(/[^\d+]/g, ''))}">Gọi quán</a>` : ''}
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
function renderPickView() {
  const root = document.getElementById('view-pick');
  const s = getState();
  const area = getCurrentArea();
  const vip = isVipActive();
  const antiDays = getAntiRepeatDays(ui.filters.customDays);
  const results = getFilteredForPick();
  const activeSlotObj = MEAL_SLOTS.find((m) => m.id === ui.filters.slot) || MEAL_SLOTS[0];
  const venueFoodTypes = getAllFoodTypes(ui.filters.venueType);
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
        <div>
          <div class="filter-group-label">
            <span>${isDrink ? 'Bạn muốn uống loại gì?' : 'Bạn muốn ăn loại món gì?'}</span>
            ${ui.filters.foodTypes.length ? `<span class="tabular">${ui.filters.foodTypes.length} đã chọn</span>` : ''}
          </div>
          <div class="chip-row">
            <button class="chip foodtype-chip ${ui.filters.foodTypes.length === 0 ? 'active' : ''}" id="chip-food-all" type="button">Tất cả</button>
            ${venueFoodTypes
              .map((ft) => {
                const active = ui.filters.foodTypes.includes(ft.id);
                return `<button class="chip foodtype-chip ${active ? 'active' : ''}" data-foodtype="${ft.id}" type="button">${escapeHtml(ft.label)}</button>`;
              })
              .join('')}
          </div>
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
      Dữ liệu quán hiện là <strong>dữ liệu mẫu tại phường Bắc Giang</strong> để dùng thử tính năng. Bản xem trước lưu cục bộ trên trình duyệt — bạn có thể thêm, sửa hoặc xuất sao lưu JSON trong mục Tài khoản.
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

  root.querySelector('#chip-food-all')?.addEventListener('click', () => {
    ui.filters.foodTypes = [];
    ui.wheelResult = null;
    renderPickView();
  });

  root.querySelectorAll('[data-foodtype]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.foodtype;
      const idx = ui.filters.foodTypes.indexOf(id);
      if (idx >= 0) ui.filters.foodTypes.splice(idx, 1);
      else ui.filters.foodTypes.push(id);
      ui.wheelResult = null;
      renderPickView();
    });
  });

  root.querySelector('#more-filters-box')?.addEventListener('toggle', (e) => {
    ui.moreFiltersOpen = e.currentTarget.open;
  });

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
      stage.innerHTML = `
        <div class="empty-state">
          <h3>Chưa có quán nào khớp hết tiêu chí</h3>
          <p>Thử chọn thêm loại món khác, tắt "Đang mở lúc này" hoặc tắt chế độ Đổi gió nhé.</p>
          <button class="btn btn-primary btn-sm" id="stage-reset-btn" type="button">Xem tất cả quán trong khung giờ</button>
        </div>`;
      stage.querySelector('#stage-reset-btn')?.addEventListener('click', () => {
        ui.filters.foodTypes = [];
        ui.filters.priceTier = 'all';
        ui.filters.street = 'all';
        ui.filters.tags = [];
        ui.filters.onlyOpen = false;
        ui.filters.freshMode = false;
        renderPickView();
      });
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
      street: ui.exploreFilters.street,
      search: ui.exploreFilters.search,
    },
    getAntiRepeatDays(),
    s.customFoodTypes
  );

  root.innerHTML = `
    <div class="section-header">
      <div>
        <h1 class="section-title">Khám phá quán tại ${escapeHtml(area.ward)}</h1>
        <p class="section-sub">Hiện có <strong class="tabular">${list.length}</strong> quán đã duyệt trong bộ lọc này</p>
      </div>
      <button class="btn btn-secondary btn-sm" id="btn-explore-area" type="button">Đề xuất khu vực mới</button>
    </div>

    <div class="search-bar-row">
      <input class="input" id="explore-search" placeholder="Tìm theo tên quán, địa chỉ, loại món..." value="${escapeHtml(ui.exploreFilters.search)}">
      <select class="select" id="explore-venuetype" style="max-width:145px">
        <option value="all" ${ui.exploreFilters.venueType === 'all' ? 'selected' : ''}>Mọi loại hình</option>
        ${VENUE_TYPES.map((vt) => `<option value="${vt.id}" ${ui.exploreFilters.venueType === vt.id ? 'selected' : ''}>${vt.label}</option>`).join('')}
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
      : `<div class="empty-state"><h3>Không tìm thấy quán phù hợp</h3><p>Thử đổi từ khóa hoặc đóng góp quán mới bạn biết cho cộng đồng!</p><button class="btn btn-primary btn-sm" id="explore-to-submit" type="button">Đóng góp quán mới</button></div>`}
  `;

  bindPlaceActions(root);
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
          <span>Bạn đang là <strong>Khách</strong>. Đăng nhập hoặc tạo tài khoản miễn phí để đóng góp quán ngon cho cộng đồng!</span>
          <div style="display:flex;gap:6px">
            <button class="btn btn-primary btn-sm" id="sub-go-login" type="button">Đăng nhập</button>
            <button class="btn btn-secondary btn-sm" id="sub-go-register" type="button">Đăng ký</button>
          </div>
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

        <div class="field">
          <label for="sub-address">Địa chỉ quán *</label>
          <input class="input" id="sub-address" required placeholder="VD: Số 125 Hùng Vương, phường Bắc Giang">
        </div>

        <div class="form-grid cols-2">
          <div class="field">
            <label for="sub-parking">Chỗ để xe *</label>
            <select class="select" id="sub-parking">
              ${PARKING_OPTIONS.map((pk) => `<option value="${pk.id}">${escapeHtml(pk.label)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="sub-phone">Số điện thoại liên hệ (không bắt buộc)</label>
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
              <label for="sub-open-time" style="margin:0">Giờ phục vụ của quán (mở cửa → đóng cửa) *</label>
              <div class="hours-presets">
                <button class="chip" type="button" data-hours-preset="06:00-10:30" style="padding:4px 9px;font-size:11.5px">Sáng</button>
                <button class="chip" type="button" data-hours-preset="07:00-22:00" style="padding:4px 9px;font-size:11.5px">Cả ngày</button>
                <button class="chip" type="button" data-hours-preset="00:00-00:00" style="padding:4px 9px;font-size:11.5px">Mở 24/24</button>
              </div>
            </div>
            <div class="hours-row">
              <div class="field">
                <label for="sub-open-time" style="font-size:12px;color:var(--ink-secondary)">Từ giờ (giờ : phút)</label>
                <input class="input time-input" id="sub-open-time" type="time" required value="${escapeHtml(ui.draftSubmit.openTime)}">
              </div>
              <span class="hours-arrow" aria-hidden="true">→</span>
              <div class="field">
                <label for="sub-close-time" style="font-size:12px;color:var(--ink-secondary)">Đến giờ (giờ : phút)</label>
                <input class="input time-input" id="sub-close-time" type="time" required value="${escapeHtml(ui.draftSubmit.closeTime)}">
              </div>
            </div>
            <div class="hours-preview" id="sub-hours-preview"></div>
          </div>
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
              <label style="margin:0">Ảnh thật của quán (tối đa 02 ảnh) *</label>
              <span class="badge badge-neutral" id="sub-photo-count">0/${MAX_PLACE_PHOTOS} ảnh</span>
            </div>
            <div class="upload-slot-grid">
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
                  <span class="upload-slot-title">2. Ảnh quán</span>
                  <span class="badge badge-neutral">Tùy chọn</span>
                </div>
                <div id="sub-venue-slot"></div>
                <input id="sub-venue-input" type="file" accept="image/*" style="display:none">
                <span class="upload-hint">Ảnh mặt tiền hoặc không gian quán để mọi người dễ nhận ra.</span>
              </div>
            </div>
            <p class="upload-hint">Tự động nén gọn để tải nhanh trên 4G. Bản thử nghiệm lưu tạm trên trình duyệt; khi chạy thật sẽ lưu lên <strong>Cloudflare R2 / Firebase Storage</strong> thay vì Google Drive.</p>
          </div>
        </div>

        <div class="field">
          <div class="location-box">
            <label for="sub-maps-input" style="margin:0">Vị trí quán trên Google Maps (bắt buộc) *</label>
            <div class="location-actions">
              <button class="btn btn-jade btn-sm" id="sub-gps-btn" type="button">Lấy vị trí hiện tại (GPS)</button>
              <a class="btn btn-secondary btn-sm" href="${buildMapsExploreUrl(area.ward + ', ' + area.province)}" target="_blank" rel="noopener noreferrer">Mở Google Maps lấy link</a>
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
    ui.authTab = 'login';
    ui.authError = '';
    switchView('account');
  });
  root.querySelector('#sub-go-register')?.addEventListener('click', () => {
    ui.authTab = 'register';
    ui.authError = '';
    switchView('account');
  });

  const uploadBox = root.querySelector('#sub-upload-box');
  const photoCountBadge = root.querySelector('#sub-photo-count');
  const coverSlot = root.querySelector('#sub-cover-slot');
  const venueSlot = root.querySelector('#sub-venue-slot');
  const coverInput = root.querySelector('#sub-cover-input');
  const venueInput = root.querySelector('#sub-venue-input');

  function renderSinglePhotoSlot(slotEl, inputEl, imgObj, slotKey, labelText) {
    if (!imgObj) {
      slotEl.innerHTML = `
        <button type="button" class="upload-slot-empty" style="width:100%" data-pick-slot="${slotKey}">
          <strong style="color:var(--ink-primary)">Chụp / chọn ${labelText}</strong>
          <span>JPG, PNG, WebP (tối đa 1 ảnh)</span>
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
    const count = (ui.draftSubmit.coverImage ? 1 : 0) + (ui.draftSubmit.venueImage ? 1 : 0);
    photoCountBadge.textContent = `${count}/${MAX_PLACE_PHOTOS} ảnh`;
    photoCountBadge.className = `badge ${ui.draftSubmit.coverImage ? 'badge-fresh' : 'badge-neutral'}`;
    renderSinglePhotoSlot(coverSlot, coverInput, ui.draftSubmit.coverImage, 'coverImage', 'ảnh bìa');
    renderSinglePhotoSlot(venueSlot, venueInput, ui.draftSubmit.venueImage, 'venueImage', 'ảnh quán');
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
  venueInput?.addEventListener('change', (e) => handleSlotFileChange(e, 'venueImage', 'ảnh quán'));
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

  function handleAddCustomFoodType() {
    const val = customInputEl.value.trim();
    if (!val) {
      showToast('Hãy gõ tên loại món / đồ uống muốn thêm!', 'warn');
      return;
    }
    const created = addCustomFoodType(val, ui.draftSubmit.venueType);
    if (created && !ui.draftSubmit.selectedFoodTypes.includes(created.id)) {
      ui.draftSubmit.selectedFoodTypes.push(created.id);
    }
    customInputEl.value = '';
    syncVenueDependentUI();
    showToast(`Đã thêm "${created.label}" và chọn sẵn cho quán!`, 'success');
  }

  addCustomBtn?.addEventListener('click', handleAddCustomFoodType);
  customInputEl?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddCustomFoodType();
    }
  });
  syncVenueDependentUI();

  const openTimeInput = root.querySelector('#sub-open-time');
  const closeTimeInput = root.querySelector('#sub-close-time');
  const hoursPreviewEl = root.querySelector('#sub-hours-preview');

  function formatSlotsBadges(slotIds) {
    return slotIds
      .map((id) => {
        const label = MEAL_SLOTS.find((m) => m.id === id)?.label || id;
        return `<span class="badge badge-fresh">${label}</span>`;
      })
      .join('');
  }

  function syncHoursUI() {
    const openH = parseTimeToHour(openTimeInput.value);
    const closeH = parseTimeToHour(closeTimeInput.value);
    if (openH === null || closeH === null) {
      hoursPreviewEl.innerHTML = '<span>Vui lòng chọn đúng giờ mở cửa và đóng cửa.</span>';
      return;
    }
    ui.draftSubmit.openTime = openTimeInput.value;
    ui.draftSubmit.closeTime = closeTimeInput.value;
    const inferred = inferMealSlotsFromHours(openH, closeH);
    const extraNote = Math.abs(openH - closeH) < 0.001
      ? '<span class="badge badge-gold">Mở 24/24</span>'
      : closeH < openH
        ? '<span class="badge badge-blue">Qua nửa đêm</span>'
        : '';
    hoursPreviewEl.innerHTML = `<span>Tự xếp vào khung giờ:</span> ${formatSlotsBadges(inferred)} ${extraNote}`;
  }

  openTimeInput?.addEventListener('input', syncHoursUI);
  openTimeInput?.addEventListener('change', syncHoursUI);
  closeTimeInput?.addEventListener('input', syncHoursUI);
  closeTimeInput?.addEventListener('change', syncHoursUI);
  root.querySelectorAll('[data-hours-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [o, c] = btn.dataset.hoursPreset.split('-');
      openTimeInput.value = o;
      closeTimeInput.value = c;
      syncHoursUI();
    });
  });
  syncHoursUI();

  root.querySelector('#submit-place-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!requireLogin('Bạn cần đăng nhập hoặc đăng ký để đóng góp quán ngon!')) return;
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
    const openHour = parseTimeToHour(openTimeInput.value);
    const closeHour = parseTimeToHour(closeTimeInput.value);
    if (openHour === null || closeHour === null) {
      showToast('Hãy chọn giờ mở cửa và giờ đóng cửa hợp lệ!', 'warn');
      openTimeInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    const selectedSlots = inferMealSlotsFromHours(openHour, closeHour);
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
    const street = inferStreetFromAddress(address, area);
    const parkingId = root.querySelector('#sub-parking').value;
    const parkingObj = PARKING_OPTIONS.find((pk) => pk.id === parkingId) || PARKING_OPTIONS[0];
    const parking = parkingObj.label;
    const priceMin = Number(root.querySelector('#sub-pmin').value) || 30000;
    const priceMax = Math.max(priceMin, Number(root.querySelector('#sub-pmax').value) || 55000);
    const reason = root.querySelector('#sub-reason').value.trim();
    const tags = Array.from(tagsBoxEl.querySelectorAll('[data-sub-tag].active')).map((b) => b.dataset.subTag);
    if (parkingObj.hasCar && !tags.includes('do-o-to')) tags.push('do-o-to');
    const avg = (priceMin + priceMax) / 2;
    const priceTier = avg <= 45000 ? 'low' : avg <= 95000 ? 'mid' : 'high';
    const coverImage = ui.draftSubmit.coverImage.dataUrl;
    const venueImage = ui.draftSubmit.venueImage ? ui.draftSubmit.venueImage.dataUrl : null;
    const uploadedImages = venueImage ? [coverImage, venueImage] : [coverImage];
    const location = ui.draftSubmit.locationResult.location;

    const slotText = selectedSlots.map((id) => MEAL_SLOTS.find((m) => m.id === id)?.label || id).join(', ');
    const status = canPublishDirectly() ? 'approved' : 'pending';
    updateState((st) => {
      st.places.unshift({
        id: 'p-user-' + Date.now(),
        name,
        areaId: st.currentAreaId,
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
        distanceKm: Number((0.6 + Math.random() * 1.4).toFixed(1)),
        openHour,
        closeHour,
        tags,
        image: coverImage,
        coverImage,
        venueImage,
        images: uploadedImages,
        location,
        reason,
        parking,
        verified: status === 'approved',
        status,
        submittedBy: st.currentUserName,
        isSample: false,
        stats: { views: 0, goClicks: 0, returnYes: 0, returnMaybe: 0, returnNo: 0 },
        voucher: '',
      });
      const acc = st.accounts.find((a) => a.id === st.currentUserId);
      if (acc) acc.contributions = (acc.contributions || 0) + 1;
      const uRow = st.users.find((u) => u.id === st.currentUserId);
      if (uRow) uRow.contributions = (uRow.contributions || 0) + 1;
      addAudit(
        status === 'approved'
          ? `Đăng thẳng ${getVenueTypeLabel(venueType).toLowerCase()} "${name}" (${formatHour(openHour)}-${formatHour(closeHour)} → ${slotText})`
          : `Gửi chờ duyệt ${getVenueTypeLabel(venueType).toLowerCase()} "${name}" (${formatHour(openHour)}-${formatHour(closeHour)} → ${slotText})`
      );
    });

    if (!wasLastSaveOk()) {
      showToast('Lưu ý: bộ nhớ trình duyệt gần đầy — ảnh vẫn hiển thị phiên này nhưng hãy xuất sao lưu JSON hoặc kết nối lưu trữ đám mây ở Giai đoạn 2.', 'warn');
    } else {
      showToast(
        status === 'approved'
          ? `Đã đăng thẳng "${name}" vào khung: ${slotText}!`
          : `Đã gửi "${name}" chờ duyệt (tự xếp: ${slotText}).`,
        'success'
      );
    }

    // Xóa nháp sau khi gửi thành công
    ui.draftSubmit = {
      venueType: 'food',
      selectedFoodTypes: [],
      openTime: '06:30',
      closeTime: '10:30',
      coverImage: null,
      venueImage: null,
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
          <li>${freeMode ? 'Chưa thu phí — sẽ kết nối VietQR tự động ở giai đoạn sau' : 'Tự động kích hoạt qua VietQR (kết nối ở Giai đoạn 2)'}</li>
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

function bindPasswordToggles(root) {
  root.querySelectorAll('.pw-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.target);
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.textContent = show ? 'Ẩn' : 'Hiện';
    });
  });
}

function renderGuestAuthView(root) {
  const s = getState();
  const demoAccounts = (s.accounts || []).filter((a) => a.isDemo);

  root.innerHTML = `
    <div class="auth-shell">
      <div style="text-align:center">
        <img src="./assets/icon-192.svg" alt="Logo Ăn gì hôm nay" width="68" height="68" style="margin:0 auto 10px;border-radius:18px;box-shadow:0 8px 22px rgba(173,52,22,0.24)">
        <span class="badge badge-neutral" style="margin-bottom:6px">Bạn đang truy cập với tư cách Khách</span>
        <h1 class="section-title" style="font-size:24px">Tài khoản Ăn gì hôm nay</h1>
        <p class="section-sub">Đăng nhập hoặc tạo tài khoản miễn phí để lưu quán ruột, chống ăn lặp và đóng góp quán mới.</p>
      </div>

      <div class="surface-card">
        <div class="google-auth-box">
          <div style="font-size:13.5px;font-weight:700;color:var(--ink-primary)">Đăng nhập nhanh (đồng bộ Firebase)</div>
          <p style="font-size:12.5px;color:var(--ink-secondary);margin-top:2px">Bình luận, chấm sao &amp; chỉnh sửa của bạn sẽ lưu thật cho cả cộng đồng.</p>
          <button class="btn btn-google btn-lg btn-block" id="btn-google-signin" type="button" style="margin-top:10px">
            ${GOOGLE_ICON_SVG}
            <span>Đăng nhập bằng Google</span>
          </button>
          ${ui.authExternalUrl ? `<a class="auth-link-btn" href="${escapeHtml(ui.authExternalUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:8px">Mở trên trình duyệt để đăng nhập Google ›</a>` : ''}
        </div>
        <div class="auth-or"><span>hoặc tài khoản test cục bộ</span></div>

        <div class="auth-tabs" role="tablist">
          <button class="auth-tab ${ui.authTab === 'login' ? 'active' : ''}" data-authtab="login" type="button">Đăng nhập</button>
          <button class="auth-tab ${ui.authTab === 'register' ? 'active' : ''}" data-authtab="register" type="button">Đăng ký</button>
        </div>

        ${ui.authError ? `<div class="auth-error" style="margin-bottom:14px">${escapeHtml(ui.authError)}</div>` : ''}

        ${ui.authTab === 'login' ? `
          <form id="form-login" class="form-grid">
            <div class="field">
              <label for="login-id">Email hoặc Số điện thoại</label>
              <input class="input" id="login-id" required autocomplete="username" placeholder="VD: thanhvien@angihomnay.vn hoặc 0912345678">
            </div>
            <div class="field">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <label for="login-pw" style="margin:0">Mật khẩu</label>
                <button class="auth-link-btn" id="btn-go-forgot" type="button">Quên mật khẩu?</button>
              </div>
              <div class="pw-wrap">
                <input class="input" id="login-pw" type="password" required autocomplete="current-password" placeholder="Nhập mật khẩu">
                <button class="pw-toggle" data-target="login-pw" type="button">Hiện</button>
              </div>
            </div>
            <button class="btn btn-primary btn-lg btn-block" type="submit">Đăng nhập</button>
          </form>
        ` : ui.authTab === 'register' ? `
          <form id="form-register" class="form-grid">
            <ul class="auth-benefits">
              <li>Tự động lưu lịch sử <strong>Đã ăn</strong> để chống lặp lại quán cũ</li>
              <li>Lưu danh sách quán ruột, đánh giá 3 câu &amp; đóng góp quán ngon</li>
              <li>Miễn phí mãi mãi, có cơ hội lên <strong>Thổ địa uy tín</strong></li>
            </ul>
            <div class="field">
              <label for="reg-name">Họ và tên hiển thị *</label>
              <input class="input" id="reg-name" required placeholder="VD: Nguyễn Văn An">
            </div>
            <div class="field">
              <label for="reg-id">Email hoặc Số điện thoại *</label>
              <input class="input" id="reg-id" required placeholder="VD: an@gmail.com hoặc 0912345678">
            </div>
            <div class="field">
              <label for="reg-pw">Mật khẩu (tối thiểu 6 ký tự) *</label>
              <div class="pw-wrap">
                <input class="input" id="reg-pw" type="password" required minlength="6" autocomplete="new-password" placeholder="Nhập mật khẩu">
                <button class="pw-toggle" data-target="reg-pw" type="button">Hiện</button>
              </div>
            </div>
            <div class="field">
              <label for="reg-pw2">Nhập lại mật khẩu *</label>
              <div class="pw-wrap">
                <input class="input" id="reg-pw2" type="password" required minlength="6" autocomplete="new-password" placeholder="Nhập lại mật khẩu">
                <button class="pw-toggle" data-target="reg-pw2" type="button">Hiện</button>
              </div>
            </div>
            <button class="btn btn-primary btn-lg btn-block" type="submit">Tạo tài khoản miễn phí</button>
          </form>
        ` : `
          <form id="form-forgot" class="form-grid">
            <p style="font-size:13.5px;color:var(--ink-secondary)">Nhập Email hoặc Số điện thoại đã đăng ký để đặt lại mật khẩu mới (bản mô phỏng cục bộ).</p>
            <div class="field">
              <label for="fg-id">Email hoặc Số điện thoại *</label>
              <input class="input" id="fg-id" required placeholder="VD: thanhvien@angihomnay.vn">
            </div>
            <div class="field">
              <label for="fg-pw">Mật khẩu mới (tối thiểu 6 ký tự) *</label>
              <div class="pw-wrap">
                <input class="input" id="fg-pw" type="password" required minlength="6" placeholder="Mật khẩu mới">
                <button class="pw-toggle" data-target="fg-pw" type="button">Hiện</button>
              </div>
            </div>
            <div class="field">
              <label for="fg-pw2">Nhập lại mật khẩu mới *</label>
              <input class="input" id="fg-pw2" type="password" required minlength="6" placeholder="Nhập lại mật khẩu mới">
            </div>
            <button class="btn btn-primary btn-block" type="submit">Đặt lại mật khẩu</button>
            <button class="btn btn-secondary btn-sm btn-block" id="btn-back-login" type="button">Quay lại Đăng nhập</button>
          </form>
        `}
      </div>

      <div class="surface-card">
        <div style="margin-bottom:10px">
          <div style="font-size:13.5px;font-weight:800">Dùng thử nhanh tài khoản mẫu</div>
          <p style="font-size:12px;color:var(--ink-secondary);margin-top:2px">Bấm 1 chạm để kiểm thử từng quyền (hoặc tự đăng nhập bằng mật khẩu <code>123456</code>):</p>
        </div>
        <div class="demo-acc-grid">
          ${demoAccounts
            .map(
              (a) => `
            <button type="button" class="role-opt demo-login-btn" data-aid="${a.id}">
              <div class="role-opt-name">${ROLE_DEFS[a.role]?.label || a.role}</div>
              <div class="role-opt-desc">${escapeHtml(a.name)}</div>
            </button>`
            )
            .join('')}
        </div>
      </div>

      <p class="muted-foot" style="margin-top:0">
        Bản xem trước lưu cục bộ trên trình duyệt (mật khẩu đã băm SHA-256). Khi chạy cộng đồng thật, phần này sẽ nối với hệ thống đăng nhập bảo mật trên máy chủ.
      </p>
    </div>
  `;

  bindPasswordToggles(root);

  root.querySelector('#btn-google-signin')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    ui.authError = '';
    btn.disabled = true;
    try {
      const user = await signInWithGoogle();
      if (user) {
        ui.authExternalUrl = '';
        showToast(`Xin chào ${user.displayName || 'bạn'}! Đã đăng nhập bằng Google.`, 'success');
      }
    } catch (err) {
      ui.authError = err.message || 'Không thể đăng nhập bằng Google.';
      if (err.needsExternalBrowser) {
        ui.authExternalUrl = normalizeLocalhostUrl() || '';
      }
      renderAccountView();
    }
  });

  root.querySelectorAll('[data-authtab]').forEach((b) => {
    b.addEventListener('click', () => {
      ui.authTab = b.dataset.authtab;
      ui.authError = '';
      renderAccountView();
    });
  });

  root.querySelector('#btn-go-forgot')?.addEventListener('click', () => {
    ui.authTab = 'forgot';
    ui.authError = '';
    renderAccountView();
  });

  root.querySelector('#btn-back-login')?.addEventListener('click', () => {
    ui.authTab = 'login';
    ui.authError = '';
    renderAccountView();
  });

  root.querySelector('#form-login')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    ui.authError = '';
    try {
      const acc = await loginAccount({
        identifier: root.querySelector('#login-id').value,
        password: root.querySelector('#login-pw').value,
      });
      ui.accountTab = acc.role === 'admin' ? 'admin' : acc.role === 'owner' ? 'owner' : 'history';
      showToast(`Chào mừng trở lại, ${acc.name}!`, 'success');
      refreshChrome();
      renderAccountView();
    } catch (err) {
      ui.authError = err.message || 'Đăng nhập chưa thành công.';
      renderAccountView();
    }
  });

  root.querySelector('#form-register')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    ui.authError = '';
    try {
      const acc = await registerAccount({
        name: root.querySelector('#reg-name').value,
        identifier: root.querySelector('#reg-id').value,
        password: root.querySelector('#reg-pw').value,
        confirmPassword: root.querySelector('#reg-pw2').value,
      });
      ui.accountTab = 'history';
      showToast(`Đăng ký thành công! Chào ${acc.name}.`, 'success');
      refreshChrome();
      renderAccountView();
    } catch (err) {
      ui.authError = err.message || 'Đăng ký chưa thành công.';
      renderAccountView();
    }
  });

  root.querySelector('#form-forgot')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    ui.authError = '';
    try {
      const acc = await resetDemoPassword({
        identifier: root.querySelector('#fg-id').value,
        newPassword: root.querySelector('#fg-pw').value,
        confirmPassword: root.querySelector('#fg-pw2').value,
      });
      ui.authTab = 'login';
      showToast(`Đã đặt lại mật khẩu cho ${acc.name}. Bạn hãy đăng nhập lại nhé!`, 'success');
      renderAccountView();
    } catch (err) {
      ui.authError = err.message || 'Không đặt lại được mật khẩu.';
      renderAccountView();
    }
  });

  root.querySelectorAll('.demo-login-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      try {
        const acc = loginAsDemoAccount(btn.dataset.aid);
        ui.authError = '';
        ui.accountTab = acc.role === 'admin' ? 'admin' : acc.role === 'owner' ? 'owner' : 'history';
        showToast(`Đã đăng nhập mẫu: ${acc.name} (${ROLE_DEFS[acc.role]?.label})`, 'success');
        refreshChrome();
        renderAccountView();
      } catch (err) {
        showToast(err.message, 'warn');
      }
    });
  });
}

function renderAccountView() {
  const root = document.getElementById('view-account');
  const s = getState();

  if (s.currentRole === 'guest') {
    renderGuestAuthView(root);
    return;
  }

  const acc = getCurrentAccount();
  const pendingCount = s.places.filter((p) => p.status === 'pending').length;
  const isOwnerOrAdmin = s.currentRole === 'owner' || s.currentRole === 'admin';
  const isAdmin = s.currentRole === 'admin';

  const tabs = [
    { id: 'history', label: `Đã ăn (${s.history.length})` },
    { id: 'favorites', label: `Đã lưu (${s.favorites.length})` },
    { id: 'profile', label: 'Hồ sơ' },
    ...(isOwnerOrAdmin && s.config.featureFlags.ownerPortal ? [{ id: 'owner', label: 'Cổng Chủ quán' }] : []),
    ...(isAdmin ? [{ id: 'admin', label: `Quản trị${pendingCount ? ` (${pendingCount})` : ''}` }] : []),
  ];

  if (!tabs.some((t) => t.id === ui.accountTab)) {
    ui.accountTab = 'history';
  }

  const vipExpLabel = s.vipExpiresAt && s.vipExpiresAt > Date.now()
    ? `Hạn VIP: ${formatDateVi(s.vipExpiresAt)}`
    : '';
  const reviewCount = getMergedReviews().filter(
    (r) => (r.userId && r.userId === s.currentUserId) || (!r.userId && r.by === s.currentUserName)
  ).length;
  const contribCount = acc?.contributions || 0;

  root.innerHTML = `
    <div class="surface-card" style="margin-bottom:var(--space-4)">
      <div class="profile-head">
        <div class="profile-avatar" aria-hidden="true">${escapeHtml(getInitials(s.currentUserName))}</div>
        <div class="profile-info">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <span class="badge ${s.currentRole === 'vip' ? 'badge-gold' : s.currentRole === 'trusted' ? 'badge-fresh' : s.currentRole === 'owner' ? 'badge-blue' : s.currentRole === 'admin' ? 'badge-fav' : 'badge-neutral'}">${ROLE_DEFS[s.currentRole]?.label || s.currentRole}</span>
            ${vipExpLabel ? `<span class="badge badge-gold tabular">${vipExpLabel}</span>` : ''}
          </div>
          <h1 class="section-title" style="margin-top:4px">${escapeHtml(s.currentUserName)}</h1>
          <p class="section-sub">${escapeHtml(acc?.email || acc?.phone || '')}${acc?.email && acc?.phone ? ` · ${escapeHtml(acc.phone)}` : ''}</p>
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
    if (isFirebaseSignedIn()) {
      try {
        await signOutFirebase();
      } catch {
        // Bỏ qua lỗi mạng khi đăng xuất cục bộ
      }
    }
    logoutAccount();
    ui.authTab = 'login';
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
      <div class="form-grid" style="max-width:680px">
        <div class="surface-card form-grid">
          <h3 style="font-size:17px;font-weight:800">Thông tin cá nhân</h3>
          <form id="form-edit-profile" class="form-grid">
            <div class="form-grid cols-2">
              <div class="field">
                <label for="prof-name">Tên hiển thị *</label>
                <input class="input" id="prof-name" required value="${escapeHtml(acc?.name || s.currentUserName)}">
              </div>
              <div class="field">
                <label for="prof-phone">Số điện thoại</label>
                <input class="input" id="prof-phone" placeholder="VD: 0912345678" value="${escapeHtml(acc?.phone || '')}">
              </div>
            </div>
            <div class="field">
              <label for="prof-note">Khẩu vị / ghi chú sở thích</label>
              <input class="input" id="prof-note" placeholder="VD: Thích đồ nước ít béo, quán có chỗ đỗ ô tô..." value="${escapeHtml(acc?.favoriteNote || '')}">
            </div>
            <button class="btn btn-primary btn-sm" type="submit" style="justify-self:start">Lưu thông tin hồ sơ</button>
          </form>
        </div>

        <div class="surface-card form-grid">
          <h3 style="font-size:17px;font-weight:800">Đổi mật khẩu</h3>
          <form id="form-change-pw" class="form-grid">
            <div class="field">
              <label for="cpw-cur">Mật khẩu hiện tại *</label>
              <div class="pw-wrap">
                <input class="input" id="cpw-cur" type="password" required placeholder="Tài khoản mẫu: 123456">
                <button class="pw-toggle" data-target="cpw-cur" type="button">Hiện</button>
              </div>
            </div>
            <div class="form-grid cols-2">
              <div class="field">
                <label for="cpw-new">Mật khẩu mới *</label>
                <input class="input" id="cpw-new" type="password" required minlength="6" placeholder="Ít nhất 6 ký tự">
              </div>
              <div class="field">
                <label for="cpw-new2">Nhập lại mật khẩu mới *</label>
                <input class="input" id="cpw-new2" type="password" required minlength="6" placeholder="Nhập lại mật khẩu mới">
              </div>
            </div>
            <button class="btn btn-secondary btn-sm" type="submit" style="justify-self:start">Cập nhật mật khẩu</button>
          </form>
        </div>
      </div>`;

    bindPasswordToggles(body);
    body.querySelector('#form-edit-profile')?.addEventListener('submit', (e) => {
      e.preventDefault();
      try {
        updateAccountProfile({
          name: body.querySelector('#prof-name').value,
          phone: body.querySelector('#prof-phone').value,
          favoriteNote: body.querySelector('#prof-note').value,
        });
        showToast('Đã lưu thông tin hồ sơ!', 'success');
        refreshChrome();
        renderAccountView();
      } catch (err) {
        showToast(err.message, 'warn');
      }
    });

    body.querySelector('#form-change-pw')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await changeAccountPassword({
          currentPassword: body.querySelector('#cpw-cur').value,
          newPassword: body.querySelector('#cpw-new').value,
          confirmPassword: body.querySelector('#cpw-new2').value,
        });
        showToast('Đã đổi mật khẩu thành công!', 'success');
        body.querySelector('#form-change-pw').reset();
      } catch (err) {
        showToast(err.message, 'warn');
      }
    });
  } else if (ui.accountTab === 'history') {
    if (!s.history.length) {
      body.innerHTML = `<div class="empty-state"><h3>Chưa có lịch sử đi ăn</h3><p>Mỗi lần bấm "Chốt đi!" hoặc "Đã ăn", hệ thống sẽ ghi lại để chống gợi ý trùng.</p></div>`;
      return;
    }
    body.innerHTML = `
      <div class="stack-list">
        ${s.history
          .map((h) => {
            const p = s.places.find((x) => x.id === h.placeId);
            if (!p) return '';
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
      body.innerHTML = `<div class="empty-state"><h3>Chưa lưu quán ruột nào</h3><p>Bấm ♡ Lưu ở các quán ưng ý để dễ tìm lại sau.</p></div>`;
      return;
    }
    body.innerHTML = `<div class="places-grid">${favs.map((p) => renderPlaceCard(p)).join('')}</div>`;
    bindPlaceActions(body);
  } else if (ui.accountTab === 'owner') {
    const myPlace = s.places.find((p) => p.id === s.ownerPlaceId) || s.places[0];
    const rr = getReturnRate(myPlace);
    body.innerHTML = `
      <div class="stat-grid">
        <div class="stat-card"><div class="stat-num tabular">${myPlace.stats.views || 0}</div><div class="stat-label">Lượt xem quán</div></div>
        <div class="stat-card"><div class="stat-num tabular">${myPlace.stats.goClicks || 0}</div><div class="stat-label">Lượt bấm Chốt đi</div></div>
        <div class="stat-card"><div class="stat-num tabular">${rr ? rr.pct + '%' : '—'}</div><div class="stat-label">Muốn quay lại</div></div>
        <div class="stat-card"><div class="stat-num">${s.ownerUpgraded ? 'Đã bật' : 'Cơ bản'}</div><div class="stat-label">Gói Chủ quán</div></div>
      </div>

      <div class="surface-card">
        <h3 style="font-size:17px;font-weight:800;margin-bottom:4px">Quản lý quán chính chủ</h3>
        <p style="font-size:13px;color:var(--ink-secondary);margin-bottom:14px">Đăng tin &amp; sửa thông tin luôn <strong>miễn phí</strong>. Nâng cấp như VIP để tung voucher &amp; xem thống kê sâu.</p>
        <div class="form-grid">
          <div class="field">
            <label for="own-place-select">Chọn quán quản lý (mẫu)</label>
            <select class="select" id="own-place-select">
              ${s.places.filter((p) => p.status === 'approved').map((p) => `<option value="${p.id}" ${p.id === myPlace.id ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label>${myPlace.venueType === 'drink' ? 'Loại đồ uống của quán' : 'Loại món ăn của quán'}</label>
            <div class="chip-row" id="own-foodtypes">
              ${getAllFoodTypes(myPlace.venueType || 'food').map((ft) => `<button type="button" class="chip ${(myPlace.foodTypes || []).includes(ft.id) ? 'active' : ''}" data-own-ft="${ft.id}">${escapeHtml(ft.label)}</button>`).join('')}
            </div>
          </div>
          <div class="hours-box">
            <label for="own-open-time" style="margin:0;font-size:13px;font-weight:700">Giờ mở cửa → đóng cửa (tự xếp khung giờ)</label>
            <div class="hours-row">
              <div class="field">
                <label for="own-open-time" style="font-size:12px;color:var(--ink-secondary)">Từ giờ</label>
                <input class="input time-input" id="own-open-time" type="time" value="${formatHour(myPlace.openHour)}">
              </div>
              <span class="hours-arrow" aria-hidden="true">→</span>
              <div class="field">
                <label for="own-close-time" style="font-size:12px;color:var(--ink-secondary)">Đến giờ</label>
                <input class="input time-input" id="own-close-time" type="time" value="${formatHour(myPlace.closeHour)}">
              </div>
            </div>
            <div class="hours-preview" id="own-hours-preview"></div>
          </div>
          <div class="field">
            <label for="own-reason">Mô tả ngắn / món nổi bật</label>
            <input class="input" id="own-reason" value="${escapeHtml(myPlace.reason)}">
          </div>
          <div class="field">
            <label for="own-phone">Số điện thoại liên hệ (không bắt buộc)</label>
            <input class="input tabular" id="own-phone" type="tel" value="${escapeHtml(myPlace.phone || '')}" placeholder="VD: 0912 345 678">
          </div>
          <div class="form-grid cols-2">
            <div class="field">
              <label for="own-parking">Chỗ để xe</label>
              <select class="select" id="own-parking">
                ${PARKING_OPTIONS.map((pk) => `<option value="${pk.id}" ${myPlace.parking === pk.label ? 'selected' : ''}>${escapeHtml(pk.label)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="own-voucher">Voucher dành cho hội viên ${s.ownerUpgraded || isFreeLaunchMode() ? (isFreeLaunchMode() ? '(Đang mở Free)' : '') : '(Cần gói nâng cấp)'}</label>
              <input class="input" id="own-voucher" value="${escapeHtml(myPlace.voucher || '')}" placeholder="VD: Giảm 10% đơn từ 100k" ${s.ownerUpgraded || isFreeLaunchMode() ? '' : 'disabled'}>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-primary" id="own-save-btn" type="button">Lưu cập nhật quán</button>
            ${!s.ownerUpgraded ? `<button class="btn btn-gold" id="own-buy-btn" type="button">${isFreeLaunchMode() ? 'Kích hoạt gói Chủ quán miễn phí (0đ)' : `Mở gói nâng cấp (${formatVND(s.config.ownerPlans[0].price)}/tháng)`}</button>` : ''}
          </div>
        </div>
      </div>`;

    const ownOpenEl = body.querySelector('#own-open-time');
    const ownCloseEl = body.querySelector('#own-close-time');
    const ownPreviewEl = body.querySelector('#own-hours-preview');
    function syncOwnHours() {
      const o = parseTimeToHour(ownOpenEl.value);
      const c = parseTimeToHour(ownCloseEl.value);
      if (o === null || c === null) {
        ownPreviewEl.innerHTML = '<span>Vui lòng chọn đúng giờ mở cửa và đóng cửa.</span>';
        return;
      }
      const inferred = inferMealSlotsFromHours(o, c);
      const extraNote = Math.abs(o - c) < 0.001
        ? '<span class="badge badge-gold">Mở 24/24</span>'
        : c < o
          ? '<span class="badge badge-blue">Qua nửa đêm</span>'
          : '';
      ownPreviewEl.innerHTML = `<span>Tự xếp vào:</span> ${inferred
        .map((id) => `<span class="badge badge-fresh">${MEAL_SLOTS.find((m) => m.id === id)?.label || id}</span>`)
        .join('')} ${extraNote}`;
    }
    ownOpenEl?.addEventListener('input', syncOwnHours);
    ownOpenEl?.addEventListener('change', syncOwnHours);
    ownCloseEl?.addEventListener('input', syncOwnHours);
    ownCloseEl?.addEventListener('change', syncOwnHours);
    syncOwnHours();

    body.querySelectorAll('[data-own-ft]').forEach((b) => {
      b.addEventListener('click', () => b.classList.toggle('active'));
    });
    body.querySelector('#own-place-select')?.addEventListener('change', (e) => {
      updateState((st) => { st.ownerPlaceId = e.target.value; });
      renderAccountView();
    });
    body.querySelector('#own-save-btn')?.addEventListener('click', () => {
      const reason = body.querySelector('#own-reason').value.trim();
      const phone = body.querySelector('#own-phone').value.trim();
      const o = parseTimeToHour(ownOpenEl.value);
      const c = parseTimeToHour(ownCloseEl.value);
      const parkingId = body.querySelector('#own-parking').value;
      const parkingObj = PARKING_OPTIONS.find((pk) => pk.id === parkingId) || PARKING_OPTIONS[0];
      const voucher = body.querySelector('#own-voucher').value.trim();
      const selectedFt = Array.from(body.querySelectorAll('[data-own-ft].active')).map((b) => b.dataset.ownFt);
      updateState((st) => {
        const target = st.places.find((p) => p.id === myPlace.id);
        if (target) {
          target.reason = reason;
          target.phone = phone;
          target.parking = parkingObj.label;
          if (o !== null && c !== null) {
            target.openHour = o;
            target.closeHour = c;
            target.slots = inferMealSlotsFromHours(o, c);
          }
          if (parkingObj.hasCar && !target.tags.includes('do-o-to')) target.tags.push('do-o-to');
          if (!parkingObj.hasCar) target.tags = target.tags.filter((t) => t !== 'do-o-to');
          if (selectedFt.length) target.foodTypes = selectedFt;
          if (st.ownerUpgraded) target.voucher = voucher;
        }
        addAudit(`Chủ quán cập nhật "${myPlace.name}"`);
      });
      showToast('Đã lưu thông tin & tự xếp lại khung giờ!', 'success');
    });
    body.querySelector('#own-buy-btn')?.addEventListener('click', () => {
      openVipCheckoutModal(s.config.ownerPlans[0], 'owner');
    });
  } else if (ui.accountTab === 'admin') {
    const approvedCount = s.places.filter((p) => p.status === 'approved').length;
    const pendingPlaces = s.places.filter((p) => p.status === 'pending');

    body.innerHTML = `
      <div class="stat-grid">
        <div class="stat-card"><div class="stat-num tabular">${approvedCount}</div><div class="stat-label">Quán đang hiển thị</div></div>
        <div class="stat-card"><div class="stat-num tabular">${pendingPlaces.length}</div><div class="stat-label">Bài chờ duyệt</div></div>
        <div class="stat-card"><div class="stat-num tabular">${s.reports.length}</div><div class="stat-label">Báo sai thông tin</div></div>
        <div class="stat-card"><div class="stat-num tabular">${s.areaRequests.length}</div><div class="stat-label">Đề xuất khu vực</div></div>
      </div>

      <div class="subtabs">
        <button class="subtab ${ui.adminTab === 'pending' ? 'active' : ''}" data-adtab="pending" type="button">Duyệt bài (${pendingPlaces.length})</button>
        <button class="subtab ${ui.adminTab === 'users' ? 'active' : ''}" data-adtab="users" type="button">TK Uy tín (Thổ địa)</button>
        <button class="subtab ${ui.adminTab === 'config' ? 'active' : ''}" data-adtab="config" type="button">Cấu hình &amp; Sao lưu</button>
        <button class="subtab ${ui.adminTab === 'logs' ? 'active' : ''}" data-adtab="logs" type="button">Nhật ký (${s.auditLog.length})</button>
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
              const thumbs = p.coverImage
                ? [
                    { src: p.coverImage, label: 'Ảnh bìa' },
                    ...(p.venueImage ? [{ src: p.venueImage, label: 'Ảnh quán' }] : []),
                  ]
                : (Array.isArray(p.images) && p.images.length ? p.images : [p.image]).map((src, i) => ({
                    src,
                    label: i === 0 ? 'Ảnh bìa' : 'Ảnh quán',
                  }));
              const slotText = (p.slots || []).map((id) => MEAL_SLOTS.find((m) => m.id === id)?.label || id).join(', ');
              return `
            <div class="row-item" style="align-items:flex-start">
              <div class="row-main">
                <div class="row-title">${escapeHtml(p.name)}</div>
                <div class="row-sub">${getVenueTypeLabel(p.venueType)} · ${escapeHtml((p.foodTypes || []).map((id) => getFoodTypeLabel(id, s.customFoodTypes)).join(', ') || 'Chưa phân loại')} · ${escapeHtml(p.address || p.street)}${p.phone ? ` · SĐT: ${escapeHtml(p.phone)}` : ''} · ${formatPriceRange(p)} · Gửi bởi ${escapeHtml(p.submittedBy)}</div>
                <div class="row-sub tabular" style="color:var(--jade);font-weight:700">Giờ mở: ${formatHour(p.openHour)} → ${formatHour(p.closeHour)} (Tự xếp: ${escapeHtml(slotText)})</div>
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
                <button class="btn btn-danger-soft btn-sm adm-reject" data-id="${p.id}" type="button">Từ chối</button>
              </div>
            </div>`;
            })
            .join('')}</div>`
        : `<div class="empty-state"><h3>Không còn bài chờ duyệt</h3><p>Tất cả đóng góp từ cộng đồng đã được xử lý gọn gàng.</p></div>`;

      const reportHtml = s.reports.length
        ? `<h4 style="font-size:15px;font-weight:800;margin:18px 0 8px">Báo cáo cập nhật từ cộng đồng</h4>
           <div class="stack-list">${s.reports.map((r) => `<div class="row-item"><div class="row-main"><div class="row-title">${escapeHtml(r.placeName)} — ${escapeHtml(r.type)}</div><div class="row-sub">${escapeHtml(r.note || 'Không có ghi chú')} · ${escapeHtml(r.by)}</div></div></div>`).join('')}</div>`
        : '';

      const areaReqHtml = s.areaRequests.length
        ? `<h4 style="font-size:15px;font-weight:800;margin:18px 0 8px">Đề xuất mở rộng khu vực</h4>
           <div class="stack-list">${s.areaRequests.map((a) => `<div class="row-item"><div class="row-main"><div class="row-title">${escapeHtml(a.area)}</div><div class="row-sub">Người đề xuất: ${escapeHtml(a.by)}</div></div></div>`).join('')}</div>`
        : '';

      inner.innerHTML = pendingHtml + reportHtml + areaReqHtml;

      inner.querySelectorAll('.adm-approve').forEach((b) => {
        b.addEventListener('click', () => {
          updateState((st) => {
            const p = st.places.find((x) => x.id === b.dataset.id);
            if (p) {
              p.status = 'approved';
              p.verified = true;
              addAudit(`Admin duyệt quán "${p.name}"`);
            }
          });
          showToast('Đã duyệt và đưa quán lên bản đồ!', 'success');
          refreshChrome();
          renderAccountView();
        });
      });

      inner.querySelectorAll('.adm-reject').forEach((b) => {
        b.addEventListener('click', () => {
          updateState((st) => {
            const p = st.places.find((x) => x.id === b.dataset.id);
            st.places = st.places.filter((x) => x.id !== b.dataset.id);
            if (p) addAudit(`Admin từ chối bài "${p.name}"`);
          });
          showToast('Đã xóa bài chờ duyệt.');
          refreshChrome();
          renderAccountView();
        });
      });
    } else if (ui.adminTab === 'users') {
      inner.innerHTML = `
        <p style="font-size:13px;color:var(--ink-secondary);margin-bottom:10px">Admin có thể cấp hoặc thu hồi quyền <strong>Thổ địa (tài khoản uy tín)</strong> để cho phép đăng quán thẳng không chờ duyệt.</p>
        <div class="stack-list">
          ${s.users
            .map(
              (u) => `
            <div class="row-item">
              <div class="row-main">
                <div class="row-title">${escapeHtml(u.name)} <span class="badge ${u.role === 'trusted' ? 'badge-fresh' : u.role === 'vip' ? 'badge-gold' : 'badge-neutral'}">${ROLE_DEFS[u.role]?.label || u.role}</span></div>
                <div class="row-sub">${escapeHtml(u.email)} · ${u.contributions} đóng góp</div>
              </div>
              <button class="btn ${u.role === 'trusted' ? 'btn-danger-soft' : 'btn-jade'} btn-sm adm-toggle-trust" data-uid="${u.id}" type="button">
                ${u.role === 'trusted' ? 'Gỡ quyền Thổ địa' : 'Chọn làm Thổ địa'}
              </button>
            </div>`
            )
            .join('')}
        </div>`;
      inner.querySelectorAll('.adm-toggle-trust').forEach((b) => {
        b.addEventListener('click', () => {
          updateState((st) => {
            const u = st.users.find((x) => x.id === b.dataset.uid);
            if (u) {
              u.role = u.role === 'trusted' ? 'member' : 'trusted';
              const acc = st.accounts.find((a) => a.id === u.id);
              if (acc && acc.role !== 'admin') acc.role = u.role;
              addAudit(`${u.role === 'trusted' ? 'Cấp' : 'Gỡ'} quyền Thổ địa cho ${u.name}`);
            }
          });
          showToast('Đã cập nhật quyền Thổ địa!', 'success');
          renderAccountView();
        });
      });
    } else if (ui.adminTab === 'config') {
      inner.innerHTML = `
        <div class="surface-card form-grid">
          <h4 style="font-size:15.5px;font-weight:800">Cấu hình động (không cần sửa code)</h4>
          <div class="form-grid cols-2">
            <div class="field">
              <label for="cfg-days">Số ngày chống ngán (TK Thường)</label>
              <input class="input tabular" id="cfg-days" type="number" min="1" max="30" value="${s.config.antiRepeatDaysDefault}">
            </div>
            <div class="field">
              <label for="cfg-vip-price">Giá VIP 1 tháng (đ)</label>
              <input class="input tabular" id="cfg-vip-price" type="number" step="1000" value="${s.config.vipPlans[0].price}">
            </div>
          </div>
          <div class="chip-row">
            <button class="chip ${s.config.featureFlags.freeLaunchMode ? 'active' : ''}" id="flag-free-launch" type="button">Mở Free VIP &amp; Chủ quán</button>
            <button class="chip ${s.config.featureFlags.swipeMode ? 'active' : ''}" id="flag-swipe" type="button">Bật Vuốt thẻ</button>
            <button class="chip ${s.config.featureFlags.coupleMatch ? 'active' : ''}" id="flag-couple" type="button">Bật Chế độ Cặp đôi</button>
            <button class="chip ${s.config.featureFlags.ownerPortal ? 'active' : ''}" id="flag-owner" type="button">Bật Cổng Chủ quán</button>
          </div>
          <button class="btn btn-primary" id="cfg-save-btn" type="button">Lưu cấu hình</button>

          <div class="divider"></div>
          <h4 style="font-size:15.5px;font-weight:800">Sao lưu &amp; Đồng bộ dữ liệu (dễ lưu lên Google Drive)</h4>
          <p style="font-size:13px;color:var(--ink-secondary)">Xuất toàn bộ quán ăn, cấu hình và lịch sử thay đổi thành 1 file <code>.json</code> để cất trên Google Drive hoặc khôi phục lại bất cứ lúc nào.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-secondary btn-sm" id="btn-export-json" type="button">Tải bản sao lưu (.json)</button>
            <label class="btn btn-secondary btn-sm" style="cursor:pointer">
              Nhập file sao lưu
              <input type="file" id="input-import-json" accept="application/json" style="display:none">
            </label>
            <button class="btn btn-danger-soft btn-sm" id="btn-reset-demo" type="button">Đặt lại dữ liệu mẫu</button>
          </div>
        </div>`;

      inner.querySelector('#flag-free-launch')?.addEventListener('click', (e) => e.currentTarget.classList.toggle('active'));
      inner.querySelector('#flag-swipe')?.addEventListener('click', (e) => e.currentTarget.classList.toggle('active'));
      inner.querySelector('#flag-couple')?.addEventListener('click', (e) => e.currentTarget.classList.toggle('active'));
      inner.querySelector('#flag-owner')?.addEventListener('click', (e) => e.currentTarget.classList.toggle('active'));

      inner.querySelector('#cfg-save-btn')?.addEventListener('click', () => {
        const days = Math.max(1, Number(inner.querySelector('#cfg-days').value) || 7);
        const vipPrice = Math.max(0, Number(inner.querySelector('#cfg-vip-price').value) || 29000);
        const freeLaunch = inner.querySelector('#flag-free-launch').classList.contains('active');
        updateState((st) => {
          st.config.antiRepeatDaysDefault = days;
          st.config.vipPlans[0].price = vipPrice;
          st.config.ownerPlans[0].price = vipPrice;
          st.config.featureFlags.freeLaunchMode = freeLaunch;
          st.config.featureFlags.swipeMode = inner.querySelector('#flag-swipe').classList.contains('active');
          st.config.featureFlags.coupleMatch = inner.querySelector('#flag-couple').classList.contains('active');
          st.config.featureFlags.ownerPortal = inner.querySelector('#flag-owner').classList.contains('active');
          addAudit(`Cập nhật cấu hình: ${freeLaunch ? 'Mở Free VIP & Chủ quán' : 'Thu phí VIP'}, chống ngán ${days} ngày, giá dự kiến ${formatVND(vipPrice)}`);
        });
        showToast('Đã lưu cấu hình mới!', 'success');
        renderAccountView();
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

      inner.querySelector('#input-import-json')?.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            importBackupJson(String(reader.result));
            showToast('Đã khôi phục dữ liệu từ file sao lưu!', 'success');
            renderAccountView();
          } catch (err) {
            showToast(err.message || 'File JSON không hợp lệ', 'warn');
          }
        };
        reader.readAsText(file);
      });

      inner.querySelector('#btn-reset-demo')?.addEventListener('click', () => {
        resetDemoData();
        showToast('Đã khôi phục dữ liệu mẫu ban đầu.');
        refreshChrome();
        renderAccountView();
      });
    } else if (ui.adminTab === 'logs') {
      inner.innerHTML = `
        <div class="stack-list">
          ${s.auditLog.map((l) => `<div class="row-item"><div class="row-main"><div class="row-title">${escapeHtml(l.action)}</div><div class="row-sub">${escapeHtml(l.actor)} · ${escapeHtml(l.time)}</div></div></div>`).join('')}
        </div>`;
    }
  }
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
    chip.title = 'Đăng nhập hoặc đăng ký tài khoản';
  } else {
    const shortName = s.currentUserName.trim().split(/\s+/).slice(-2).join(' ');
    label.textContent = `${shortName} · ${role.label}`;
    chip.title = 'Mở hồ sơ tài khoản';
  }

  const pending = s.places.filter((p) => p.status === 'pending').length;
  const badge = document.getElementById('admin-pending-badge');
  if (s.currentRole === 'admin' && pending > 0) {
    badge.style.display = 'grid';
    badge.textContent = String(pending);
  } else {
    badge.style.display = 'none';
  }
}

function init() {
  document.querySelectorAll('[data-nav]').forEach((b) => {
    b.addEventListener('click', () => switchView(b.dataset.nav));
  });
  document.getElementById('btn-area-picker')?.addEventListener('click', openAreaModal);
  document.getElementById('btn-role-chip')?.addEventListener('click', () => {
    if (getState().currentRole === 'guest') {
      ui.authTab = 'login';
      ui.authError = '';
    }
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

  // Đồng bộ tài khoản Google qua Firebase Auth
  try {
    watchFirebaseAuth(async (user) => {
      if (user) {
        const profile = await syncFirebaseUserProfile(user);
        updateState((st) => {
          if (st.currentUserId && st.currentUserId !== user.uid) {
            saveActiveUserPersonalData(st);
          }
          st.currentUserId = user.uid;
          st.currentRole = profile?.role || (isFirebaseAdminUser(user) ? 'admin' : 'member');
          st.currentUserName = profile?.displayName || user.displayName || 'Thành viên';
          st.authProvider = 'firebase';
          st.photoURL = profile?.photoURL || user.photoURL || '';
          loadUserPersonalData(st, user.uid);
        });
        refreshChrome();
        renderActiveView();
        if (ui.openDetailPlaceId) {
          const panel = document.getElementById('detail-reviews-panel');
          if (panel) renderDetailReviewsSection(panel, ui.openDetailPlaceId);
        }
      } else if (getState().authProvider === 'firebase') {
        logoutAccount();
        updateState((st) => { st.authProvider = null; st.photoURL = ''; });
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
