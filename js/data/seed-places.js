/**
 * Dữ liệu quán mẫu tại phường Bắc Giang (Quán ăn / Quán nước, 5 khung giờ Sáng / Trưa / Chiều / Tối / Đêm).
 * Chủ web & cộng đồng (Thổ địa / Admin) có thể sửa, xóa hoặc thêm quán thật trực tiếp trên web.
 */
export const SEED_PLACES = [
  {
    "id": "p-sang-1",
    "name": "Phở Bò Gia Truyền Hùng Vương",
    "areaId": "bg-ward-bac-giang",
    "street": "Hùng Vương",
    "address": "Đường Hùng Vương, phường Bắc Giang",
    "slots": [
      "sang"
    ],
    "foodTypes": [
      "bo"
    ],
    "cuisine": "Phở bò",
    "priceMin": 35000,
    "priceMax": 55000,
    "priceTier": "low",
    "distanceKm": 0.7,
    "openHour": 5.5,
    "closeHour": 10.5,
    "tags": [
      "do-nuoc",
      "an-nhanh",
      "do-o-to",
      "gia-re",
      "gan-nha"
    ],
    "image": "./assets/pho-sang.jpg",
    "reason": "Nước dùng trong, ít béo, hợp ăn sáng nhanh trước giờ đi làm",
    "parking": "Đỗ ô tô ven đường rộng",
    "verified": true,
    "status": "approved",
    "submittedBy": "Thổ địa Bắc Giang",
    "isSample": true,
    "stats": {
      "views": 142,
      "goClicks": 46,
      "returnYes": 19,
      "returnMaybe": 3,
      "returnNo": 1
    },
    "voucher": "Giảm 5k/bát cho hội viên VIP trước 7h30",
    "venueType": "food"
  },
  {
    "id": "p-sang-7",
    "name": "Phở Gà Ta & Miến Gà Lê Lợi",
    "areaId": "bg-ward-bac-giang",
    "street": "Lê Lợi",
    "address": "Đường Lê Lợi, phường Bắc Giang",
    "slots": [
      "sang",
      "trua"
    ],
    "foodTypes": [
      "ga"
    ],
    "cuisine": "Phở gà / Miến gà",
    "priceMin": 35000,
    "priceMax": 50000,
    "priceTier": "low",
    "distanceKm": 0.9,
    "openHour": 6,
    "closeHour": 13.5,
    "tags": [
      "do-nuoc",
      "an-nhanh",
      "gia-re",
      "gan-nha",
      "cho-tre-nho"
    ],
    "image": "./assets/pho-sang.jpg",
    "reason": "Thịt gà ta dai ngọt, nước dùng thơm gừng hành, dễ ăn buổi sáng",
    "parking": "Xe máy để ngay trước quán",
    "verified": true,
    "status": "approved",
    "submittedBy": "Thổ địa Bắc Giang",
    "isSample": true,
    "stats": {
      "views": 114,
      "goClicks": 39,
      "returnYes": 17,
      "returnMaybe": 2,
      "returnNo": 0
    },
    "voucher": "",
    "venueType": "food"
  },
  {
    "id": "p-sang-8",
    "name": "Bún Ngan Chặt Sáng Nguyễn Thị Lưu",
    "areaId": "bg-ward-bac-giang",
    "street": "Nguyễn Thị Lưu",
    "address": "Đường Nguyễn Thị Lưu, phường Bắc Giang",
    "slots": [
      "sang",
      "trua"
    ],
    "foodTypes": [
      "vit"
    ],
    "cuisine": "Bún ngan",
    "priceMin": 35000,
    "priceMax": 55000,
    "priceTier": "low",
    "distanceKm": 1,
    "openHour": 6,
    "closeHour": 13.5,
    "tags": [
      "do-nuoc",
      "an-nhanh",
      "gia-re",
      "gan-nha"
    ],
    "image": "./assets/pho-sang.jpg",
    "reason": "Ngan luộc mềm ngọt, măng cay tự ngâm, nước chấm vừa miệng",
    "parking": "Xe máy thoải mái",
    "verified": false,
    "status": "approved",
    "submittedBy": "Thành viên cộng đồng",
    "isSample": true,
    "stats": {
      "views": 92,
      "goClicks": 30,
      "returnYes": 13,
      "returnMaybe": 2,
      "returnNo": 0
    },
    "voucher": "",
    "venueType": "food"
  },
  {
    "id": "p-sang-2",
    "name": "Bún Cá Rô Đồng Cô Lan",
    "areaId": "bg-ward-bac-giang",
    "street": "Lê Lợi",
    "address": "Đường Lê Lợi, phường Bắc Giang",
    "slots": [
      "sang",
      "trua"
    ],
    "foodTypes": [
      "ca-hai-san"
    ],
    "cuisine": "Bún cá",
    "priceMin": 30000,
    "priceMax": 45000,
    "priceTier": "low",
    "distanceKm": 1.1,
    "openHour": 6,
    "closeHour": 13.5,
    "tags": [
      "do-nuoc",
      "an-nhanh",
      "gia-re",
      "gan-nha"
    ],
    "image": "./assets/pho-sang.jpg",
    "reason": "Cá chiên giòn nóng, rau theo mùa tươi, hợp sáng mát trời",
    "parking": "Xe máy để ngay trước quán",
    "verified": true,
    "status": "approved",
    "submittedBy": "Admin",
    "isSample": true,
    "stats": {
      "views": 98,
      "goClicks": 31,
      "returnYes": 14,
      "returnMaybe": 4,
      "returnNo": 0
    },
    "voucher": "",
    "venueType": "food"
  },
  {
    "id": "p-sang-3",
    "name": "Bánh Mì Chảo & Xôi Mặn Hoàng Văn Thụ",
    "areaId": "bg-ward-bac-giang",
    "street": "Hoàng Văn Thụ",
    "address": "Đường Hoàng Văn Thụ, phường Bắc Giang",
    "slots": [
      "sang"
    ],
    "foodTypes": [
      "banh-xoi",
      "bo",
      "lon"
    ],
    "cuisine": "Bánh mì / Xôi",
    "priceMin": 25000,
    "priceMax": 45000,
    "priceTier": "low",
    "distanceKm": 1.3,
    "openHour": 6,
    "closeHour": 10,
    "tags": [
      "do-kho",
      "an-nhanh",
      "gia-re",
      "gan-nha",
      "cho-tre-nho"
    ],
    "image": "./assets/an-vat.jpg",
    "reason": "Chảo nóng giòn có xíu mại, bò né nhẹ, đổi vị sáng khi chán bún phở",
    "parking": "Xe máy thuận tiện",
    "verified": false,
    "status": "approved",
    "submittedBy": "Thành viên cộng đồng",
    "isSample": true,
    "stats": {
      "views": 76,
      "goClicks": 22,
      "returnYes": 9,
      "returnMaybe": 2,
      "returnNo": 1
    },
    "voucher": "",
    "venueType": "food"
  },
  {
    "id": "p-sang-4",
    "name": "Bún Riêu Bề Bề Nguyễn Văn Cừ",
    "areaId": "bg-ward-bac-giang",
    "street": "Nguyễn Văn Cừ",
    "address": "Đường Nguyễn Văn Cừ, phường Bắc Giang",
    "slots": [
      "sang",
      "trua"
    ],
    "foodTypes": [
      "ca-hai-san",
      "bo"
    ],
    "cuisine": "Bún riêu",
    "priceMin": 35000,
    "priceMax": 55000,
    "priceTier": "low",
    "distanceKm": 1.6,
    "openHour": 6,
    "closeHour": 14,
    "tags": [
      "do-nuoc",
      "do-o-to",
      "dieu-hoa"
    ],
    "image": "./assets/pho-sang.jpg",
    "reason": "Có thêm lựa chọn bún riêu bò, phòng điều hòa sạch sẽ ngồi cuối tuần rất thích",
    "parking": "Có chỗ đỗ ô tô phía đối diện",
    "verified": true,
    "status": "approved",
    "submittedBy": "Thổ địa Bắc Giang",
    "isSample": true,
    "stats": {
      "views": 118,
      "goClicks": 38,
      "returnYes": 16,
      "returnMaybe": 3,
      "returnNo": 0
    },
    "voucher": "Tặng 1 trà đá miễn phí cho nhóm 2 người VIP",
    "venueType": "food"
  },
  {
    "id": "p-sang-5",
    "name": "Miến Lươn & Cháo Dinh Dưỡng Ngô Gia Tự",
    "areaId": "bg-ward-bac-giang",
    "street": "Ngô Gia Tự",
    "address": "Đường Ngô Gia Tự, phường Bắc Giang",
    "slots": [
      "sang"
    ],
    "foodTypes": [
      "ca-hai-san",
      "chay"
    ],
    "cuisine": "Miến / Cháo",
    "priceMin": 30000,
    "priceMax": 50000,
    "priceTier": "low",
    "distanceKm": 0.9,
    "openHour": 6,
    "closeHour": 10.5,
    "tags": [
      "do-nuoc",
      "an-nhanh",
      "yen-tinh",
      "cho-tre-nho",
      "gan-nha",
      "gia-re"
    ],
    "image": "./assets/pho-sang.jpg",
    "reason": "Món ấm bụng dễ ăn, hợp cả vợ chồng và bé nhỏ",
    "parking": "Xe máy thoải mái",
    "verified": false,
    "status": "approved",
    "submittedBy": "Thành viên cộng đồng",
    "isSample": true,
    "stats": {
      "views": 63,
      "goClicks": 19,
      "returnYes": 8,
      "returnMaybe": 2,
      "returnNo": 0
    },
    "voucher": "",
    "venueType": "food"
  },
  {
    "id": "p-sang-6",
    "name": "Bánh Cuốn Nóng Trần Phú",
    "areaId": "bg-ward-bac-giang",
    "street": "Trần Phú",
    "address": "Đường Trần Phú, phường Bắc Giang",
    "slots": [
      "sang"
    ],
    "foodTypes": [
      "banh-xoi",
      "lon"
    ],
    "cuisine": "Bánh cuốn",
    "priceMin": 25000,
    "priceMax": 40000,
    "priceTier": "low",
    "distanceKm": 1,
    "openHour": 5.5,
    "closeHour": 9.5,
    "tags": [
      "do-kho",
      "an-nhanh",
      "gia-re",
      "gan-nha"
    ],
    "image": "./assets/an-vat.jpg",
    "reason": "Tráng tay tại chỗ, chả quế thơm, đi sớm không phải chờ lâu",
    "parking": "Xe máy gọn gàng",
    "verified": true,
    "status": "approved",
    "submittedBy": "Thổ địa Bắc Giang",
    "isSample": true,
    "stats": {
      "views": 88,
      "goClicks": 29,
      "returnYes": 12,
      "returnMaybe": 2,
      "returnNo": 0
    },
    "voucher": "",
    "venueType": "food"
  },
  {
    "id": "p-trua-6",
    "name": "Bún Bò Huế & Phở Bò Tái Lăn Hùng Vương",
    "areaId": "bg-ward-bac-giang",
    "street": "Hùng Vương",
    "address": "Đường Hùng Vương, phường Bắc Giang",
    "slots": [
      "sang",
      "trua",
      "chieu",
      "toi"
    ],
    "foodTypes": [
      "bo"
    ],
    "cuisine": "Bún bò / Phở bò",
    "priceMin": 40000,
    "priceMax": 65000,
    "priceTier": "mid",
    "distanceKm": 0.8,
    "openHour": 6.5,
    "closeHour": 21.5,
    "tags": [
      "do-nuoc",
      "an-nhanh",
      "dieu-hoa",
      "do-o-to",
      "gan-nha"
    ],
    "image": "./assets/pho-sang.jpg",
    "reason": "Nước dùng bò hầm đậm đà, tái lăn thơm tỏi, ăn sáng hay trưa đều ngon",
    "parking": "Đỗ ô tô ven đường thuận tiện",
    "verified": true,
    "status": "approved",
    "submittedBy": "Admin",
    "isSample": true,
    "stats": {
      "views": 158,
      "goClicks": 54,
      "returnYes": 24,
      "returnMaybe": 3,
      "returnNo": 0
    },
    "voucher": "Tặng quẩy nóng miễn phí cho VIP",
    "venueType": "food"
  },
  {
    "id": "p-trua-7",
    "name": "Cơm Gà Xối Mỡ & Gà Luộc Hoàng Văn Thụ",
    "areaId": "bg-ward-bac-giang",
    "street": "Hoàng Văn Thụ",
    "address": "Đường Hoàng Văn Thụ, phường Bắc Giang",
    "slots": [
      "trua",
      "chieu",
      "toi"
    ],
    "foodTypes": [
      "ga"
    ],
    "cuisine": "Cơm gà",
    "priceMin": 40000,
    "priceMax": 60000,
    "priceTier": "mid",
    "distanceKm": 1,
    "openHour": 10,
    "closeHour": 21,
    "tags": [
      "do-kho",
      "an-nhanh",
      "dieu-hoa",
      "gan-nha",
      "cho-tre-nho"
    ],
    "image": "./assets/com-trua.jpg",
    "reason": "Da gà giòn rụm thịt mềm ngọt, cơm rang tơi không bị ngấy dầu",
    "parking": "Xe máy để rộng trước quán",
    "verified": true,
    "status": "approved",
    "submittedBy": "Thổ địa Bắc Giang",
    "isSample": true,
    "stats": {
      "views": 126,
      "goClicks": 44,
      "returnYes": 19,
      "returnMaybe": 2,
      "returnNo": 0
    },
    "voucher": "",
    "venueType": "food"
  },
  {
    "id": "p-trua-8",
    "name": "Vịt Quay & Bún Ngan Trưa Ngô Gia Tự",
    "areaId": "bg-ward-bac-giang",
    "street": "Ngô Gia Tự",
    "address": "Đường Ngô Gia Tự, phường Bắc Giang",
    "slots": [
      "trua",
      "chieu",
      "toi"
    ],
    "foodTypes": [
      "vit"
    ],
    "cuisine": "Vịt quay / Bún ngan",
    "priceMin": 45000,
    "priceMax": 90000,
    "priceTier": "mid",
    "distanceKm": 1.1,
    "openHour": 10.5,
    "closeHour": 21.5,
    "tags": [
      "do-kho",
      "do-nuoc",
      "an-nhanh",
      "gan-nha"
    ],
    "image": "./assets/com-trua.jpg",
    "reason": "Vịt quay mật ong da giòn thơm, ăn trưa kèm cơm hoặc bún trộn đều hợp",
    "parking": "Xe máy thoải mái",
    "verified": true,
    "status": "approved",
    "submittedBy": "Thổ địa Bắc Giang",
    "isSample": true,
    "stats": {
      "views": 105,
      "goClicks": 35,
      "returnYes": 15,
      "returnMaybe": 3,
      "returnNo": 0
    },
    "voucher": "",
    "venueType": "food"
  },
  {
    "id": "p-trua-1",
    "name": "Cơm Tấm Sườn Nướng Nguyễn Thị Lưu",
    "areaId": "bg-ward-bac-giang",
    "street": "Nguyễn Thị Lưu",
    "address": "Đường Nguyễn Thị Lưu, phường Bắc Giang",
    "slots": [
      "trua",
      "chieu",
      "toi"
    ],
    "foodTypes": [
      "lon"
    ],
    "cuisine": "Cơm tấm",
    "priceMin": 40000,
    "priceMax": 65000,
    "priceTier": "mid",
    "distanceKm": 0.8,
    "openHour": 10,
    "closeHour": 21,
    "tags": [
      "do-kho",
      "an-nhanh",
      "dieu-hoa",
      "gan-nha",
      "cho-tre-nho"
    ],
    "image": "./assets/com-trua.jpg",
    "reason": "Sườn nướng thơm mềm, phục vụ nhanh, không gian mát mẻ",
    "parking": "Đỗ ô tô được cuối ngõ",
    "verified": true,
    "status": "approved",
    "submittedBy": "Admin",
    "isSample": true,
    "stats": {
      "views": 134,
      "goClicks": 49,
      "returnYes": 22,
      "returnMaybe": 3,
      "returnNo": 1
    },
    "voucher": "Tặng canh rong biển cho hội viên VIP",
    "venueType": "food"
  },
  {
    "id": "p-trua-2",
    "name": "Bún Chả Quạt Tre Á Lữ",
    "areaId": "bg-ward-bac-giang",
    "street": "Á Lữ",
    "address": "Đường Á Lữ, phường Bắc Giang",
    "slots": [
      "trua"
    ],
    "foodTypes": [
      "lon"
    ],
    "cuisine": "Bún chả",
    "priceMin": 35000,
    "priceMax": 50000,
    "priceTier": "low",
    "distanceKm": 1.4,
    "openHour": 10.5,
    "closeHour": 14,
    "tags": [
      "do-nuoc",
      "an-nhanh",
      "gia-re",
      "gan-nha"
    ],
    "image": "./assets/com-trua.jpg",
    "reason": "Chả nướng than hoa đậm mùi, nước chấm vừa miệng không bị ngọt gắt",
    "parking": "Xe máy để trong sân",
    "verified": true,
    "status": "approved",
    "submittedBy": "Thổ địa Bắc Giang",
    "isSample": true,
    "stats": {
      "views": 112,
      "goClicks": 41,
      "returnYes": 18,
      "returnMaybe": 2,
      "returnNo": 0
    },
    "voucher": "",
    "venueType": "food"
  },
  {
    "id": "p-trua-3",
    "name": "Cơm Niêu Gia Đình Xương Giang",
    "areaId": "bg-ward-bac-giang",
    "street": "Xương Giang",
    "address": "Đường Xương Giang, phường Bắc Giang",
    "slots": [
      "trua",
      "chieu",
      "toi"
    ],
    "foodTypes": [
      "bo",
      "ga",
      "lon",
      "ca-hai-san"
    ],
    "cuisine": "Cơm Việt",
    "priceMin": 70000,
    "priceMax": 120000,
    "priceTier": "mid",
    "distanceKm": 1.8,
    "openHour": 10.5,
    "closeHour": 22,
    "tags": [
      "do-kho",
      "do-o-to",
      "dieu-hoa",
      "yen-tinh",
      "cho-tre-nho"
    ],
    "image": "./assets/com-trua.jpg",
    "reason": "Bữa cơm đủ món bò, gà, cá kho như ở nhà, rất hợp đi ăn 2 vợ chồng hoặc mời khách",
    "parking": "Bãi đỗ ô tô rộng rãi",
    "verified": true,
    "status": "approved",
    "submittedBy": "Admin",
    "isSample": true,
    "stats": {
      "views": 160,
      "goClicks": 55,
      "returnYes": 25,
      "returnMaybe": 4,
      "returnNo": 1
    },
    "voucher": "Giảm 10% hóa đơn từ 200k cho VIP",
    "venueType": "food"
  },
  {
    "id": "p-trua-4",
    "name": "Bún Đậu Mắm Tôm Phố Tiền Giang",
    "areaId": "bg-ward-bac-giang",
    "street": "Tiền Giang",
    "address": "Đường Tiền Giang, phường Bắc Giang",
    "slots": [
      "trua",
      "chieu",
      "toi"
    ],
    "foodTypes": [
      "lon"
    ],
    "cuisine": "Bún đậu",
    "priceMin": 35000,
    "priceMax": 55000,
    "priceTier": "low",
    "distanceKm": 1.2,
    "openHour": 10.5,
    "closeHour": 21,
    "tags": [
      "do-kho",
      "gia-re",
      "gan-nha",
      "dieu-hoa"
    ],
    "image": "./assets/com-trua.jpg",
    "reason": "Đậu rán giòn ngoài mềm trong, có nước mắm cho ai không ăn mắm tôm",
    "parking": "Xe máy thoải mái",
    "verified": false,
    "status": "approved",
    "submittedBy": "Thành viên cộng đồng",
    "isSample": true,
    "stats": {
      "views": 94,
      "goClicks": 33,
      "returnYes": 13,
      "returnMaybe": 3,
      "returnNo": 1
    },
    "voucher": "",
    "venueType": "food"
  },
  {
    "id": "p-trua-5",
    "name": "Mì Quảng & Phở Trộn Lê Lợi",
    "areaId": "bg-ward-bac-giang",
    "street": "Lê Lợi",
    "address": "Đường Lê Lợi, phường Bắc Giang",
    "slots": [
      "trua",
      "chieu",
      "toi"
    ],
    "foodTypes": [
      "ga",
      "lon",
      "chay"
    ],
    "cuisine": "Mì / Phở trộn",
    "priceMin": 40000,
    "priceMax": 60000,
    "priceTier": "mid",
    "distanceKm": 1,
    "openHour": 10,
    "closeHour": 21.5,
    "tags": [
      "do-kho",
      "an-nhanh",
      "dieu-hoa",
      "gan-nha"
    ],
    "image": "./assets/com-trua.jpg",
    "reason": "Có đủ phở trộn gà, mì Quảng, lựa chọn đổi vị lạ miệng buổi trưa",
    "parking": "Xe máy để vỉa hè rộng",
    "verified": false,
    "status": "approved",
    "submittedBy": "Thổ địa Bắc Giang",
    "isSample": true,
    "stats": {
      "views": 71,
      "goClicks": 24,
      "returnYes": 11,
      "returnMaybe": 2,
      "returnNo": 0
    },
    "voucher": "",
    "venueType": "food"
  },
  {
    "id": "p-toi-5",
    "name": "Bò Nhúng Dấm & Lẩu Bò Tiền Giang",
    "areaId": "bg-ward-bac-giang",
    "street": "Tiền Giang",
    "address": "Đường Tiền Giang, phường Bắc Giang",
    "slots": [
      "toi",
      "dem"
    ],
    "foodTypes": [
      "bo"
    ],
    "cuisine": "Lẩu bò / Bò nhúng dấm",
    "priceMin": 110000,
    "priceMax": 180000,
    "priceTier": "high",
    "distanceKm": 1.3,
    "openHour": 16.5,
    "closeHour": 22.5,
    "tags": [
      "do-nuoc",
      "do-o-to",
      "dieu-hoa",
      "gan-nha"
    ],
    "image": "./assets/pho-sang.jpg",
    "reason": "Thịt bò tươi thái mỏng, nước nhúng dấm thơm chua nhẹ, rất hợp tối đổi gió",
    "parking": "Có chỗ đỗ ô tô gần quán",
    "verified": true,
    "status": "approved",
    "submittedBy": "Admin",
    "isSample": true,
    "stats": {
      "views": 148,
      "goClicks": 48,
      "returnYes": 22,
      "returnMaybe": 2,
      "returnNo": 0
    },
    "voucher": "Tặng 1 đĩa bắp bò thêm cho bàn VIP",
    "venueType": "food"
  },
  {
    "id": "p-toi-1",
    "name": "Lẩu Cua Đồng Phố Xương Giang",
    "areaId": "bg-ward-bac-giang",
    "street": "Xương Giang",
    "address": "Đường Xương Giang, phường Bắc Giang",
    "slots": [
      "toi",
      "dem"
    ],
    "foodTypes": [
      "ca-hai-san",
      "bo",
      "ga"
    ],
    "cuisine": "Lẩu",
    "priceMin": 110000,
    "priceMax": 180000,
    "priceTier": "high",
    "distanceKm": 1.9,
    "openHour": 17,
    "closeHour": 22.5,
    "tags": [
      "do-nuoc",
      "do-o-to",
      "dieu-hoa",
      "cho-tre-nho"
    ],
    "image": "./assets/pho-sang.jpg",
    "reason": "Không khí ấm cúng, set riêu cua bắp bò sườn sụn đầy đặn, hợp cuối tuần",
    "parking": "Có bãi ô tô riêng",
    "verified": true,
    "status": "approved",
    "submittedBy": "Admin",
    "isSample": true,
    "stats": {
      "views": 186,
      "goClicks": 62,
      "returnYes": 28,
      "returnMaybe": 3,
      "returnNo": 1
    },
    "voucher": "Tặng đĩa rau nấm đặc biệt cho bàn VIP",
    "venueType": "food"
  },
  {
    "id": "p-toi-2",
    "name": "Nướng Ngói & Xiên Than Hùng Vương",
    "areaId": "bg-ward-bac-giang",
    "street": "Hùng Vương",
    "address": "Đường Hùng Vương, phường Bắc Giang",
    "slots": [
      "toi",
      "dem"
    ],
    "foodTypes": [
      "bo",
      "lon",
      "ga"
    ],
    "cuisine": "Đồ nướng",
    "priceMin": 120000,
    "priceMax": 200000,
    "priceTier": "high",
    "distanceKm": 1.1,
    "openHour": 17,
    "closeHour": 23,
    "tags": [
      "do-kho",
      "do-o-to",
      "gan-nha"
    ],
    "image": "./assets/pho-sang.jpg",
    "reason": "Ba chỉ bò, nầm nướng, cánh gà tẩm ướp vừa tay, bàn ngoài trời thoáng mát",
    "parking": "Đỗ ô tô ven đường",
    "verified": true,
    "status": "approved",
    "submittedBy": "Thổ địa Bắc Giang",
    "isSample": true,
    "stats": {
      "views": 152,
      "goClicks": 51,
      "returnYes": 21,
      "returnMaybe": 5,
      "returnNo": 1
    },
    "voucher": "",
    "venueType": "food"
  },
  {
    "id": "p-toi-3",
    "name": "Lẩu Thái Chua Cay Nguyễn Văn Cừ",
    "areaId": "bg-ward-bac-giang",
    "street": "Nguyễn Văn Cừ",
    "address": "Đường Nguyễn Văn Cừ, phường Bắc Giang",
    "slots": [
      "toi",
      "dem"
    ],
    "foodTypes": [
      "ca-hai-san",
      "bo"
    ],
    "cuisine": "Lẩu Thái",
    "priceMin": 95000,
    "priceMax": 160000,
    "priceTier": "high",
    "distanceKm": 1.5,
    "openHour": 16.5,
    "closeHour": 22.5,
    "tags": [
      "do-nuoc",
      "dieu-hoa",
      "do-o-to"
    ],
    "image": "./assets/pho-sang.jpg",
    "reason": "Nước lẩu chua cay dễ ăn, set 2 người rất vừa vặn cho vợ chồng đổi gió",
    "parking": "Có chỗ đỗ ô tô",
    "verified": false,
    "status": "approved",
    "submittedBy": "Thành viên cộng đồng",
    "isSample": true,
    "stats": {
      "views": 109,
      "goClicks": 36,
      "returnYes": 15,
      "returnMaybe": 4,
      "returnNo": 0
    },
    "voucher": "Giảm 8% tối thứ 2-4 cho VIP",
    "venueType": "food"
  },
  {
    "id": "p-toi-4",
    "name": "Bún Ngan & Vịt Quay Đêm Hoàng Văn Thụ",
    "areaId": "bg-ward-bac-giang",
    "street": "Hoàng Văn Thụ",
    "address": "Đường Hoàng Văn Thụ, phường Bắc Giang",
    "slots": [
      "toi",
      "dem"
    ],
    "foodTypes": [
      "vit"
    ],
    "cuisine": "Bún ngan / Vịt",
    "priceMin": 40000,
    "priceMax": 75000,
    "priceTier": "mid",
    "distanceKm": 1.2,
    "openHour": 17,
    "closeHour": 23.5,
    "tags": [
      "do-nuoc",
      "an-nhanh",
      "gan-nha",
      "gia-re"
    ],
    "image": "./assets/pho-sang.jpg",
    "reason": "Muốn ăn tối nhẹ bụng, nhanh gọn không cần bày biện lẩu nướng",
    "parking": "Xe máy thoải mái",
    "verified": false,
    "status": "approved",
    "submittedBy": "Thổ địa Bắc Giang",
    "isSample": true,
    "stats": {
      "views": 83,
      "goClicks": 28,
      "returnYes": 12,
      "returnMaybe": 3,
      "returnNo": 0
    },
    "voucher": "",
    "venueType": "food"
  },
  {
    "id": "p-vat-1",
    "name": "Bánh Mì Nướng & Nem Rán Ngô Gia Tự",
    "areaId": "bg-ward-bac-giang",
    "street": "Ngô Gia Tự",
    "address": "Đường Ngô Gia Tự, phường Bắc Giang",
    "slots": [
      "trua",
      "chieu",
      "toi"
    ],
    "foodTypes": [
      "an-vat-mon",
      "lon"
    ],
    "cuisine": "Ăn vặt",
    "priceMin": 20000,
    "priceMax": 45000,
    "priceTier": "low",
    "distanceKm": 0.9,
    "openHour": 14,
    "closeHour": 21.5,
    "tags": [
      "do-kho",
      "an-nhanh",
      "gia-re",
      "gan-nha"
    ],
    "image": "./assets/an-vat.jpg",
    "reason": "Đồ chiên giòn nóng mới làm, mua mang về hay ngồi lại đều tiện",
    "parking": "Xe máy để gọn trước hiên",
    "verified": true,
    "status": "approved",
    "submittedBy": "Thổ địa Bắc Giang",
    "isSample": true,
    "stats": {
      "views": 121,
      "goClicks": 43,
      "returnYes": 19,
      "returnMaybe": 2,
      "returnNo": 0
    },
    "voucher": "",
    "venueType": "food"
  },
  {
    "id": "p-vat-2",
    "name": "Bánh Gối & Chè Sầu Riêng Trần Phú",
    "areaId": "bg-ward-bac-giang",
    "street": "Trần Phú",
    "address": "Đường Trần Phú, phường Bắc Giang",
    "slots": [
      "trua",
      "chieu",
      "toi"
    ],
    "foodTypes": [
      "an-vat-mon",
      "banh-xoi"
    ],
    "cuisine": "Bánh gối / Chè",
    "priceMin": 20000,
    "priceMax": 40000,
    "priceTier": "low",
    "distanceKm": 1.1,
    "openHour": 13.5,
    "closeHour": 19.5,
    "tags": [
      "do-kho",
      "gia-re",
      "gan-nha",
      "cho-tre-nho"
    ],
    "image": "./assets/an-vat.jpg",
    "reason": "Cặp đôi xế chiều: bánh gối giòn rụm kèm chén chè mát ngọt dịu",
    "parking": "Xe máy thuận tiện",
    "verified": false,
    "status": "approved",
    "submittedBy": "Thành viên cộng đồng",
    "isSample": true,
    "stats": {
      "views": 87,
      "goClicks": 29,
      "returnYes": 12,
      "returnMaybe": 3,
      "returnNo": 1
    },
    "voucher": "",
    "venueType": "food"
  },
  {
    "id": "p-vat-3",
    "name": "Tào Phớ & Sữa Chua Trân Châu Á Lữ",
    "areaId": "bg-ward-bac-giang",
    "street": "Á Lữ",
    "address": "Đường Á Lữ, phường Bắc Giang",
    "slots": [
      "trua",
      "chieu",
      "toi"
    ],
    "foodTypes": [
      "che-ngot"
    ],
    "cuisine": "Chè / Tráng miệng",
    "priceMin": 20000,
    "priceMax": 35000,
    "priceTier": "low",
    "distanceKm": 1.3,
    "openHour": 13,
    "closeHour": 22,
    "tags": [
      "gia-re",
      "gan-nha",
      "dieu-hoa",
      "cho-tre-nho"
    ],
    "image": "./assets/an-vat.jpg",
    "reason": "Món mát nhẹ xế chiều, giá dễ chịu, hợp cả gia đình",
    "parking": "Xe máy dễ đỗ",
    "verified": true,
    "status": "approved",
    "submittedBy": "Admin",
    "isSample": true,
    "stats": {
      "views": 92,
      "goClicks": 31,
      "returnYes": 15,
      "returnMaybe": 2,
      "returnNo": 0
    },
    "voucher": "Tặng topping tự chọn cho VIP",
    "venueType": "drink"
  },
  {
    "id": "p-nuoc-1",
    "name": "Cà Phê Sáng Phin Gỗ Hùng Vương",
    "areaId": "bg-ward-bac-giang",
    "street": "Hùng Vương",
    "address": "Đường Hùng Vương, phường Bắc Giang",
    "slots": [
      "sang",
      "trua",
      "chieu",
      "toi",
      "dem"
    ],
    "foodTypes": [
      "ca-phe"
    ],
    "cuisine": "Cà phê",
    "priceMin": 25000,
    "priceMax": 50000,
    "priceTier": "low",
    "distanceKm": 0.6,
    "openHour": 6.5,
    "closeHour": 22.5,
    "tags": [
      "dieu-hoa",
      "yen-tinh",
      "do-o-to",
      "gan-nha",
      "gia-re"
    ],
    "image": "./assets/an-vat.jpg",
    "reason": "Cà phê muối đậm vị, yên tĩnh, rất hợp ngồi sau bữa sáng cuối tuần",
    "parking": "Có chỗ đỗ ô tô sát công viên",
    "verified": true,
    "status": "approved",
    "submittedBy": "Admin",
    "isSample": true,
    "stats": {
      "views": 174,
      "goClicks": 59,
      "returnYes": 26,
      "returnMaybe": 2,
      "returnNo": 0
    },
    "voucher": "Giảm 10% mọi đồ uống sáng cho VIP",
    "venueType": "drink"
  },
  {
    "id": "p-nuoc-2",
    "name": "Trà Đào & Bánh Ngọt Nguyễn Thị Lưu",
    "areaId": "bg-ward-bac-giang",
    "street": "Nguyễn Thị Lưu",
    "address": "Đường Nguyễn Thị Lưu, phường Bắc Giang",
    "slots": [
      "sang",
      "trua",
      "chieu",
      "toi",
      "dem"
    ],
    "foodTypes": [
      "tra-sua",
      "che-ngot"
    ],
    "cuisine": "Trà / Bánh",
    "priceMin": 35000,
    "priceMax": 65000,
    "priceTier": "mid",
    "distanceKm": 1,
    "openHour": 8,
    "closeHour": 22.5,
    "tags": [
      "dieu-hoa",
      "yen-tinh",
      "gan-nha",
      "cho-tre-nho"
    ],
    "image": "./assets/an-vat.jpg",
    "reason": "Sáng sủa nhiều cây xanh, đồ uống thanh mát ít ngọt",
    "parking": "Xe máy để trong sân rộng",
    "verified": true,
    "status": "approved",
    "submittedBy": "Thổ địa Bắc Giang",
    "isSample": true,
    "stats": {
      "views": 129,
      "goClicks": 44,
      "returnYes": 18,
      "returnMaybe": 3,
      "returnNo": 0
    },
    "voucher": "",
    "venueType": "drink"
  },
  {
    "id": "p-nuoc-3",
    "name": "Tiệm Trà Chanh & Nước Ép Tiền Giang",
    "areaId": "bg-ward-bac-giang",
    "street": "Tiền Giang",
    "address": "Đường Tiền Giang, phường Bắc Giang",
    "slots": [
      "trua",
      "chieu",
      "toi",
      "dem"
    ],
    "foodTypes": [
      "tra-chanh",
      "nuoc-ep"
    ],
    "cuisine": "Trà chanh / Nước ép",
    "priceMin": 18000,
    "priceMax": 40000,
    "priceTier": "low",
    "distanceKm": 1.3,
    "openHour": 15,
    "closeHour": 23,
    "tags": [
      "gia-re",
      "gan-nha",
      "an-nhanh"
    ],
    "image": "./assets/an-vat.jpg",
    "reason": "Ngồi gió mát buổi tối, giá bình dân, phục vụ nhanh",
    "parking": "Xe máy để rộng",
    "verified": false,
    "status": "approved",
    "submittedBy": "Thành viên cộng đồng",
    "isSample": true,
    "stats": {
      "views": 88,
      "goClicks": 27,
      "returnYes": 11,
      "returnMaybe": 4,
      "returnNo": 0
    },
    "voucher": "",
    "venueType": "drink"
  },
  {
    "id": "p-pending-1",
    "name": "Bún Mọc & Xôi Khúc Sáng Xương Giang",
    "areaId": "bg-ward-bac-giang",
    "street": "Xương Giang",
    "address": "Gần ngã tư Xương Giang, phường Bắc Giang",
    "slots": [
      "sang"
    ],
    "foodTypes": [
      "lon",
      "banh-xoi"
    ],
    "cuisine": "Bún mọc / Xôi",
    "priceMin": 30000,
    "priceMax": 45000,
    "priceTier": "low",
    "distanceKm": 1.7,
    "openHour": 6,
    "closeHour": 10,
    "tags": [
      "do-nuoc",
      "gia-re",
      "an-nhanh"
    ],
    "image": "./assets/pho-sang.jpg",
    "reason": "Quán mới mở được hàng xóm khen nước dùng thanh, mọc giòn",
    "parking": "Xe máy vỉa hè",
    "verified": false,
    "status": "pending",
    "submittedBy": "Minh Tuấn (TK Thường)",
    "isSample": true,
    "stats": {
      "views": 0,
      "goClicks": 0,
      "returnYes": 0,
      "returnMaybe": 0,
      "returnNo": 0
    },
    "voucher": "",
    "venueType": "food"
  },
  {
    "id": "p-nuoc-4",
    "name": "Nước Ép & Sinh Tố Tươi Lê Lợi",
    "areaId": "bg-ward-bac-giang",
    "street": "Lê Lợi",
    "address": "Đường Lê Lợi, phường Bắc Giang",
    "venueType": "drink",
    "slots": [
      "sang",
      "trua",
      "chieu",
      "toi"
    ],
    "foodTypes": [
      "nuoc-ep"
    ],
    "cuisine": "Nước ép / Sinh tố",
    "priceMin": 25000,
    "priceMax": 45000,
    "priceTier": "low",
    "distanceKm": 0.9,
    "openHour": 7.5,
    "closeHour": 22,
    "tags": [
      "an-nhanh",
      "gia-re",
      "gan-nha",
      "cho-tre-nho"
    ],
    "image": "./assets/an-vat.jpg",
    "reason": "Ép tươi nguyên chất ít đường, có chỗ ngồi mát mẻ sáng lẫn tối",
    "parking": "Xe máy để trước quán",
    "verified": true,
    "status": "approved",
    "submittedBy": "Thổ địa Bắc Giang",
    "isSample": true,
    "stats": {
      "views": 84,
      "goClicks": 28,
      "returnYes": 14,
      "returnMaybe": 2,
      "returnNo": 0
    },
    "voucher": ""
  },
  {
    "id": "p-nuoc-5",
    "name": "Trà Sữa & Trà Hoa Quả Ngô Gia Tự",
    "areaId": "bg-ward-bac-giang",
    "street": "Ngô Gia Tự",
    "address": "Đường Ngô Gia Tự, phường Bắc Giang",
    "venueType": "drink",
    "slots": [
      "trua",
      "chieu",
      "toi",
      "dem"
    ],
    "foodTypes": [
      "tra-sua"
    ],
    "cuisine": "Trà sữa / Trà trái cây",
    "priceMin": 30000,
    "priceMax": 55000,
    "priceTier": "low",
    "distanceKm": 1,
    "openHour": 9,
    "closeHour": 22.5,
    "tags": [
      "dieu-hoa",
      "yen-tinh",
      "gan-nha",
      "cho-tre-nho"
    ],
    "image": "./assets/an-vat.jpg",
    "reason": "Trà thơm vị rõ, không quá ngọt, không gian sạch sẽ hợp ngồi trò chuyện",
    "parking": "Xe máy rộng, có người trông",
    "verified": false,
    "status": "approved",
    "submittedBy": "Thành viên cộng đồng",
    "isSample": true,
    "stats": {
      "views": 96,
      "goClicks": 33,
      "returnYes": 15,
      "returnMaybe": 3,
      "returnNo": 0
    },
    "voucher": "Tặng trân châu trắng cho VIP"
  },
  {
    "id": "p-dem-1",
    "name": "Cháo Sườn & Phở Đêm Hùng Vương",
    "areaId": "bg-ward-bac-giang",
    "street": "Hùng Vương",
    "address": "Đường Hùng Vương, phường Bắc Giang",
    "venueType": "food",
    "slots": [
      "toi",
      "dem"
    ],
    "foodTypes": [
      "bo",
      "lon"
    ],
    "cuisine": "Cháo sườn / Phở đêm",
    "priceMin": 30000,
    "priceMax": 55000,
    "priceTier": "low",
    "distanceKm": 0.9,
    "openHour": 19,
    "closeHour": 2,
    "tags": [
      "do-nuoc",
      "an-nhanh",
      "gia-re",
      "gan-nha"
    ],
    "image": "./assets/pho-sang.jpg",
    "reason": "Nóng hổi ấm bụng lúc khuya, cháo sườn quẩy giòn và phở tái đều ngon",
    "parking": "Xe máy để trước quán",
    "verified": true,
    "status": "approved",
    "submittedBy": "Thổ địa Bắc Giang",
    "isSample": true,
    "stats": {
      "views": 112,
      "goClicks": 41,
      "returnYes": 19,
      "returnMaybe": 2,
      "returnNo": 0
    },
    "voucher": ""
  },
  {
    "id": "p-dem-2",
    "name": "Bún Mọc & Mì Vằn Thắn Đêm Lê Lợi",
    "areaId": "bg-ward-bac-giang",
    "street": "Lê Lợi",
    "address": "Đường Lê Lợi, phường Bắc Giang",
    "venueType": "food",
    "slots": [
      "toi",
      "dem"
    ],
    "foodTypes": [
      "lon",
      "ca-hai-san"
    ],
    "cuisine": "Mì vằn thắn / Bún mọc",
    "priceMin": 35000,
    "priceMax": 55000,
    "priceTier": "low",
    "distanceKm": 1.1,
    "openHour": 18.5,
    "closeHour": 1.5,
    "tags": [
      "do-nuoc",
      "an-nhanh",
      "gia-re",
      "gan-nha"
    ],
    "image": "./assets/pho-sang.jpg",
    "reason": "Nước dùng ngọt thanh không ngấy, hợp đi ăn khuya sau giờ tan ca",
    "parking": "Xe máy để trước quán",
    "verified": false,
    "status": "approved",
    "submittedBy": "Thành viên cộng đồng",
    "isSample": true,
    "stats": {
      "views": 79,
      "goClicks": 28,
      "returnYes": 13,
      "returnMaybe": 2,
      "returnNo": 0
    },
    "voucher": ""
  }
];

