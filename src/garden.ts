import { CanvasTexture, LinearFilter } from 'three';

/** Seeded artwork: all foliage is drawn locally, with no external assets. */
export function createFoliage(seed: number, layer: number): CanvasTexture {
  let state = seed;
  const random = () => { state = (Math.imul(1664525, state) + 1013904223) >>> 0; return state / 4294967296; };
  const canvas = document.createElement('canvas');
  canvas.width = 1600; canvas.height = 1400;
  const ctx = canvas.getContext('2d')!;

  function leaf(x: number, y: number, size: number, angle: number) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    const green = 24 + random() * 30 + layer * 6;
    const fill = ctx.createLinearGradient(-size * .5, 0, size * .6, size);
    fill.addColorStop(0, `hsl(${90 + random() * 25} 32% ${green + 10}%)`);
    fill.addColorStop(.48, `hsl(94 36% ${green}%)`);
    fill.addColorStop(.52, `hsl(104 32% ${green - 7}%)`);
    fill.addColorStop(1, `hsl(116 28% ${green - 14}%)`);
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.moveTo(0, -size);
    ctx.bezierCurveTo(size * .88, -size * .76, size * .68, size * .3, 0, size * .57);
    ctx.bezierCurveTo(-size * .66, size * .14, -size * .72, -size * .71, 0, -size);
    ctx.fill();
    ctx.strokeStyle = `hsla(74, 35%, ${green + 22}%, .34)`; ctx.lineWidth = .8;
    ctx.beginPath(); ctx.moveTo(0, size * .5); ctx.lineTo(0, -size * .88); ctx.stroke();
    for (let v = 0; v < 4; v++) {
      const t = -size * .62 + v * size * .24;
      ctx.beginPath(); ctx.moveTo(-size * .36, t - size * .17); ctx.lineTo(0, t);
      ctx.lineTo(size * .37, t - size * .18); ctx.stroke();
    }
    ctx.restore();
  }

  function vine(startX: number, startY: number, length: number, lean: number) {
    const points: { x: number; y: number }[] = [];
    const phase = random() * 6;
    for (let i = 0; i < 22; i++) {
      const t = i / 21;
      points.push({ x: startX + Math.sin(t * 7 + phase) * 40 + lean * t, y: startY - t * length });
    }
    ctx.strokeStyle = layer === 0 ? '#263f2d' : '#65754a'; ctx.lineWidth = 2.2;
    ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
    points.forEach((p, i) => {
      if (i < 2) return;
      const side = i % 2 ? 1 : -1;
      const size = (17 + random() * 23) * (1 - i / 45);
      const x = p.x + side * (15 + random() * 23);
      ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(x, p.y - 9); ctx.stroke();
      leaf(x, p.y - 14, size, side * (.6 + random() * .6));
    });
  }

  for (let i = 0; i < 17; i++) {
    const x = 730 + random() * 840;
    vine(x, 1460 + random() * 170, 650 + random() * 1050, (random() - .65) * 380);
  }
  for (let i = 0; i < 7; i++) {
    vine(random() * 630 - 100, 1480 + random() * 200, 440 + random() * 640, random() * 220 - 110);
  }
  // A handful of airy stems against the bright window on the left.
  for (let i = 0; i < 3; i++) vine(40 + i * 170, 1100, 730, -100 + i * 55);
  const texture = new CanvasTexture(canvas);
  texture.minFilter = LinearFilter; texture.magFilter = LinearFilter; texture.generateMipmaps = false;
  return texture;
}
