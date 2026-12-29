import { getDeliveryModeMeta, normalizeDeliveryMode } from '../config.js?v=20261229c';
import { formatOpenDaysShort, formatOpenHours, isPlaceOpenNow } from './picker.js?v=20261229c';

function escapeHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function renderSwipeDeck(container, places, handlers) {
  if (!places.length) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>Hết thẻ trong bộ lọc hiện tại</h3>
        <p>Thử tắt bớt điều kiện lọc hoặc tắt chế độ Đổi gió để xem thêm quán nhé.</p>
        <button class="btn btn-primary btn-sm" id="swipe-reset-btn">Đặt lại bộ lọc</button>
      </div>`;
    container.querySelector('#swipe-reset-btn')?.addEventListener('click', handlers.onReset);
    return;
  }

  let index = 0;

  function draw() {
    if (index >= places.length) {
      container.innerHTML = `
        <div class="empty-state">
          <h3>Bạn đã lướt hết ${places.length} quán hợp gu!</h3>
          <p>Bạn có thể quay lại từ đầu hoặc chuyển sang vòng quay để máy chốt nhanh giúp.</p>
          <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
            <button class="btn btn-secondary btn-sm" id="swipe-replay-btn">Lướt lại từ đầu</button>
            <button class="btn btn-primary btn-sm" id="swipe-to-wheel-btn">Chuyển sang Quay may mắn</button>
          </div>
        </div>`;
      container.querySelector('#swipe-replay-btn')?.addEventListener('click', () => {
        index = 0;
        draw();
      });
      container.querySelector('#swipe-to-wheel-btn')?.addEventListener('click', handlers.onSwitchWheel);
      return;
    }

    const current = places[index];
    const next = places[index + 1];
    const open = isPlaceOpenNow(current);
    const addressText = (current.address || current.street || '').trim() || 'Đang cập nhật';
    const safeName = escapeHtml(current.name);
    const safeImage = escapeHtml(current.image || '');
    const safeCuisine = escapeHtml(current.cuisine || 'Đang cập nhật');
    const safeAddress = escapeHtml(addressText);
    const safeDist = current._distanceLabel ? ` · ${escapeHtml(current._distanceLabel)}` : '';

    container.innerHTML = `
      <div class="swipe-wrap">
        <div class="swipe-deck">
          ${next ? `
            <div class="swipe-card behind" aria-hidden="true">
              <div class="place-media" style="height:220px"><img src="${escapeHtml(next.image || '')}" alt=""></div>
              <div class="place-body"><h3 class="place-title">${escapeHtml(next.name)}</h3></div>
            </div>` : ''}
          <div class="swipe-card" id="active-swipe-card">
            <div class="swipe-stamp like" id="stamp-like">CHỐT!</div>
            <div class="swipe-stamp nope" id="stamp-nope">BỎ QUA</div>
            <div class="place-media" style="height:196px;flex-shrink:0">
              <img src="${safeImage}" alt="${safeName}">
              <div class="place-media-top">
                <div class="media-pill-group">
                  <span class="media-pill ${open ? 'open' : 'closed'}">${open ? 'Đang mở' : 'Ngoài giờ'}</span>
                  ${normalizeDeliveryMode(current.deliveryMode) === 'delivery_only'
                    ? `<span class="media-pill delivery-only">${escapeHtml(getDeliveryModeMeta('delivery_only').shortLabel)}</span>`
                    : normalizeDeliveryMode(current.deliveryMode) === 'both'
                      ? `<span class="media-pill has-delivery">${escapeHtml(getDeliveryModeMeta('both').shortLabel)}</span>`
                      : ''}
                </div>
                <span class="media-pill">${index + 1}/${places.length}${safeDist}</span>
              </div>
            </div>
            <div class="place-body place-body-compact">
              <h3 class="place-title">${safeName}</h3>
              <div class="place-basic-list">
                <div class="place-basic-item">
                  <span class="place-basic-label">Giờ mở</span>
                  <span class="place-basic-value tabular">${escapeHtml(formatOpenHours(current))}${formatOpenDaysShort(current) ? ` · ${escapeHtml(formatOpenDaysShort(current))}` : ''}</span>
                </div>
                <div class="place-basic-item">
                  <span class="place-basic-label">${current.venueType === 'drink' ? 'Đồ uống' : 'Món chính'}</span>
                  <span class="place-basic-value">${safeCuisine}</span>
                </div>
                <div class="place-basic-item">
                  <span class="place-basic-label">${normalizeDeliveryMode(current.deliveryMode) === 'delivery_only' ? 'Khu giao' : 'Địa chỉ'}</span>
                  <span class="place-basic-value">${safeAddress}</span>
                </div>
              </div>
              <div class="place-card-foot">
                <span class="place-comment-count">Bấm để xem ảnh &amp; bình luận</span>
                <button type="button" class="auth-link-btn" id="btn-swipe-detail" style="font-size:12.5px">Xem chi tiết ›</button>
              </div>
            </div>
          </div>
        </div>

        <div class="swipe-controls">
          <button class="swipe-circle skip" id="btn-swipe-skip" title="Bỏ qua (vuốt trái)" aria-label="Bỏ qua">✕</button>
          <button class="swipe-circle ate" id="btn-swipe-ate" title="Đánh dấu đã ăn hôm nay" aria-label="Đã ăn rồi">✓</button>
          <button class="swipe-circle go" id="btn-swipe-go" title="Chốt quán này (vuốt phải)" aria-label="Chốt quán này">♥</button>
        </div>
        <p style="font-size:12.5px;color:var(--ink-muted)">Vuốt trái bỏ qua · Bấm ✓ đã ăn rồi · Vuốt phải để chốt đi</p>
      </div>`;

    const card = container.querySelector('#active-swipe-card');
    const likeStamp = container.querySelector('#stamp-like');
    const nopeStamp = container.querySelector('#stamp-nope');

    let startX = 0;
    let dx = 0;
    let dragging = false;

    const cleanup = () => {
      dragging = false;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    const commit = (dir) => {
      cleanup();
      if (dir === 'right') {
        card.style.transform = 'translateX(130%) rotate(16deg)';
        card.style.opacity = '0';
        setTimeout(() => {
          handlers.onChoose(current);
          index += 1;
          draw();
        }, 180);
      } else if (dir === 'left') {
        card.style.transform = 'translateX(-130%) rotate(-16deg)';
        card.style.opacity = '0';
        setTimeout(() => {
          index += 1;
          draw();
        }, 180);
      } else if (dir === 'ate') {
        handlers.onMarkAte(current);
        card.style.transform = 'translateY(-110%) scale(0.92)';
        card.style.opacity = '0';
        setTimeout(() => {
          index += 1;
          draw();
        }, 180);
      }
    };

    container.querySelector('#btn-swipe-skip')?.addEventListener('click', () => commit('left'));
    container.querySelector('#btn-swipe-ate')?.addEventListener('click', () => commit('ate'));
    container.querySelector('#btn-swipe-go')?.addEventListener('click', () => commit('right'));
    container.querySelector('#btn-swipe-detail')?.addEventListener('pointerdown', (e) => e.stopPropagation());
    container.querySelector('#btn-swipe-detail')?.addEventListener('click', (e) => {
      e.stopPropagation();
      handlers.onDetail?.(current);
    });

    const onMove = (e) => {
      if (!dragging) return;
      const x = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
      dx = x - startX;
      card.style.transform = `translateX(${dx}px) rotate(${dx * 0.045}deg)`;
      const ratio = Math.min(1, Math.abs(dx) / 90);
      likeStamp.style.opacity = dx > 10 ? String(ratio) : '0';
      nopeStamp.style.opacity = dx < -10 ? String(ratio) : '0';
    };

    const onUp = () => {
      if (!dragging) return;
      cleanup();
      card.classList.remove('dragging');
      if (dx > 85) return commit('right');
      if (dx < -85) return commit('left');
      card.style.transform = '';
      likeStamp.style.opacity = '0';
      nopeStamp.style.opacity = '0';
    };

    const onDown = (e) => {
      if (e.target.closest('button')) return;
      dragging = true;
      startX = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
      dx = 0;
      card.classList.add('dragging');
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    };

    card.addEventListener('pointerdown', onDown);
  }

  draw();
}
