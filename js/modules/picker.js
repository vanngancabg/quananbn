import { getFoodTypeLabel } from '../config.js';
import { hasEatenRecently, getLastEatenAt } from '../services/store.js';

export function isPlaceOpenNow(place, date = new Date()) {
  const h = date.getHours() + date.getMinutes() / 60;
  if (place.closeHour >= place.openHour) {
    return h >= place.openHour && h <= place.closeHour;
  }
  return h >= place.openHour || h <= place.closeHour;
}

export function formatHour(hourNum) {
  const h = Math.floor(hourNum);
  const m = Math.round((hourNum - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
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
