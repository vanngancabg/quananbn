/**
 * Cấu hình động của ứng dụng "Ăn gì hôm nay".
 * Admin có thể chỉnh sửa trực tiếp các giá trị này trong mục Quản trị
 * để thay đổi hành vi sản phẩm mà không cần sửa code.
 */
export const ALL_AREAS_ID = 'all';

export const DEFAULT_CONFIG = {
  appName: 'Ăn gì hôm nay',
  defaultAreaId: ALL_AREAS_ID,
  antiRepeatDaysDefault: 7,
  antiRepeatDaysVip: 14,
  wheelMaxRerolls: 2,
  featureFlags: {
    freeLaunchMode: true, // Giai đoạn đầu: mở miễn phí toàn bộ tính năng VIP & Chủ quán
    coupleMatch: true,
    swipeMode: true,
    ownerPortal: true,
    communitySubmissions: true,
    vipAutoQrPreview: true,
  },
  vipPlans: [
    {
      id: 'vip-1m',
      label: '1 tháng',
      price: 29000,
      days: 30,
      note: 'Bằng một ly cà phê',
    },
    {
      id: 'vip-6m',
      label: '6 tháng',
      price: 149000,
      days: 180,
      note: 'Tiết kiệm 14%',
      popular: true,
    },
    {
      id: 'vip-1y',
      label: '1 năm',
      price: 269000,
      days: 365,
      note: 'Tiết kiệm 23%',
    },
  ],
  ownerPlans: [
    {
      id: 'owner-1m',
      label: '1 tháng',
      price: 29000,
      days: 30,
      note: 'Như gói VIP cá nhân',
    },
    {
      id: 'owner-6m',
      label: '6 tháng',
      price: 149000,
      days: 180,
      note: 'Gắn voucher & thống kê',
    },
  ],
  vietQr: {
    bankName: '',
    accountNo: '',
    accountHolder: 'AN GI HOM NAY',
    note: 'Chưa bật thu phí trong giai đoạn mở rộng cộng đồng.',
  },
  legalOwner: 'Bacninh.food',
  contact: {
    zaloUrl: 'https://zalo.me/0936559126',
  },
};

/**
 * Cấu trúc địa bàn 3 tầng: Tỉnh/Thành -> Phường/Xã -> Tuyến phố.
 * Sau này mở rộng địa bàn mới chỉ cần bổ sung thêm phần tử vào đây.
 */
export const AREAS = [
  {
    id: 'bg-ward-bac-giang',
    province: 'Bắc Ninh',
    ward: 'Phường Bắc Giang',
    status: 'active',
    streets: [
      'Hùng Vương',
      'Lê Lợi',
      'Nguyễn Văn Cừ',
      'Hoàng Văn Thụ',
      'Ngô Gia Tự',
      'Trần Phú',
      'Xương Giang',
      'Nguyễn Thị Lưu',
      'Á Lữ',
      'Tiền Giang',
    ],
  },
  {
    id: 'bn-ward-vo-cuong',
    province: 'Bắc Ninh',
    ward: 'Phường Võ Cường',
    status: 'coming_soon',
    streets: [],
  },
  {
    id: 'bn-ward-ninh-xa',
    province: 'Bắc Ninh',
    ward: 'Phường Ninh Xá',
    status: 'coming_soon',
    streets: [],
  },
  {
    id: 'bg-ward-da-mai',
    province: 'Bắc Ninh',
    ward: 'Phường Đa Mai',
    status: 'coming_soon',
    streets: [],
  },
];

export const VENUE_TYPES = [
  { id: 'food', label: 'Quán ăn', desc: 'Cơm, bún, phở, lẩu, nướng, ăn vặt...' },
  { id: 'drink', label: 'Quán nước', desc: 'Cà phê, trà sữa, nước ép, sinh tố, trà chanh...' },
];