export const SEED_USERS = [
  {
    "id": "u-1",
    "name": "Nguyễn Hải Đăng",
    "email": "haidang@bg.example",
    "role": "trusted",
    "contributions": 14
  },
  {
    "id": "u-2",
    "name": "Trần Thu Hà",
    "email": "thuha@bg.example",
    "role": "vip",
    "contributions": 5
  },
  {
    "id": "u-3",
    "name": "Lê Minh Tuấn",
    "email": "minhtuan@bg.example",
    "role": "member",
    "contributions": 2
  },
  {
    "id": "u-4",
    "name": "Phạm Quốc Bảo",
    "email": "quocbao@bg.example",
    "role": "owner",
    "contributions": 3
  }
];

export const SEED_AUDIT_LOG = [
  {
    "id": "log-1",
    "time": "Hôm nay, 08:15",
    "actor": "Admin",
    "action": "Khởi tạo danh sách mẫu 31 quán (Quán ăn & Quán nước, Sáng / Trưa / Chiều / Tối / Đêm) tại phường Bắc Giang"
  },
  {
    "id": "log-2",
    "time": "Hôm nay, 09:05",
    "actor": "Nguyễn Hải Đăng (Thổ địa)",
    "action": "Cập nhật giờ mở cửa cho Phở Bò Gia Truyền Hùng Vương"
  }
];

