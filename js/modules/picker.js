import { getFoodTypeLabel, normalizeDeliveryMode } from '../config.js?v=20261229c';
import { hasEatenRecently, getLastEatenAt } from '../services/store.js?v=20261229c';
import { getPlaceDistanceKm } from './location.js?v=20261229c';

export const MAX_OPEN_HOURS_RANGES = 6;

export function isDeliveryOnly(place) {
  return normalizeDeliveryMode(place?.deliveryMode) === 'delivery_only';
}

/** Thứ tự ngày trong tuần theo thói quen Việt Nam: Thứ 2 -> Chủ nhật (giá trị khớp Date.getDay(): 0 = CN, 1 = T2..6 = T7) */
export const ALL_OPEN_DAYS = [1, 2, 3, 4, 5, 6, 0];

export const OPEN_DAY_OPTIONS = [
  { id: 1, label: 'T2', full: 'Thứ 2' },
  { id: 2, label: 'T3', full: 'Thứ 3' },
  { id: 3, label: 'T4', full: 'Thứ 4' },
  { id: 4, label: 'T5', full: 'Thứ 5' },
  { id: 5, label: 'T6', full: 'Thứ 6' },
  { id: 6, label: 'T7', full: 'Thứ 7' },
  { id: 0, label: 'CN', full: 'Chủ nhật' },
];

const DAY_SHORT_MAP = Object.fromEntries(OPEN_DAY_OPTIONS.map((d) => [d.id, d.label]));
const DAY_INDEX_MAP = Object.fromEntries(ALL_OPEN_DAYS.map((d, i) => [d, i]));

/**
 * Lấy danh sách ngày mở cửa trong tuần của quán (đã khử trùng & sắp xếp T2 -> CN).
 * Tương thích ngược với các quán cũ chưa lưu openDays (mặc định mở cả tuần).
 */
export function getPlaceOpenDays(place) {
  const raw = Array.isArray(place?.openDays) ? place.openDays : [];
  const seen = new Set();
  for (const item of raw) {
    const n = Number(item);
    if (Number.isInteger(n) && n >= 0 && n <= 6) {
      seen.add(n);
    }
  }
  if (!seen.size) return [...ALL_OPEN_DAYS];
  return ALL_OPEN_DAYS.filter((d) => seen.has(d));
}

export function isPlaceOpenAllWeek(place) {
  return getPlaceOpenDays(place).length === 7;
}

export function isPlaceOpenToday(place, date = new Date()) {
  return getPlaceOpenDays(place).includes(date.getDay());
}

/**
 * Hiển thị lịch mở cửa trong tuần ngắn gọn cho thẻ quán (chỉ trả text rút gọn, rỗng nếu mở cả tuần).
 */
export function formatOpenDaysShort(place) {
  const days = getPlaceOpenDays(place);
  if (days.length === 7) return '';
  if (days.length === 2 && days.includes(6) && days.includes(0)) return 'T7, CN';
  if (days.length === 5 && !days.includes(6) && !days.includes(0)) return 'T2–T6';
  const indices = days.map((d) => DAY_INDEX_MAP[d]);
  const isContiguous = indices.length >= 3 && indices.every((v, i) => i === 0 || v === indices[i - 1] + 1);
  if (isContiguous) {
    return `${DAY_SHORT_MAP[days[0]]}–${DAY_SHORT_MAP[days[days.length - 1]]}`;
  }
  return days.map((d) => DAY_SHORT_MAP[d]).join(', ');
}

/**
 * Hiển thị lịch mở cửa trong tuần đầy đủ cho modal chi tiết, form đóng góp & Admin.
 */
export function formatOpenDays(place) {
  const days = getPlaceOpenDays(place);
  if (days.length === 7) return 'Mở cả tuần';
  if (days.length === 2 && days.includes(6) && days.includes(0)) return 'Chỉ cuối tuần (T7, CN)';
  if (days.length === 5 && !days.includes(6) && !days.includes(0)) return 'Thứ 2 – Thứ 6';
  const indices = days.map((d) => DAY_INDEX_MAP[d]);
  const isContiguous = indices.length >= 3 && indices.every((v, i) => i === 0 || v === indices[i - 1] + 1);
  if (isContiguous) {
    return `${DAY_SHORT_MAP[days[0]]} – ${DAY_SHORT_MAP[days[days.length - 1]]}`;
  }
  return days.map((d) => DAY_SHORT_MAP[d]).join(', ');
}

