# Ăn gì hôm nay

Web app chọn quán ăn nhanh, trực quan và **chống ngán / đổi gió** cho cộng đồng địa phương — khởi động tại **phường Bắc Giang**, sẵn sàng mở rộng sang các địa bàn khác.

## Tính năng chính đã có trong bản web

* **Tự nhận 5 khung giờ hiện tại:** Sáng (5h–10h) · Trưa (10h–14h) · Chiều (14h–17h) · Tối (17h–21h) · Đêm (21h–5h), tách rõ **Quán ăn** và **Quán nước**.
* **4 cách chọn quán trực quan:**
  * **Gợi ý & Lọc nhanh** (chạm thẻ tiêu chí, nút gạt **Chế độ Đổi gió** tự ẩn quán vừa ăn)
  * **Quay may mắn** (vòng quay chỉ lấy quán đang hợp điều kiện lọc)
  * **Vuốt thẻ** (vuốt trái bỏ qua, đánh dấu đã ăn, vuốt phải chốt đi)
  * **Chế độ Cặp đôi** (hai vợ chồng cùng chọn kín rồi báo quán trùng ý)
* **Khám phá & Đóng góp cộng đồng:** Tìm theo tên/tuyến phố, đánh giá thực dụng 3 câu, báo sai thông tin, đề xuất mở rộng khu vực mới.
* **6 vai trò trải nghiệm đầy đủ:** Khách · TK Thường · Thổ địa (TK uy tín do Admin chọn) · VIP · Chủ quán (miễn phí đăng tin + gói nâng cấp như VIP) · Admin.
* **Kiến trúc mô-đun & cấu hình động:** Chỉnh ngày chống ngán, giá gói VIP/Chủ quán, bật/tắt tính năng, xuất/nhập bản sao lưu JSON (dễ lưu trữ trên Google Drive).

## Cấu trúc thư mục

```text
├── index.html                  # Khung ứng dụng chính (PWA mobile-first)
├── manifest.json               # Cấu hình thêm vào màn hình chính điện thoại
├── css/
│   ├── tokens.css              # Design tokens (màu sắc, font, spacing)
│   ├── base.css                # Layout, topbar, bottom nav, nút, modal, toast
│   └── components.css          # Thẻ quán, lọc, vòng quay, vuốt thẻ, VIP, admin
├── js/
│   ├── config.js               # Cấu hình động, địa bàn 3 tầng, 5 khung giờ, gói VIP
│   ├── data/seed-places.js     # Dữ liệu mẫu phường Bắc Giang
│   ├── services/store.js       # Lớp lưu trữ (localStorage hiện tại, dễ nối Firestore/API)
│   ├── modules/                # picker, wheel, swipe, couple
│   └── app.js                  # Điều phối giao diện & các màn hình
└── assets/                     # Ảnh món ăn & icon ứng dụng
```

## Lộ trình tiếp theo

1. **Giai đoạn 1:** Thay dữ liệu mẫu bằng quán thật tại phường Bắc Giang & kết nối đăng nhập / cơ sở dữ liệu dùng chung (Firebase / Supabase hoặc Google Cloud).
2. **Giai đoạn 2:** Tích hợp webhook **VietQR tự động (PayOS / SePay)** để tự kích hoạt VIP và phòng chọn Cặp đôi online theo thời gian thực.
3. **Giai đoạn 3:** Hoàn thiện cổng **Chủ quán** chính chủ, voucher cho VIP và mở rộng sang các phường/địa bàn mới.