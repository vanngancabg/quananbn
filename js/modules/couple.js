import { formatPriceRange } from './picker.js?v=20261229c';

function escapeHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Chế độ 2 người cùng chọn (Vợ & Chồng / Cặp đôi).
 * Hai người lần lượt chọn nhanh cùng một tập quán ngay trên 1 máy (hoặc chia phòng online ở Giai đoạn 2).
 */
export function renderCoupleMatch(container, places, handlers) {
  const pool = places.slice(0, 6);
  if (pool.length < 2) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>Cần ít nhất 2 quán hợp lọc để chơi Cặp đôi</h3>
        <p>Thử nới lỏng bộ lọc để hai vợ chồng có nhiều lựa chọn hơn nhé.</p>
      </div>`;
    return;
  }

  let step = 1; // 1 = Người 1, 2 = handoff, 3 = Người 2, 4 = Kết quả
  let idx = 0;
  const picksA = new Set();
  const picksB = new Set();

  function draw() {
    if (step === 1 || step === 3) {
      const person = step === 1 ? 'Người 1 (VD: Vợ)' : 'Người 2 (VD: Chồng)';
      const p = pool[idx];
      container.innerHTML = `
        <div class="couple-banner">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <div>
              <h3 style="font-size:18px;font-weight:800">Chế độ Cặp đôi — Cùng chốt trong 20 giây</h3>
              <p style="font-size:13px;color:var(--ink-secondary);margin-top:2px">Mỗi người tự bấm Thích hoặc Bỏ qua. Trùng quán nào là đi quán đó!</p>
            </div>
            <span class="badge badge-gold">Tính năng VIP</span>
          </div>
          <div class="couple-step-bar">
            <div class="couple-pill ${step === 1 ? 'active' : ''}">1. Người 1</div>
            <div class="couple-pill ${step === 3 ? 'active' : ''}">2. Người 2</div>
            <div class="couple-pill">3. Trùng ý</div>
          </div>
        </div>

        <div class="surface-card" style="max-width:440px;margin:0 auto;padding:0;overflow:hidden">
          <div class="place-media" style="aspect-ratio:4/3">
            <img src="${escapeHtml(p.image || '')}" alt="${escapeHtml(p.name)}">
            <div class="place-media-top">
              <span class="media-pill">${person}</span>
              <span class="media-pill">${idx + 1}/${pool.length}</span>
            </div>
          </div>
          <div class="place-body">
            <h3 class="place-title">${escapeHtml(p.name)}</h3>
            <div class="place-meta tabular">
              <span>${escapeHtml(p.street || '')}</span>
              ${p._distanceLabel ? `<span>• ${escapeHtml(p._distanceLabel)}</span>` : ''}
              <span>• ${escapeHtml(formatPriceRange(p))}</span>
            </div>
            <div class="place-reason">${escapeHtml(p.reason || '')}</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:6px">
              <button class="btn btn-secondary" id="couple-no">Chưa ưng</button>
              <button class="btn btn-jade" id="couple-yes">Thích quán này</button>
            </div>
          </div>
        </div>`;

      const nextCard = (liked) => {
        if (liked) (step === 1 ? picksA : picksB).add(p.id);
        idx += 1;
        if (idx >= pool.length) {
          idx = 0;
          step = step === 1 ? 2 : 4;
        }
        draw();
      };

      container.querySelector('#couple-no').addEventListener('click', () => nextCard(false));
      container.querySelector('#couple-yes').addEventListener('click', () => nextCard(true));
      return;
    }

    if (step === 2) {
      container.innerHTML = `
        <div class="surface-card" style="text-align:center;padding:34px 20px;max-width:440px;margin:0 auto">
          <h3 style="font-size:20px;font-weight:800;margin-bottom:8px">Người 1 đã chọn xong (${picksA.size} quán)</h3>
          <p style="font-size:14px;color:var(--ink-secondary);margin-bottom:18px">Chuyển điện thoại cho <strong>Người 2</strong> chọn kín nhé. Sau khi xong máy sẽ báo ngay những quán cả hai cùng ưng!</p>
          <button class="btn btn-primary btn-lg" id="couple-start-p2">Bắt đầu lượt Người 2</button>
        </div>`;
      container.querySelector('#couple-start-p2').addEventListener('click', () => {
        step = 3;
        idx = 0;
        draw();
      });
      return;
    }

    // step 4: Kết quả
    const matched = pool.filter((p) => picksA.has(p.id) && picksB.has(p.id));
    if (!matched.length) {
      container.innerHTML = `
        <div class="empty-state" style="max-width:460px;margin:0 auto">
          <h3>Chưa trùng quán nào lần này!</h3>
          <p>Hai người thử chọn lại với bộ lọc rộng hơn hoặc để vòng quay quyết định cho công bằng nhé.</p>
          <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
            <button class="btn btn-secondary btn-sm" id="couple-retry">Chọn lại</button>
            <button class="btn btn-primary btn-sm" id="couple-wheel">Quay may mắn</button>
          </div>
        </div>`;
      container.querySelector('#couple-retry').addEventListener('click', () => {
        picksA.clear();
        picksB.clear();
        step = 1;
        idx = 0;
        draw();
      });
      container.querySelector('#couple-wheel').addEventListener('click', handlers.onSwitchWheel);
      return;
    }

    container.innerHTML = `
      <div class="surface-card" style="max-width:520px;margin:0 auto">
        <span class="badge badge-fresh" style="margin-bottom:8px">Trùng ý rồi!</span>
        <h3 style="font-size:21px;font-weight:800;margin-bottom:4px">Cả hai cùng thích ${matched.length} quán</h3>
        <p style="font-size:13.5px;color:var(--ink-secondary);margin-bottom:14px">Bấm chốt để mở Google Maps chỉ đường và lưu lịch sử chống lặp lại.</p>
        <div class="stack-list">
          ${matched
            .map(
              (p) => `
            <div class="row-item">
              <div class="row-main">
                <div class="row-title">${escapeHtml(p.name)}</div>
                <div class="row-sub">${escapeHtml(p.street || '')} · ${escapeHtml(formatPriceRange(p))}${p._distanceLabel ? ` · ${escapeHtml(p._distanceLabel)}` : ''}</div>
              </div>
              <button class="btn btn-primary btn-sm couple-go" data-id="${escapeHtml(p.id)}">Chốt đi!</button>
            </div>`
            )
            .join('')}
        </div>
        <button class="btn btn-secondary btn-sm btn-block" id="couple-again" style="margin-top:14px">Chơi lượt mới</button>
      </div>`;

    container.querySelectorAll('.couple-go').forEach((btn) => {
      btn.addEventListener('click', () => {
        const place = matched.find((m) => m.id === btn.dataset.id);
        if (place) handlers.onChoose(place);
      });
    });
    container.querySelector('#couple-again').addEventListener('click', () => {
      picksA.clear();
      picksB.clear();
      step = 1;
      idx = 0;
      draw();
    });
  }

  draw();
}