/**
 * Lấy danh sách các cung giờ mở cửa hợp lệ của quán.
 * Tương thích ngược với các quán cũ chỉ lưu openHour/closeHour.
 */
export function getPlaceTimeRanges(place) {
  const raw = Array.isArray(place?.timeRanges) ? place.timeRanges : [];
  const valid = raw
    .map((r) => ({
      openHour: Number(r?.openHour),
      closeHour: Number(r?.closeHour),
    }))
    .filter(
      (r) =>
        Number.isFinite(r.openHour) &&
        Number.isFinite(r.closeHour) &&
        r.openHour >= 0 &&
        r.openHour <= 24 &&
        r.closeHour >= 0 &&
        r.closeHour <= 24
    )
    .slice(0, MAX_OPEN_HOURS_RANGES);

  if (valid.length) return valid;
  return [
    {
      openHour: Math.max(0, Math.min(24, Number(place?.openHour) || 0)),
      closeHour: Math.max(0, Math.min(24, Number(place?.closeHour) || 0)),
    },
  ];
}

export function isPlaceOpenNow(place, date = new Date()) {
  const today = date.getDay();
  const yesterday = (today + 6) % 7;
  const openDays = getPlaceOpenDays(place);
  const h = date.getHours() + date.getMinutes() / 60;

  return getPlaceTimeRanges(place).some((r) => {
    if (Math.abs(r.openHour - r.closeHour) < 0.001) {
      return openDays.includes(today); // 24/24 chỉ trong những ngày quán có mở cửa
    }
    if (r.closeHour > r.openHour) {
      return openDays.includes(today) && h >= r.openHour && h <= r.closeHour;
    }
    // Ca qua nửa đêm (vd: 20:00 -> 02:00): phần >= openHour thuộc hôm nay, phần <= closeHour thuộc ca tối hôm qua
    return (openDays.includes(today) && h >= r.openHour) || (openDays.includes(yesterday) && h <= r.closeHour);
  });
}

