/**
 * Mô-đun xử lý ảnh upload từ người dùng.
 * Nén ảnh bằng Canvas trực tiếp trên trình duyệt (dưới ~270 KB/ảnh JPEG) để lưu cùng
 * dữ liệu quán trên Firebase Firestore (giới hạn 1 MiB/document).
 * Khi lượng quán lớn, chỉ cần thay hàm uploadImage() ở đây sang Cloudflare R2
 * mà không phải sửa form giao diện.
 */
export const MAX_PLACE_PHOTOS = 3; // 1 ảnh bìa + tối đa 2 ảnh quán
export const MIN_PLACE_PHOTOS = 1;

export function estimateDataUrlKB(dataUrl) {
  if (!dataUrl) return 0;
  const base64 = dataUrl.split(',')[1] || '';
  return Math.max(1, Math.round((base64.length * 0.75) / 1024));
}

export const MAX_IMAGE_DATA_URL_CHARS = 260000; // ~195 KB JPEG/ảnh (3 ảnh luôn < 1 MiB Firestore doc)

export function compressImageFile(
  file,
  { maxWidth = 800, quality = 0.72, maxChars = MAX_IMAGE_DATA_URL_CHARS } = {}
) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Vui lòng chỉ chọn file ảnh (JPG, PNG, WebP...).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không đọc được file ảnh này.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File ảnh bị lỗi hoặc không được hỗ trợ.'));
      img.onload = () => {
        const render = (wLimit, q) => {
          const scale = img.width > wLimit ? wLimit / img.width : 1;
          const width = Math.max(1, Math.round(img.width * scale));
          const height = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          return { dataUrl: canvas.toDataURL('image/jpeg', q), width, height };
        };

        const attempts = [
          [maxWidth, quality],
          [Math.min(maxWidth, 720), 0.62],
          [Math.min(maxWidth, 640), 0.54],
          [Math.min(maxWidth, 560), 0.48],
          [Math.min(maxWidth, 480), 0.42],
        ];
        let best = null;
        for (const [wLimit, q] of attempts) {
          best = render(wLimit, q);
          if (best.dataUrl.length <= maxChars) break;
        }
        if (!best || best.dataUrl.length > 280000) {
          reject(new Error('Ảnh quá nặng, vui lòng chọn ảnh gọn hơn hoặc cắt bớt.'));
          return;
        }
        resolve({
          dataUrl: best.dataUrl,
          width: best.width,
          height: best.height,
          sizeKB: estimateDataUrlKB(best.dataUrl),
          name: file.name || 'anh-quan.jpg',
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