export const SEED_REVIEWS = [
  {
    "id": "rev-seed-1",
    "placeId": "p-sang-1",
    "placeName": "Phở Bò Gia Truyền Hùng Vương",
    "userId": "u-1",
    "userRole": "trusted",
    "by": "Nguyễn Hải Đăng",
    "rating": 5,
    "comment": "Nước dùng trong và ngọt thanh, thịt tái mềm. Hai vợ chồng hay đi tầm 6h45 là vắng, đỗ ô tô ngay lề đường khá thoáng.",
    "willReturn": "yes",
    "priceFeel": "dung-gia",
    "parkingFeel": "de-do",
    "at": 1798200000000,
    "isSample": true
  },
  {
    "id": "rev-seed-2",
    "placeId": "p-sang-1",
    "placeName": "Phở Bò Gia Truyền Hùng Vương",
    "userId": "u-2",
    "userRole": "vip",
    "by": "Trần Thu Hà",
    "rating": 4,
    "comment": "Quán sạch sẽ, lên món nhanh. Tầm 7h30 hơi đông nên phải chờ thêm khoảng 5 phút, bù lại quẩy giòn và chanh ớt tươi.",
    "willReturn": "yes",
    "priceFeel": "dung-gia",
    "parkingFeel": "dong-gio-cao",
    "at": 1798243200000,
    "isSample": true
  },
  {
    "id": "rev-seed-3",
    "placeId": "p-trua-3",
    "placeName": "Cơm Niêu Gia Đình Xương Giang",
    "userId": "u-2",
    "userRole": "vip",
    "by": "Trần Thu Hà",
    "rating": 5,
    "comment": "Cơm cháy đáy niêu rất vừa miệng, canh cua cà pháo chuẩn vị nhà. Đi nhóm 3–4 người chia ra khá hợp lý.",
    "willReturn": "yes",
    "priceFeel": "dung-gia",
    "parkingFeel": "de-do",
    "at": 1798180000000,
    "isSample": true
  },
  {
    "id": "rev-seed-4",
    "placeId": "p-toi-5",
    "placeName": "Bò Nhúng Dấm & Lẩu Bò Tiền Giang",
    "userId": "u-3",
    "userRole": "member",
    "by": "Lê Minh Tuấn",
    "rating": 4,
    "comment": "Nước lẩu chua dịu dễ ăn, rau tươi. Buổi tối mát trời ngồi ăn rất hợp, chỉ nên đặt bàn trước nếu đi cuối tuần.",
    "willReturn": "yes",
    "priceFeel": "dung-gia",
    "parkingFeel": "hoi-chat",
    "at": 1798150000000,
    "isSample": true
  },
  {
    "id": "rev-seed-5",
    "placeId": "p-nuoc-1",
    "placeName": "Cà Phê Sáng Phin Gỗ Hùng Vương",
    "userId": "u-3",
    "userRole": "member",
    "by": "Lê Minh Tuấn",
    "rating": 5,
    "comment": "Cà phê phin đậm vị, không gian yên tĩnh thoáng gió. Ngồi đọc báo buổi sáng sau khi ăn phở gần đó rất ổn.",
    "willReturn": "yes",
    "priceFeel": "hoi-re",
    "parkingFeel": "de-do",
    "at": 1798250400000,
    "isSample": true
  }
];
