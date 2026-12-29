import { getFoodTypeLabel } from '../config.js';
import { hasEatenRecently, getLastEatenAt } from '../services/store.js';
import { getPlaceDistanceKm } from './location.js';

export const MAX_OPEN_HOURS_RANGES = 6;

function isHourInRange(h, openHour, closeHour) {
  if (Math.abs(openHour - closeHour) < 0.001) return true; // Mở cả ngày 24/24
  if (closeHour > openHour) {
    return h >= openHour && h <= closeHour;
  }
  return h >= openHour || h <= closeHour;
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
  const h = date.getHours() + date.getMinutes() / 60;
  return getPlaceTimeRanges(place).some((r) => isHourInRange(h, r.openHour, r.closeHour));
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
  if (ranges.some((r) => Math.abs(r.openHour - r.closeHour) < 0.001)) {
    return 'Mở 24/24';
  }
  const h = date.getHours() + date.getMinutes() / 60;
  let bestOpen = ranges[0].openHour;
  let bestWait = Infinity;
  for (const r of ranges) {
    let wait = r.openHour - h;
    if (wait < 0) wait += 24;
    if (wait < bestWait) {
      bestWait = wait;
      bestOpen = r.openHour;
    }
  }
  return `Mở ${formatHour(bestOpen)}`;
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