export const MEAL_SLOTS = [
  { id: 'sang', label: 'Sáng', hours: [5, 10], desc: 'Khởi đầu ngày mới nhanh gọn hoặc thong thả' },
  { id: 'trua', label: 'Trưa', hours: [10, 14], desc: 'Bữa trưa chắc bụng hoặc giải khát mát mẻ' },
  { id: 'chieu', label: 'Chiều', hours: [14, 17], desc: 'Xế chiều ăn nhẹ, trà chiều hoặc gặp gỡ bạn bè' },
  { id: 'toi', label: 'Tối', hours: [17, 21], desc: 'Ấm cúng buổi tối cùng vợ/chồng, gia đình hay bạn bè' },
  { id: 'dem', label: 'Đêm', hours: [21, 5], desc: 'Ăn đêm, quán khuya ấm bụng hoặc ngồi chill muộn' },
];

export const PARKING_OPTIONS = [
  { id: 'xe-may-truoc-quan', label: 'Xe máy để trước quán', hasCar: false },
  { id: 'xe-may-rong-trong', label: 'Xe máy rộng, có người trông', hasCar: false },
  { id: 'o-to-ven-duong', label: 'Đỗ ô tô ven đường gần quán', hasCar: true },
  { id: 'bai-o-to-rieng', label: 'Có bãi đỗ ô tô riêng / rộng', hasCar: true },
  { id: 'hoi-chat', label: 'Chỗ để hơi chật (nên đi xe máy)', hasCar: false },
];

export const FOOD_TYPES = [
  // Loại món cho Quán ăn
  { id: 'bo', label: 'Thịt bò', venueType: 'food' },
  { id: 'ga', label: 'Thịt gà', venueType: 'food' },
  { id: 'vit', label: 'Thịt vịt / Ngan', venueType: 'food' },
  { id: 'lon', label: 'Thịt lợn', venueType: 'food' },
  { id: 'ca-hai-san', label: 'Cá / Hải sản', venueType: 'food' },
  { id: 'banh-xoi', label: 'Bánh / Xôi', venueType: 'food' },
  { id: 'an-vat-mon', label: 'Ăn vặt / Đồ chiên', venueType: 'food' },
  { id: 'chay', label: 'Đồ chay / Nhẹ bụng', venueType: 'food' },
  // Loại đồ uống cho Quán nước
  { id: 'ca-phe', label: 'Cà phê', venueType: 'drink' },
  { id: 'tra-sua', label: 'Trà / Trà sữa', venueType: 'drink' },
  { id: 'nuoc-ep', label: 'Nước ép / Sinh tố', venueType: 'drink' },
  { id: 'tra-chanh', label: 'Trà chanh / Vỉa hè', venueType: 'drink' },
  { id: 'che-ngot', label: 'Chè / Tào phớ / Sữa chua', venueType: 'drink' },
];

export function humanizeFoodTypeId(id) {
  const s = String(id || '').trim();
  const match = /^custom-([a-z0-9-]+)-[a-z0-9]{4}$/i.exec(s);
  if (!match) return s;
  const words = match[1].replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
  if (!words) return 'Món khác';
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function getFoodTypeLabel(id, customFoodTypes = []) {
  return (
    FOOD_TYPES.find((f) => f.id === id)?.label ||
    customFoodTypes.find((f) => f.id === id)?.label ||
    humanizeFoodTypeId(id)
  );
}

export function getVenueTypeLabel(id) {
  return VENUE_TYPES.find((v) => v.id === id)?.label || 'Quán ăn';
}

export const DELIVERY_ONLY_PARKING_LABEL = 'Không bán tại quán (chỉ ship)';

export const DELIVERY_MODES = [
  {
    id: 'none',
    label: 'Không ship',
    shortLabel: '',
    detailLabel: 'Chỉ ăn tại quán (không ship)',
    desc: 'Khách tới ăn / mua trực tiếp',
  },
  {
    id: 'both',
    label: 'Có nhận ship',
    shortLabel: 'Có ship',
    detailLabel: 'Ăn tại quán & có nhận ship',
    desc: 'Vừa ngồi lại vừa giao hàng',
  },
  {
    id: 'delivery_only',
    label: 'Chỉ bán ship',
    shortLabel: 'Chỉ bán ship',
    detailLabel: 'Chỉ bán ship (không có chỗ ngồi)',
    desc: 'Bán online, không bán tại quán',
  },
];

export const DELIVERY_FILTERS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'dine_in', label: 'Ăn tại quán' },
  { id: 'has_delivery', label: 'Có ship' },
  { id: 'delivery_only', label: 'Chỉ bán ship' },
];

