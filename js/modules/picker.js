import { getFoodTypeLabel } from '../config.js';
import { hasEatenRecently, getLastEatenAt } from '../services/store.js';

export function isPlaceOpenNow(place, date = new Date()) {
  if (place.openHour === place.closeHour) return true; // Mở cả ngày 24/24
  const h = date.getHours() + date.getMinutes() / 60;
  if (place.closeHour > place.openHour) {
    return h >= place.openHour && h <= place.closeHour;
  }
  return h >= place.openHour || h <= place.closeHour;
}

export function formatHour(hourNum) {
  const totalMins = Math.round(((Number(hourNum) || 0) % 24 + 24) % 24 * 60) % (24 * 60);
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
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
 * Căn cứ vào giờ mở cửa và giờ đóng cửa của quán để tự động xếp vào các khung giờ
 * Sáng / Trưa / Chiều / Tối / Đêm (hỗ trợ mở qua nửa đêm và mở 24/24).
 */
export function inferMealSlotsFromHours(openHour, closeHour) {
  if (!Number.isFinite(openHour) || !Number.isFinite(closeHour)) return ['trua'];
  if (Math.abs(openHour - closeHour) < 0.001) {
    return ['sang', 'trua', 'chieu', 'toi', 'dem'];
  }
  const openRanges = closeHour > openHour
    ? [[openHour, closeHour]]
    : [[openHour, 24], [0, closeHour]];

  const matched = [];
  for (const slot of SLOT_INTERVALS) {
    let totalOverlap = 0;
    for (const [os, oe] of openRanges) {
      for (const [ss, se] of slot.ranges) {
        totalOverlap += overlapHours(os, oe, ss, se);
      }
    }
    if (totalOverlap >= 0.5) matched.push(slot.id);
  }

  if (matched.length) return matched;

  // Fallback nếu quán mở dưới 30 phút: chọn khung chứa giờ mở cửa
  for (const slot of SLOT_INTERVALS) {
    if (slot.ranges.some(([ss, se]) => openHour >= ss && openHour < se)) {
      return [slot.id];
    }
  }
  return ['trua'];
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
  if (Math.abs((Number(place.openHour) || 0) - (Number(place.closeHour) || 0)) < 0.001) {
    return 'Mở 24/24';
  }
  return `${formatHour(place.openHour)} – ${formatHour(place.closeHour)}`;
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
  return places
    .filter((p) => p.status === 'approved')
    .filter((p) => !filters.areaId || p.areaId === filters.areaId)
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
    })
    .sort((a, b) => {
      const aNever = getLastEatenAt(a.id) ? 1 : 0;
      const bNever = getLastEatenAt(b.id) ? 1 : 0;
      if (filters.freshMode && aNever !== bNever) return aNever - bNever;
      const aRate = getReturnRate(a)?.pct || 0;
      const bRate = getReturnRate(b)?.pct || 0;
      if (bRate !== aRate) return bRate - aRate;
      return a.distanceKm - b.distanceKm;
    });
}
