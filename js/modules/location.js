/**
 * Mô-đun gắn & kiểm tra vị trí quán trên Google Maps (không cần API key trả phí).
 * Hỗ trợ:
 *  - Link Google Maps (maps.app.goo.gl, goo.gl/maps, google.com/maps, maps.google.com)
 *  - Tọa độ trực tiếp dạng "21.2731, 106.1946"
 *  - Lấy vị trí hiện tại bằng GPS của điện thoại
 */
const MAPS_HOST_RE = /^(?:[a-z0-9-]+\.)?(google\.com(\.vn)?|maps\.app\.goo\.gl|goo\.gl)$/i;
const COORD_PAIR_RE = /^(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/;

function isValidLatLng(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function extractCoordsFromMapsUrl(url) {
  if (!url) return null;
  // Pattern 1: !3dLAT!4dLNG (ghim quán chính xác trong Google Maps URL)
  const pinMatch = url.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (pinMatch) {
    const lat = Number(pinMatch[1]);
    const lng = Number(pinMatch[2]);
    if (isValidLatLng(lat, lng)) return { lat, lng };
  }
  // Pattern 2: @LAT,LNG
  const atMatch = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (isValidLatLng(lat, lng)) return { lat, lng };
  }
  // Pattern 3: ?q=LAT,LNG or &query=LAT,LNG
  const qMatch = url.match(/[?&](?:q|query|ll)=(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (qMatch) {
    const lat = Number(qMatch[1]);
    const lng = Number(qMatch[2]);
    if (isValidLatLng(lat, lng)) return { lat, lng };
  }
  return null;
}

export function parseGoogleMapsInput(raw) {
  const input = String(raw || '').trim();
  if (!input) {
    return { valid: false, error: 'Bạn cần gắn link Google Maps hoặc lấy tọa độ GPS của quán.' };
  }

  // Trường hợp nhập thẳng tọa độ "lat, lng"
  const pair = input.match(COORD_PAIR_RE);
  if (pair) {
    const lat = Number(pair[1]);
    const lng = Number(pair[2]);
    if (isValidLatLng(lat, lng)) {
      return {
        valid: true,
        location: {
          mapsUrl: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
          lat: Number(lat.toFixed(6)),
          lng: Number(lng.toFixed(6)),
          source: 'coords',
        },
      };
    }
    return { valid: false, error: 'Tọa độ không hợp lệ. Ví dụ đúng: 21.2731, 106.1946' };
  }

  // Trường hợp dán link Google Maps
  let parsedUrl;
  try {
    parsedUrl = new URL(input.startsWith('http') ? input : `https://${input}`);
  } catch {
    return { valid: false, error: 'Link không hợp lệ. Hãy dán link chia sẻ từ Google Maps hoặc bấm nút GPS.' };
  }

  if (!MAPS_HOST_RE.test(parsedUrl.hostname)) {
    return { valid: false, error: 'Vui lòng dán đúng link từ Google Maps (maps.app.goo.gl hoặc google.com/maps).' };
  }

  if (/^google\.com(\.vn)?$/i.test(parsedUrl.hostname) && !parsedUrl.pathname.startsWith('/maps')) {
    return { valid: false, error: 'Link Google cần là đường dẫn bản đồ (/maps/...).' };
  }

  if (/^goo\.gl$/i.test(parsedUrl.hostname) && !parsedUrl.pathname.startsWith('/maps')) {
    return { valid: false, error: 'Link rút gọn cần là link Google Maps (goo.gl/maps/...).' };
  }

  const coords = extractCoordsFromMapsUrl(parsedUrl.href);
  return {
    valid: true,
    location: {
      mapsUrl: parsedUrl.href,
      lat: coords ? Number(coords.lat.toFixed(6)) : null,
      lng: coords ? Number(coords.lng.toFixed(6)) : null,
      source: 'link',
    },
  };
}

export function buildMapsExploreUrl(wardName = 'Phường Bắc Giang, Bắc Ninh') {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(wardName)}`;
}

export function getCurrentGpsPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Trình duyệt này không hỗ trợ lấy vị trí GPS. Bạn hãy dán link Google Maps nhé.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        resolve({
          mapsUrl: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
          lat,
          lng,
          source: 'gps',
        });
      },
      (err) => {
        if (err.code === 1) {
          reject(new Error('Bạn chưa cấp quyền vị trí. Hãy cho phép GPS hoặc mở Google Maps để copy link.'));
        } else {
          reject(new Error('Không lấy được GPS lúc này. Bạn hãy dán link Google Maps thay thế nhé.'));
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  });
}