export function normalizeDeliveryMode(mode) {
  if (mode === 'both' || mode === 'delivery_only') return mode;
  return 'none';
}

export function getDeliveryModeMeta(mode) {
  const id = normalizeDeliveryMode(mode);
  return DELIVERY_MODES.find((m) => m.id === id) || DELIVERY_MODES[0];
}

export function getDeliveryModeLabel(mode) {
  return getDeliveryModeMeta(mode).label;
}

export const QUICK_TAGS = [
  { id: 'do-nuoc', label: 'Đồ nước nóng', venueType: 'food' },
  { id: 'do-kho', label: 'Đồ khô / Cơm', venueType: 'food' },
  { id: 'an-nhanh', label: 'Phục vụ nhanh' },
  { id: 'do-o-to', label: 'Đỗ ô tô được', vip: false },
  { id: 'dieu-hoa', label: 'Có điều hòa', vip: true },
  { id: 'yen-tinh', label: 'Không gian yên tĩnh', vip: true },
  { id: 'cho-tre-nho', label: 'Hợp trẻ nhỏ', vip: true },
  { id: 'gia-re', label: 'Bình dân (< 45k)' },
  { id: 'gan-nha', label: 'Gần trung tâm (< 1.5km)' },
];

export const PRICE_TIERS = [
  { id: 'all', label: 'Mọi mức giá' },
  { id: 'low', label: 'Bình dân (≤ 40k)' },
  { id: 'mid', label: 'Vừa túi (40k - 100k)' },
  { id: 'high', label: 'Thoải mái (> 100k)' },
];

export const ROLE_DEFS = {
  guest: {
    id: 'guest',
    label: 'Khách',
    badgeClass: '',
    desc: 'Vào lọc & quay ngay, không cần đăng nhập',
  },
  member: {
    id: 'member',
    label: 'TK Thường',
    badgeClass: '',
    desc: 'Lưu quán, đánh dấu đã ăn, gửi quán chờ duyệt',
  },
  trusted: {
    id: 'trusted',
    label: 'Thổ địa',
    badgeClass: 'role-trusted',
    desc: 'TK uy tín do Admin chọn, đăng quán thẳng',
  },
  vip: {
    id: 'vip',
    label: 'VIP',
    badgeClass: 'role-vip',
    desc: 'Chống ngán sâu, bộ lọc VIP, cặp đôi, voucher',
  },
  owner: {
    id: 'owner',
    label: 'Chủ quán',
    badgeClass: 'role-owner',
    desc: 'Miễn phí đăng tin + gói nâng cấp như VIP',
  },
  admin: {
    id: 'admin',
    label: 'Admin',
    badgeClass: 'role-admin',
    desc: 'Duyệt bài, chọn TK uy tín, cấu hình động',
  },
};

export function detectCurrentMealSlot(date = new Date()) {
  const h = date.getHours();
  if (h >= 5 && h < 10) return 'sang';
  if (h >= 10 && h < 14) return 'trua';
  if (h >= 14 && h < 17) return 'chieu';
  if (h >= 17 && h < 21) return 'toi';
  return 'dem';
}

export function formatVND(amount) {
  return new Intl.NumberFormat('vi-VN').format(amount) + 'đ';
}