export function formatHour(hourNum) {
  const totalMins = Math.round(((Number(hourNum) || 0) % 24 + 24) % 24 * 60) % (24 * 60);
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getNextOpenLabel(place, date = new Date()) {
  const ranges = getPlaceTimeRanges(place);
  if (!ranges.length) return 'Ngoài giờ';
  const openDays = getPlaceOpenDays(place);
  const today = date.getDay();
  const is24h = ranges.some((r) => Math.abs(r.openHour - r.closeHour) < 0.001);
  if (is24h && openDays.length === 7) return 'Mở 24/24';

  const h = date.getHours() + date.getMinutes() / 60;
  const earliestOpen = is24h
    ? 0
    : Math.min(...ranges.map((r) => r.openHour));

  // Kiểm tra hôm nay trước (nếu có ca chưa tới giờ)
  if (openDays.includes(today) && !is24h) {
    let bestToday = Infinity;
    for (const r of ranges) {
      if (r.openHour > h && r.openHour < bestToday) {
        bestToday = r.openHour;
      }
    }
    if (Number.isFinite(bestToday)) {
      return `Mở ${formatHour(bestToday)}`;
    }
  }

  // Tìm ngày mở tiếp theo trong 7 ngày tới
  for (let offset = 1; offset <= 7; offset += 1) {
    const nextDay = (today + offset) % 7;
    if (openDays.includes(nextDay)) {
      const hourLabel = is24h ? '00:00' : formatHour(earliestOpen);
      if (offset === 1) return `Mở mai · ${hourLabel}`;
      return `Mở ${DAY_SHORT_MAP[nextDay]} · ${hourLabel}`;
    }
  }
  return 'Tạm nghỉ';
}

export function parseTimeToHour(timeStr) {
  const match = String(timeStr || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h + m / 60;
}

const SLOT_INTERVALS = [
  { id: 'sang', ranges: [[5, 10]] },
  { id: 'trua', ranges: [[10, 14]] },
  { id: 'chieu', ranges: [[14, 17]] },
  { id: 'toi', ranges: [[17, 21]] },
  { id: 'dem', ranges: [[21, 24], [0, 5]] },
];

function overlapHours(aStart, aEnd, bStart, bEnd) {
  return Math.max(0, Math.min(aEnd, bEnd) - Math.max(aStart, bStart));
}

/**
 * Căn cứ vào tất cả các cung giờ mở cửa của quán để tự động xếp vào các khung giờ
 * Sáng / Trưa / Chiều / Tối / Đêm (hỗ trợ nhiều ca không liền mạch, qua nửa đêm và 24/24).
 */
export function inferMealSlotsFromRanges(ranges) {
  const valid = (Array.isArray(ranges) ? ranges : []).filter(
    (r) =>
      r &&
      Number.isFinite(r.openHour) &&
      Number.isFinite(r.closeHour) &&
      r.openHour >= 0 &&
      r.openHour <= 24 &&
      r.closeHour >= 0 &&
      r.closeHour <= 24
  );
  if (!valid.length) return ['trua'];

  if (valid.some((r) => Math.abs(r.openHour - r.closeHour) < 0.001)) {
    return ['sang', 'trua', 'chieu', 'toi', 'dem'];
  }

  const openIntervals = [];
  for (const r of valid) {
    if (r.closeHour > r.openHour) {
      openIntervals.push([r.openHour, r.closeHour]);
    } else {
      openIntervals.push([r.openHour, 24], [0, r.closeHour]);
    }
  }

  const matched = [];
  for (const slot of SLOT_INTERVALS) {
    let totalOverlap = 0;
    for (const [os, oe] of openIntervals) {
      for (const [ss, se] of slot.ranges) {
        totalOverlap += overlapHours(os, oe, ss, se);
      }
    }
    if (totalOverlap >= 0.5) matched.push(slot.id);
  }

  if (matched.length) return matched;

  // Fallback nếu mỗi ca mở dưới 30 phút: chọn khung chứa giờ mở cửa của từng ca
  const fallback = [];
  for (const slot of SLOT_INTERVALS) {
    if (valid.some((r) => slot.ranges.some(([ss, se]) => r.openHour >= ss && r.openHour < se))) {
      fallback.push(slot.id);
    }
  }
  return fallback.length ? fallback : ['trua'];
}

export function inferMealSlotsFromHours(openHour, closeHour) {
  return inferMealSlotsFromRanges([{ openHour, closeHour }]);
}

export function formatPriceRange(place) {
  const minK = Math.round(place.priceMin / 1000);
  const maxK = Math.round(place.priceMax / 1000);
  return `${minK}k - ${maxK}k`;
}

export function getReturnRate(place) {
  const s = place.stats || {};
  const total = (s.returnYes || 0) + (s.returnMaybe || 0) + (s.returnNo || 0);
  if (!total) return null;
  return { pct: Math.round(((s.returnYes || 0) / total) * 100), total };
}

export function formatOpenHours(place) {
  const ranges = getPlaceTimeRanges(place);
  if (ranges.some((r) => Math.abs(r.openHour - r.closeHour) < 0.001)) {
    return 'Mở 24/24';
  }
  return ranges.map((r) => `${formatHour(r.openHour)} – ${formatHour(r.closeHour)}`).join(' · ');
}

export function getPlaceReviewSummary(reviews = [], placeId) {
  const list = (reviews || []).filter((r) => r.placeId === placeId);
  const rated = list.filter((r) => Number(r.rating) >= 1 && Number(r.rating) <= 5);
  const avg = rated.length
    ? Math.round((rated.reduce((sum, r) => sum + Number(r.rating), 0) / rated.length) * 10) / 10
    : null;
  return {
    count: list.length,
    ratedCount: rated.length,
    avg,
  };
}

export function getMapsUrl(place) {
  if (place.location?.mapsUrl) {
    return place.location.mapsUrl;
  }
  if (Number.isFinite(place.location?.lat) && Number.isFinite(place.location?.lng)) {
    return `https://www.google.com/maps/search/?api=1&query=${place.location.lat},${place.location.lng}`;
  }
  const q = encodeURIComponent(`${place.name}, ${place.address}, Bắc Ninh`);
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

export function getPlaceFreshStatus(placeId, antiRepeatDays) {
  const last = getLastEatenAt(placeId);
  if (!last) return { key: 'never', label: 'Mới chưa thử' };
  const daysAgo = Math.floor((Date.now() - last) / (24 * 60 * 60 * 1000));
  if (daysAgo < antiRepeatDays) {
    return {
      key: 'recent',
      label: daysAgo === 0 ? 'Vừa ăn hôm nay' : `Ăn ${daysAgo} ngày trước`,
      daysAgo,
    };
  }
  return { key: 'stale', label: `${daysAgo} ngày chưa ghé`, daysAgo };
}

export function filterPlaces(places, filters, antiRepeatDays, customFoodTypes = []) {
  const userLocation = filters.userLocation || null;
  const sortByNearest = Boolean(filters.sortByNearest && userLocation);
  const filtered = places
    .filter((p) => p.status === 'approved')
    .filter((p) => !filters.areaId || filters.areaId === 'all' || p.areaId === filters.areaId)
    .filter((p) => {
      if (!filters.venueType || filters.venueType === 'all') return true;
      return (p.venueType || 'food') === filters.venueType;
    })
    .filter((p) => !filters.slot || filters.slot === 'all' || p.slots.includes(filters.slot))
    .filter((p) => {
      if (!filters.foodTypes || !filters.foodTypes.length) return true;
      const types = p.foodTypes || [];
      return filters.foodTypes.some((ft) => types.includes(ft));
    })
    .filter((p) => !filters.priceTier || filters.priceTier === 'all' || p.priceTier === filters.priceTier)
    .filter((p) => !filters.street || filters.street === 'all' || p.street === filters.street)
    .filter((p) => {
      if (!filters.tags || !filters.tags.length) return true;
      return filters.tags.every((t) => p.tags.includes(t));
    })
    .filter((p) => {
      if (!filters.onlyOpen) return true;
      return isPlaceOpenNow(p);
    })
    .filter((p) => {
      const df = filters.deliveryFilter || 'all';
      if (df === 'all') return true;
      const mode = normalizeDeliveryMode(p.deliveryMode);
      if (df === 'dine_in') return mode !== 'delivery_only';
      if (df === 'has_delivery') return mode === 'both' || mode === 'delivery_only';
      if (df === 'delivery_only') return mode === 'delivery_only';
      return true;
    })
    .filter((p) => {
      if (!filters.freshMode) return true;
      return !hasEatenRecently(p.id, antiRepeatDays);
    })
    .filter((p) => {
      if (!filters.search) return true;
      const q = filters.search.trim().toLowerCase();
      const typeLabels = (p.foodTypes || []).map((ft) => getFoodTypeLabel(ft, customFoodTypes).toLowerCase()).join(' ');
      return (
        p.name.toLowerCase().includes(q) ||
        (p.address || '').toLowerCase().includes(q) ||
        p.street.toLowerCase().includes(q) ||
        p.cuisine.toLowerCase().includes(q) ||
        typeLabels.includes(q) ||
        p.reason.toLowerCase().includes(q)
      );
    });

  const distanceCache = new Map();
  if (userLocation) {
    for (const p of filtered) {
      distanceCache.set(p.id, getPlaceDistanceKm(p, userLocation));
    }
  }

  return filtered.sort((a, b) => {
    const aNever = getLastEatenAt(a.id) ? 1 : 0;
    const bNever = getLastEatenAt(b.id) ? 1 : 0;
    if (filters.freshMode && aNever !== bNever) return aNever - bNever;

    if (sortByNearest) {
      const aDist = distanceCache.get(a.id);
      const bDist = distanceCache.get(b.id);
      const aHas = aDist !== null && aDist !== undefined;
      const bHas = bDist !== null && bDist !== undefined;
      if (aHas && bHas && aDist !== bDist) return aDist - bDist;
      if (aHas !== bHas) return aHas ? -1 : 1;
    }

    const aRate = getReturnRate(a)?.pct || 0;
    const bRate = getReturnRate(b)?.pct || 0;
    if (bRate !== aRate) return bRate - aRate;

    if (userLocation) {
      const aDist = distanceCache.get(a.id);
      const bDist = distanceCache.get(b.id);
      const aHas = aDist !== null && aDist !== undefined;
      const bHas = bDist !== null && bDist !== undefined;
      if (aHas && bHas && aDist !== bDist) return aDist - bDist;
      if (aHas !== bHas) return aHas ? -1 : 1;
    }
    return 0;
  });
}
