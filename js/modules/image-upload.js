/**
 * Mô-đun xử lý ảnh upload từ người dùng.
 * Hiện tại nén ảnh bằng Canvas trực tiếp trên trình duyệt để lưu gọn khi dùng thử.
 * Khi triển khai backend thật (Cloudflare R2 / Firebase Storage / Cloudinary),
 * chỉ cần thay hàm uploadImage() ở đây mà không phải sửa form giao diện.
 */
export const MAX_PLACE_PHOTOS = 2;
export const MIN_PLACE_PHOTOS = 1;

export function estimateDataUrlKB(dataUrl) {
  if (!dataUrl) return 0;
  const base64 = dataUrl.split(',')[1] || '';
  return Math.max(1, Math.round((base64.length * 0.75) / 1024));
}

export function compressImageFile(file, { maxWidth = 800, quality = 0.72 } = {}) {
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
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve({
          dataUrl,
          width,
          height,
          sizeKB: estimateDataUrlKB(dataUrl),
          name: file.name || 'anh-quan.jpg',
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
