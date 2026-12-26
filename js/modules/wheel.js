const SLICE_COLORS = [
  '#D94E28',
  '#F29F3D',
  '#1F7A5A',
  '#3A6EA5',
  '#C95F42',
  '#6B8E23',
  '#B97D14',
  '#2E7D6F',
];

function shortLabel(text, max = 16) {
  if (text.length <= max) return text;
  return text.slice(0, max - 1).trim() + '…';
}

export class LuckyWheel {
  constructor(canvas, places, onResult) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.places = places.slice(0, 8);
    this.onResult = onResult;
    this.angle = 0;
    this.spinning = false;
    this.draw();
  }

  setPlaces(places) {
    this.places = places.slice(0, 8);
    this.angle = 0;
    this.draw();
  }

  draw() {
    const ctx = this.ctx;
    const size = this.canvas.width;
    const r = size / 2;
    ctx.clearRect(0, 0, size, size);

    if (!this.places.length) {
      ctx.fillStyle = '#EFE8DC';
      ctx.beginPath();
      ctx.arc(r, r, r - 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5C5249';
      ctx.font = '700 22px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Chưa có quán hợp lọc', r, r);
      return;
    }

    const slice = (Math.PI * 2) / this.places.length;

    ctx.save();
    ctx.translate(r, r);
    ctx.rotate(this.angle);

    this.places.forEach((place, i) => {
      const start = i * slice - Math.PI / 2;
      const end = start + slice;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r - 6, start, end);
      ctx.closePath();
      ctx.fillStyle = SLICE_COLORS[i % SLICE_COLORS.length];
      ctx.fill();

      ctx.lineWidth = 3;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      ctx.save();
      ctx.rotate(start + slice / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 18px "Be Vietnam Pro", sans-serif';
      ctx.shadowColor = 'rgba(0,0,0,0.22)';
      ctx.shadowBlur = 4;
      ctx.fillText(shortLabel(place.name, 18), r - 28, 6);
      ctx.restore();
    });

    ctx.restore();

    // Outer ring
    ctx.beginPath();
    ctx.arc(r, r, r - 4, 0, Math.PI * 2);
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
  }

  spin() {
    if (this.spinning || !this.places.length) return;
    this.spinning = true;

    const targetIndex = Math.floor(Math.random() * this.places.length);
    const slice = (Math.PI * 2) / this.places.length;
    const extraTurns = (5 + Math.floor(Math.random() * 2)) * Math.PI * 2;
    const currentMod = this.angle % (Math.PI * 2);
    const targetMid = targetIndex * slice + slice / 2;
    const desiredMod = (Math.PI * 2 - targetMid) % (Math.PI * 2);
    let delta = desiredMod - currentMod;
    if (delta < 0) delta += Math.PI * 2;

    const startAngle = this.angle;
    const totalDelta = extraTurns + delta;
    const duration = 3100;
    const startTime = performance.now();

    const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);

    const frame = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      this.angle = startAngle + totalDelta * easeOutQuart(t);
      this.draw();
      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        this.spinning = false;
        this.onResult(this.places[targetIndex]);
      }
    };

    requestAnimationFrame(frame);
  }
}
